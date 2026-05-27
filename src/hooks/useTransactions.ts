'use client'

import { useState, useEffect } from 'react'
import { Transaction } from '@/types/transaction'

export function useTransactions() {
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    fetch('/api/transactions?limit=100', { signal: controller.signal })
      .then(r => {
        if (!r.ok) throw new Error(`Failed to load transactions (${r.status})`)
        return r.json()
      })
      .then(data => {
        setAllTransactions(data.transactions ?? [])
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Failed to load transactions')
        setLoading(false)
      })

    return () => controller.abort()
  }, [])

  const updateTransaction = (id: string, updates: Partial<Transaction>) => {
    setAllTransactions(prev =>
      prev.map(t => (t.id === id ? { ...t, ...updates } : t))
    )
  }

  return { allTransactions, loading, error, updateTransaction }
}
