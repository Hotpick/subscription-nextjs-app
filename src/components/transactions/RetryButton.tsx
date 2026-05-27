'use client'

import { Button } from '@/components/ui/button'
import { Loader2, RefreshCw } from 'lucide-react'

interface RetryButtonProps {
  count: number
  isRetrying: boolean
  onRetry: () => void
}

export function RetryButton({ count, isRetrying, onRetry }: RetryButtonProps) {
  if (count === 0 && !isRetrying) return null

  return (
    <Button onClick={onRetry} size="sm" disabled={isRetrying} className="uppercase tracking-wider text-xs font-bold">
      {isRetrying ? (
        <>
          <Loader2 className="size-3.5 animate-spin" />
          Retrying…
        </>
      ) : (
        <>
          <RefreshCw className="size-3.5" />
          Retry Selected ({count})
        </>
      )}
    </Button>
  )
}
