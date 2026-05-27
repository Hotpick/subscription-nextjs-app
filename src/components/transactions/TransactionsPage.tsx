'use client'

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useTransactions } from '@/hooks/useTransactions'
import { TransactionStatus } from '@/types/transaction'
import { StatsBar } from './StatsBar'
import { StatusFilter } from './StatusFilter'
import { TransactionsTable, RetryState } from './TransactionsTable'
import { RetryButton } from './RetryButton'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type FilterStatus = 'All' | TransactionStatus

const PAGE_SIZE = 8

export function TransactionsPage() {
  const { allTransactions, loading, error, updateTransaction } = useTransactions()
  const [filter, setFilter] = useState<FilterStatus>('All')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [retryStates, setRetryStates] = useState<Map<string, RetryState>>(new Map())

  const setRetryState = (id: string, state: RetryState) => {
    setRetryStates(prev => {
      const next = new Map(prev)
      next.set(id, state)
      return next
    })
  }

  const handleSelect = useCallback((id: string, checked: boolean) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])

  const handleRetry = async () => {
    const ids = Array.from(selected)
    setSelected(new Set())

    await Promise.all(
      ids.map(async id => {
        setRetryState(id, 'retrying')
        try {
          const res = await fetch('/api/retry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
          })
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const data = await res.json()
          if (data.success) {
            updateTransaction(id, { status: 'Success' })
            setRetryState(id, 'success')
            toast.success(`Payment #${id} retried successfully`)
          } else {
            setRetryState(id, 'failed')
            toast.error(`Payment #${id} could not be retried`)
          }
        } catch {
          setRetryState(id, 'failed')
          toast.error(`Payment #${id} could not be retried`)
        }
      })
    )
  }

  const filtered = useMemo(() => {
    if (filter === 'All') return allTransactions
    return allTransactions.filter(t => t.status === filter)
  }, [allTransactions, filter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const isRetrying = paginated.some(t => retryStates.get(t.id) === 'retrying')

  const handleFilterChange = (value: FilterStatus) => {
    setFilter(value)
    setPage(1)
    setSelected(new Set())
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <span className="text-muted-foreground text-sm">Loading transactions…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center">
        <span className="text-destructive text-sm">{error}</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
        <p className="text-xs uppercase tracking-widest text-muted-foreground/70 mt-1">Your subscription payment history</p>
      </div>

      <StatsBar transactions={allTransactions} />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <StatusFilter value={filter} onChange={handleFilterChange} />
        <RetryButton count={selected.size} isRetrying={isRetrying} onRetry={handleRetry} />
      </div>

      <TransactionsTable
        transactions={paginated}
        selected={selected}
        retryStates={retryStates}
        onSelectChange={handleSelect}
      />

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-sm text-muted-foreground tabular-nums">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
