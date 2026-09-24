import { RANKS, RANK_ORDER, getRankProgress, getNextRank, getXPToNextRank } from '@/lib/constants'
import ProgressBar from '@/components/ui/ProgressBar'
import type { UserRank } from '@/lib/types'

interface RankCardProps {
  xp: number
  rank: UserRank
  showLadder?: boolean
}

export default function RankCard({ xp, rank, showLadder = false }: RankCardProps) {
  const { emoji, label } = RANKS[rank]
  const progress = getRankProgress(xp, rank)
  const next = getNextRank(rank)
  const xpToNext = getXPToNextRank(xp, rank)

  return (
    <div className="bg-[#1A1A1A] text-[#F5F4F0] rounded-[20px] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[#9A9894] text-xs font-semibold uppercase tracking-wider">Your Rank</p>
          <h3 className="text-2xl font-black mt-1">{emoji} {label}</h3>
        </div>
        <div className="text-right">
          <p className="text-[#9A9894] text-xs">Total XP</p>
          <p className="text-xl font-black text-[#C4714A]">{xp.toLocaleString()}</p>
        </div>
      </div>

      {next && (
        <div className="space-y-1.5">
          <ProgressBar value={progress} />
          <p className="text-[11px] text-[#9A9894]">
            {xpToNext} XP to {RANKS[next].emoji} {RANKS[next].label}
          </p>
        </div>
      )}

      {showLadder && (
        <div className="flex gap-2 pt-2 overflow-x-auto scrollbar-hide">
          {RANK_ORDER.map((r) => {
            const isActive = r === rank
            const isPast = RANK_ORDER.indexOf(r) < RANK_ORDER.indexOf(rank)
            return (
              <div
                key={r}
                className={`flex flex-col items-center gap-1 shrink-0 px-2 py-1.5 rounded-xl transition-all ${
                  isActive ? 'bg-[#C4714A]' : isPast ? 'bg-[#2a2a2a]' : 'bg-[#2a2a2a] opacity-40'
                }`}
              >
                <span className="text-base">{RANKS[r].emoji}</span>
                <span className="text-[9px] font-bold">{RANKS[r].label}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
