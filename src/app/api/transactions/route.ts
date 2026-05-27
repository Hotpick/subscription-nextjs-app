import { NextRequest, NextResponse } from 'next/server'
import { MOCK_TRANSACTIONS } from '@/lib/mock-data'
import { TransactionStatus } from '@/types/transaction'

const PAGE_SIZE = 8
const VALID_STATUSES: TransactionStatus[] = ['Success', 'Failed', 'Pending']

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const rawStatus = searchParams.get('status')
  const status: TransactionStatus | null =
    rawStatus && VALID_STATUSES.includes(rawStatus as TransactionStatus)
      ? (rawStatus as TransactionStatus)
      : null
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
  const limit = Math.max(1, parseInt(searchParams.get('limit') ?? String(PAGE_SIZE), 10))

  const filtered = status
    ? MOCK_TRANSACTIONS.filter((t) => t.status === status)
    : MOCK_TRANSACTIONS

  const total = filtered.length
  const totalPages = Math.ceil(total / limit)
  const start = (page - 1) * limit
  const transactions = filtered.slice(start, start + limit)

  return NextResponse.json({ transactions, total, page, totalPages })
}
