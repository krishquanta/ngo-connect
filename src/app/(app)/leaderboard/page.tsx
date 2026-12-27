'use client'

import { useEffect, useMemo, useState } from 'react'
import Avatar from '@/components/ui/Avatar'
import PageHeader from '@/components/layout/PageHeader'
import { RANKS } from '@/lib/constants'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth-context'
import { DEMO_PROFILES } from '@/lib/mock-data'
import type { Profile } from '@/lib/types'

function MedalIcon({ position }: { position: number }) {
  if (position === 1) return <span className="text-2xl">🥇</span>
  if (position === 2) return <span className="text-2xl">🥈</span>
  if (position === 3) return <span className="text-2xl">🥉</span>
  return <span className="text-sm font-bold text-[#9A9894] w-8 text-center">#{position}</span>
}

function mergeAndSortLeaders(base: Profile[], profile: Profile | null): Profile[] {
  const list = [...base]
  if (list.length < 5) {
    for (const sample of DEMO_PROFILES) {
      if (!list.some((l) => l.username === sample.username)) {
        list.push(sample)
      }
    }
  }
  if (profile && !list.some((p) => p.id === profile.id)) {
    list.push(profile)
  }
  return list.sort((a, b) => (b.xp || 0) - (a.xp || 0))
}

export default function LeaderboardPage() {
  const { profile } = useAuth()
  const [tab, setTab] = useState<'city' | 'all'>('city')
  const [remoteLeaders, setRemoteLeaders] = useState<Profile[] | null>(null)

  const leaders = useMemo(
    () => mergeAndSortLeaders(remoteLeaders ?? DEMO_PROFILES, profile),
    [remoteLeaders, profile]
  )

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    const fetchLeaders = async () => {
      try {
        const supabase = createClient()
        let query = supabase
          .from('profiles')
          .select('*')
          .order('xp', { ascending: false })
          .limit(50)

        if (tab === 'city' && profile?.city) {
          query = query.eq('city', profile.city)
        }

        const { data } = await query
        if (active && data && data.length > 0) {
          setRemoteLeaders(data as Profile[])
        }
      } catch {}
    }
    fetchLeaders()
    return () => { active = false }
  }, [tab, profile?.city])

  const loading = false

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
