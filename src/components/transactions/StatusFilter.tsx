'use client'

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TransactionStatus } from '@/types/transaction'

type FilterStatus = 'All' | TransactionStatus

interface StatusFilterProps {
  value: FilterStatus
  onChange: (value: FilterStatus) => void
}

const TABS: FilterStatus[] = ['All', 'Success', 'Failed', 'Pending']

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <Tabs value={value} onValueChange={v => onChange(v as FilterStatus)} className="w-full sm:w-auto">
      <TabsList className="w-full sm:w-auto rounded-full bg-white/5 p-1 gap-0.5">
        {TABS.map(tab => (
          <TabsTrigger
            key={tab}
            value={tab}
            className="flex-1 sm:flex-none rounded-full px-4 text-xs font-bold uppercase tracking-wider text-muted-foreground data-[state=active]:bg-foreground data-[state=active]:text-background data-[state=active]:shadow-none transition-all cursor-pointer"
          >
            {tab}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
