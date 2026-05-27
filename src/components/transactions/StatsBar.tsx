import { Transaction } from '@/types/transaction'
import { Card } from '@/components/ui/card'
import { DollarSign, TrendingUp, AlertCircle, Clock } from 'lucide-react'

interface StatsBarProps {
  transactions: Transaction[]
}

export function StatsBar({ transactions }: StatsBarProps) {
  const successTxns = transactions.filter(t => t.status === 'Success')
  const failedCount = transactions.filter(t => t.status === 'Failed').length
  const pendingCount = transactions.filter(t => t.status === 'Pending').length
  const totalSpend = successTxns.reduce((sum, t) => sum + t.amount, 0)
  const successRate = transactions.length > 0
    ? Math.round((successTxns.length / transactions.length) * 100)
    : 0

  const stats = [
    {
      label: 'Total Spend',
      value: `$${totalSpend.toFixed(2)}`,
      icon: DollarSign,
      iconClass: 'text-spotify-green',
      valueClass: 'text-spotify-green',
    },
    {
      label: 'Success Rate',
      value: `${successRate}%`,
      icon: TrendingUp,
      iconClass: 'text-spotify-green',
      valueClass: 'text-spotify-green',
    },
    {
      label: 'Failed',
      value: String(failedCount),
      icon: AlertCircle,
      iconClass: 'text-destructive',
      valueClass: 'text-destructive',
    },
    {
      label: 'Pending',
      value: String(pendingCount),
      icon: Clock,
      iconClass: 'text-muted-foreground',
      valueClass: 'text-foreground',
    },
  ]

  return (
    <div className="grid sm:grid-cols-2 gap-3 md:grid-cols-4">
      {stats.map(({ label, value, icon: Icon, iconClass, valueClass }) => (
        <Card key={label} className="flex flex-row items-center gap-4 px-5 py-4">
          <div className={`rounded-full bg-white/5 p-2.5 ${iconClass}`}>
            <Icon className="size-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground/70">{label}</span>
            <span className={`text-2xl font-bold tabular-nums leading-none ${valueClass}`}>{value}</span>
          </div>
        </Card>
      ))}
    </div>
  )
}
