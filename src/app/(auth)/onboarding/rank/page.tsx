'use client'

import { useRouter } from 'next/navigation'
import { RANKS, RANK_ORDER } from '@/lib/constants'
import Button from '@/components/ui/Button'

export default function RankIntroPage() {
  const router = useRouter()

  return (
    <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center px-4 py-8 sm:py-12 safe-top safe-bottom">
      <div className="w-full max-w-[460px] bg-white rounded-[28px] p-6 sm:p-8 shadow-card border border-[#E8E6E1] space-y-6">
        {/* Progress */}
        <div className="h-1.5 bg-[#1A1A1A] rounded-full" />

        <div className="space-y-5">
          <div className="text-center space-y-1">
            <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] tracking-tight">Meet your rank</h1>
            <p className="text-[#9A9894] text-sm">Complete clean-ups, earn XP, climb the city ladder.</p>
          </div>

          {/* Current rank card */}
          <div className="bg-[#1A1A1A] rounded-[20px] p-5 text-center shadow-card">
            <div className="text-4xl mb-1.5">{RANKS.seedling.emoji}</div>
            <h2 className="text-xl font-black text-[#F5F4F0]">You are a Seedling</h2>
            <p className="text-[#9A9894] text-xs mt-0.5">Your first clean-up unlocks Sprout</p>
          </div>

          {/* Rank ladder */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-bold text-[#9A9894] uppercase tracking-wider">The Rank Ladder</p>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {RANK_ORDER.map((rank, i) => (
                <div
                  key={rank}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[12px] ${
                    i === 0 ? 'bg-[#6B8F71] text-white' : 'bg-[#F5F4F0] text-[#9A9894]'
                  }`}
                >
                  <span className="text-lg">{RANKS[rank].emoji}</span>
                  <div className="flex-1">
                    <span className={`font-semibold text-xs ${i === 0 ? 'text-white' : 'text-[#1A1A1A]'}`}>
                      {RANKS[rank].label}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium">{RANKS[rank].minXP === 0 ? 'Start' : `${RANKS[rank].minXP} XP`}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-2">
          <Button variant="sage" size="lg" fullWidth onClick={() => router.push('/home')}>
            Enter NGOConnect 🚀
          </Button>
        </div>
      </div>
    </div>
  )
}
