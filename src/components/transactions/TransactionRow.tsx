'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Transaction } from '@/types/transaction'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { TableCell, TableRow } from '@/components/ui/table'
import { Loader2, Download } from 'lucide-react'
import { RetryState } from './TransactionsTable'

interface TransactionRowProps {
  transaction: Transaction
  retryState: RetryState
  isSelected: boolean
  onSelect: (checked: boolean) => void
}

const statusStyles: Record<string, string> = {
  Success: 'bg-spotify-green/15 text-spotify-green',
  Failed: 'bg-destructive/15 text-destructive',
  Pending: 'bg-white/8 text-muted-foreground',
}

export function TransactionRow({
  transaction,
  retryState,
  isSelected,
  onSelect,
}: TransactionRowProps) {
  const [invoiceState, setInvoiceState] = useState<'idle' | 'generating'>('idle')

  const handleDownload = async () => {
    if (invoiceState === 'generating') return
    setInvoiceState('generating')
    try {
      await new Promise(r => setTimeout(r, 2000))
      const res = await fetch(`/api/invoice/${transaction.id}`)
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `invoice-${transaction.id}.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast.success(`Invoice for #${transaction.id} downloaded`)
    } catch {
      toast.error(`Failed to download invoice for #${transaction.id}`)
    } finally {
      setInvoiceState('idle')
    }
  }

  const formattedDate = new Date(transaction.date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const showCheckbox = transaction.status === 'Failed' && retryState !== 'retrying'

  return (
    <TableRow className="hover:bg-white/5 transition-colors">
      <TableCell className="w-10">
        {showCheckbox && (
          <Checkbox
            checked={isSelected}
            onCheckedChange={checked => onSelect(!!checked)}
          />
        )}
        {retryState === 'retrying' && (
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        )}
      </TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground">
        {transaction.id}
      </TableCell>
      <TableCell>{transaction.description}</TableCell>
      <TableCell className="tabular-nums font-medium">
        ${transaction.amount.toFixed(2)}
      </TableCell>
      <TableCell className="text-muted-foreground text-sm">{formattedDate}</TableCell>
      <TableCell>
        {retryState === 'retrying' ? (
          <span className="flex items-center gap-1.5 text-xs text-spotify-green">
            <Loader2 className="size-3 animate-spin" />
            Retrying
          </span>
        ) : (
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyles[transaction.status] ?? 'bg-white/8 text-muted-foreground'}`}>
            {transaction.status}
          </span>
        )}
      </TableCell>
      <TableCell className="text-right pr-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDownload}
          disabled={invoiceState === 'generating'}
          className="size-8 cursor-pointer text-muted-foreground hover:text-foreground"
          title={invoiceState === 'generating' ? 'Generating PDF…' : 'Download Invoice'}
        >
          {invoiceState === 'generating' ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Download className="size-4" />
          )}
        </Button>
      </TableCell>
    </TableRow>
  )
}
