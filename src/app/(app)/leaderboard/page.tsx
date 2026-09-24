'use client'

import { useEffect, useState } from 'react'
import Avatar from '@/components/ui/Avatar'
import PageHeader from '@/components/layout/PageHeader'
import { RANKS } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth-context'
import { DEMO_PROFILES } from '@/lib/mock-data'
import type { Profile } from '@/lib/types'

function MedalIcon({ position }: { position: number }) {
  if (position === 1) return <span className="text-2xl">🥇</span>
  if (position === 2) return <span className="text-2xl">🥈</span>
  if (position === 3) return <span className="text-2xl">🥉</span>
  return <span className="text-sm font-bold text-[#9A9894] w-8 text-center">#{position}</span>
}

export default function LeaderboardPage() {
  const { profile } = useAuth()
  const supabase = createClient()

  const [tab, setTab] = useState<'city' | 'all'>('city')
  const [leaders, setLeaders] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [myRank, setMyRank] = useState<number | null>(null)

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      try {
        let query = supabase
          .from('profiles')
          .select('*')
          .order('xp', { ascending: false })
          .limit(50)

        if (tab === 'city' && profile?.city) {
          query = query.eq('city', profile.city)
        }

        const { data } = await query
        let allLeaders: Profile[] = data && data.length > 0 ? (data as Profile[]) : [...DEMO_PROFILES]

        // Ensure fake seed leaders populate the board if DB has few users
        if (allLeaders.length < 5) {
          for (const sample of DEMO_PROFILES) {
            if (!allLeaders.some(l => l.username === sample.username)) {
              allLeaders.push(sample)
            }
          }
        }

        // Seamlessly include current user
        if (profile && !allLeaders.some(p => p.id === profile.id)) {
          allLeaders.push(profile)
        }

        const sorted = allLeaders.sort((a, b) => (b.xp || 0) - (a.xp || 0))
        setLeaders(sorted)
        const pos = sorted.findIndex((p: Profile) => p.id === profile?.id)
        setMyRank(pos >= 0 ? pos + 1 : null)
        setLoading(false)
        return
      } catch {
        const combined = [...DEMO_PROFILES]
        if (profile && !combined.some(p => p.id === profile.id)) {
          combined.push(profile)
        }
        const sorted = combined.sort((a, b) => (b.xp || 0) - (a.xp || 0))
        setLeaders(sorted)
        const pos = sorted.findIndex((p: Profile) => p.id === profile?.id)
        setMyRank(pos >= 0 ? pos + 1 : null)
        setLoading(false)
      }
    }
    fetch()
  }, [tab, profile])

  return (
    <div className="min-h-dvh bg-[#F5F4F0] pb-24 max-w-4xl mx-auto w-full px-4 sm:px-6">
      <PageHeader title="Leaderboard" />

      {/* Tabs */}
      <div className="px-5 mb-4">
        <div className="flex bg-[#E8E6E1] rounded-[14px] p-1">
          {(['city', 'all'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 rounded-[10px] text-sm font-semibold transition-all ${
                tab === t ? 'bg-[#1A1A1A] text-[#F5F4F0]' : 'text-[#9A9894]'
              }`}
            >
              {t === 'city' ? `📍 ${profile?.city || 'City'}` : '🌍 All-Time'}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3 podium */}
      {!loading && leaders.length >= 3 && (
        <div className="px-5 mb-6">
          <div className="flex items-end justify-center gap-3">
            {/* 2nd */}
            <div className="flex flex-col items-center gap-2">
              <Avatar src={leaders[1].avatar_url} name={leaders[1].name} size="lg" />
              <p className="text-xs font-bold text-[#1A1A1A] text-center max-w-[70px] truncate">{leaders[1].name}</p>
              <div className="w-20 h-16 bg-[#E8E6E1] rounded-t-[10px] flex items-start justify-center pt-2">
                <span className="text-2xl">🥈</span>
              </div>
            </div>
            {/* 1st */}
            <div className="flex flex-col items-center gap-2">
              <div className="relative">
                <Avatar src={leaders[0].avatar_url} name={leaders[0].name} size="xl" />
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-2xl">👑</div>
              </div>
              <p className="text-xs font-bold text-[#1A1A1A] text-center max-w-[80px] truncate">{leaders[0].name}</p>
              <div className="w-20 h-24 bg-[#1A1A1A] rounded-t-[10px] flex items-start justify-center pt-2">
                <span className="text-2xl">🥇</span>
              </div>
            </div>
            {/* 3rd */}
            <div className="flex flex-col items-center gap-2">
              <Avatar src={leaders[2].avatar_url} name={leaders[2].name} size="lg" />
              <p className="text-xs font-bold text-[#1A1A1A] text-center max-w-[70px] truncate">{leaders[2].name}</p>
              <div className="w-20 h-10 bg-[#E8E6E1] rounded-t-[10px] flex items-start justify-center pt-2">
                <span className="text-2xl">🥉</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full list */}
      <div className="px-5 space-y-2">
        {loading ? (
          <div className="text-center py-10">
            <div className="w-6 h-6 rounded-full border-2 border-[#1A1A1A] border-t-transparent animate-spin mx-auto" />
          </div>
        ) : leaders.map((p, i) => {
          const isMe = p.id === profile?.id
          const rankInfo = RANKS[p.rank] || RANKS.seedling
          return (
            <div
              key={p.id}
              className={`flex items-center gap-3 p-3 rounded-[16px] transition-all ${
                isMe ? 'bg-[#6B8F71]/10 border-2 border-[#6B8F71]' : 'bg-white shadow-card'
              }`}
            >
              <MedalIcon position={i + 1} />
              <Avatar src={p.avatar_url} name={p.name} size="sm" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-[#1A1A1A] truncate">
                  {p.name}{isMe ? ' (you)' : ''}
                </p>
                <p className="text-xs text-[#9A9894]">{rankInfo.emoji} {rankInfo.label}</p>
              </div>
              <div className="text-right">
                <p className="font-black text-[#C4714A] text-sm">{(p.xp || 0).toLocaleString()}</p>
                <p className="text-[10px] text-[#9A9894]">XP</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
