import { cn } from '@/lib/utils'
import type { CampaignStatus } from '@/lib/types'
import { STATUS_CONFIG } from '@/lib/constants'

export function StatusBadge({ status }: { status: CampaignStatus }) {
  const config = STATUS_CONFIG[status]
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wider',
      status === 'live' ? 'bg-[#C4714A] text-white' :
      status === 'full' ? 'bg-[#6B8F71] text-white' :
      'bg-[#1A1A1A] text-[#F5F4F0]'
    )}>
      {status === 'live' && <span className="w-1.5 h-1.5 rounded-full bg-white live-dot" />}
      {config.label}
    </span>
  )
}

export function RankBadge({ rank, emoji, label }: { rank: string; emoji: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 bg-[#E8E6E1] px-3 py-1.5 rounded-full text-xs font-semibold text-[#1A1A1A]">
      {emoji} {label}
    </span>
  )
}

export function XPBadge({ amount }: { amount: number }) {
  return (
    <span className="inline-flex items-center gap-1 bg-[#C4714A] text-white px-2 py-0.5 rounded-full text-[11px] font-bold">
      +{amount} XP
    </span>
  )
}
