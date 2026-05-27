'use client'

import { Transaction } from '@/types/transaction'
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TransactionRow } from './TransactionRow'

export type RetryState = 'idle' | 'retrying' | 'success' | 'failed'

interface TransactionsTableProps {
  transactions: Transaction[]
  selected: Set<string>
  retryStates: Map<string, RetryState>
  onSelectChange: (id: string, checked: boolean) => void
}

const headClass = 'text-[10px] uppercase tracking-widest text-muted-foreground/70'

export function TransactionsTable({
  transactions,
  selected,
  retryStates,
  onSelectChange,
}: TransactionsTableProps) {
  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className={`w-10 ${headClass}`} />
            <TableHead className={headClass}>ID</TableHead>
            <TableHead className={headClass}>Description</TableHead>
            <TableHead className={headClass}>Amount</TableHead>
            <TableHead className={headClass}>Date</TableHead>
            <TableHead className={headClass}>Status</TableHead>
            <TableHead className={`text-right pr-6 ${headClass}`}>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.length === 0 ? (
            <TableRow>
              <td colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                No transactions found
              </td>
            </TableRow>
          ) : (
            transactions.map(transaction => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                retryState={retryStates.get(transaction.id) ?? 'idle'}
                isSelected={selected.has(transaction.id)}
                onSelect={checked => onSelectChange(transaction.id, checked)}
              />
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
