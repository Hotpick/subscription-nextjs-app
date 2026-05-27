export type TransactionStatus = 'Success' | 'Failed' | 'Pending'

export interface Transaction {
  id: string
  amount: number
  currency: string
  description: string
  date: string // ISO 8601
  status: TransactionStatus
}
