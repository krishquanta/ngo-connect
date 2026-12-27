'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { RANKS, BADGES } from '@/lib/constants'
import Avatar from '@/components/ui/Avatar'
import { RankBadge } from '@/components/ui/Badge'
import CampaignCard from '@/components/campaign/CampaignCard'
import { CampaignCardSkeleton } from '@/components/ui/Skeleton'
import PageHeader from '@/components/layout/PageHeader'
import RankCard from '@/components/gamification/RankCard'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import type { Campaign, Badge as BadgeType } from '@/lib/types'
import { Settings } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useNGOStore } from '@/lib/store'
import Button from '@/components/ui/Button'

export default function ProfilePage() {
  const { profile, loading: authLoading, signOut } = useAuth()
  const router = useRouter()
  const storeCampaigns = useNGOStore((s) => s.campaigns)
  const storeBadges = useNGOStore((s) => s.badges)

  const [remoteCampaigns, setRemoteCampaigns] = useState<Campaign[] | null>(null)
  const [remoteBadges, setRemoteBadges] = useState<BadgeType[] | null>(null)

  const campaigns = remoteCampaigns ?? storeCampaigns
  const badges = remoteBadges ?? storeBadges

  useEffect(() => {
    if (!profile || !isSupabaseConfigured) return
    let active = true
    const fetchAll = async () => {
      try {
        const supabase = createClient()
        const [{ data: camps }, { data: bdgs }] = await Promise.all([
          supabase
            .from('campaign_members')
            .select('campaign:campaigns(*, creator:profiles!creator_id(name,username,avatar_url))')
            .eq('user_id', profile.id)
            .limit(10),
          supabase.from('badges').select('*').eq('user_id', profile.id),
        ])
        if (!active) return
        if (camps && camps.length > 0) {
          const typedCamps = camps as unknown as { campaign: Campaign | null }[]
          setRemoteCampaigns(typedCamps.map((c) => c.campaign).filter((c): c is Campaign => Boolean(c)))
        }
        if (bdgs && bdgs.length > 0) {
          setRemoteBadges(bdgs as unknown as BadgeType[])
        }
      } catch {}
    }
    fetchAll()
    return () => { active = false }
  }, [profile])

  const loading = false

  const handleSignOut = async () => {
    await signOut()
    router.push('/onboarding')
  }

  if (authLoading) {
    return (
      <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#1A1A1A] border-t-transparent animate-spin" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-dvh bg-[#F5F4F0] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-[#E8E6E1] flex items-center justify-center text-3xl">🌿</div>
        <h2 className="text-2xl font-black text-[#1A1A1A]">Your Volunteer Profile</h2>
        <p className="text-sm text-[#9A9894] max-w-xs">Sign in with your email to track your clean-ups, earn XP, and climb the city rank ladder.</p>
        <div className="pt-2 w-full max-w-xs space-y-2">
          <Button variant="primary" size="lg" fullWidth onClick={() => router.push('/onboarding/email')}>
            Sign In with Email
          </Button>
        </div>
      </div>
    )
  }

  const rank = profile.rank || 'seedling'
  const { emoji, label } = RANKS[rank] || RANKS.seedling

  return (
    <div className="min-h-dvh bg-[#F5F4F0] pb-24 max-w-4xl mx-auto w-full px-4 sm:px-6">
      <PageHeader
        title="Profile"
        right={
          <button onClick={() => router.push('/profile/settings')} className="p-1">
            <Settings size={20} />
          </button>
        }
      />

      <div className="px-5 space-y-6">
        {/* Profile header */}
        <div className="flex items-center gap-4">
          <Avatar src={profile.avatar_url} name={profile.name} size="xl" />
          <div className="flex-1">
            <h2 className="text-xl font-black text-[#1A1A1A]">{profile.name}</h2>
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#9A9894]">
              <span>@{profile.username}</span>
              {profile.email && <span>• {profile.email}</span>}
            </div>
            <div className="mt-1">
              <RankBadge rank={rank} emoji={emoji} label={label} />
            </div>
          </div>
        </div>

        {/* Rank card */}
        <RankCard xp={profile.xp || 0} rank={rank} showLadder />

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Joined', value: profile.campaigns_joined || 0 },
            { label: 'Hosted', value: profile.campaigns_hosted || 0 },
            { label: 'City', value: profile.city || '-' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-[16px] p-4 text-center shadow-card">
              <p className="text-xl font-black text-[#1A1A1A]">{s.value}</p>
              <p className="text-xs text-[#9A9894] mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Badges */}
        {badges.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-bold text-[#9A9894] uppercase tracking-wider">Badges</p>
            <div className="flex flex-wrap gap-2">
              {badges.map(b => {
                const info = BADGES[b.badge_type as keyof typeof BADGES]
                return info ? (
                  <div key={b.id} className="bg-white rounded-[14px] px-3 py-2 flex items-center gap-2 shadow-card">
                    <span className="text-xl">{info.emoji}</span>
                    <div>
                      <p className="text-xs font-bold text-[#1A1A1A]">{info.label}</p>
                      <p className="text-[10px] text-[#9A9894]">{info.desc}</p>
                    </div>
                  </div>
                ) : null
              })}
            </div>
          </div>
        )}

        {/* Campaign history */}
        <div className="space-y-3">
          <p className="text-xs font-bold text-[#9A9894] uppercase tracking-wider">Campaign History</p>
          {loading ? (
            <div className="space-y-4">{[1,2].map(i => <CampaignCardSkeleton key={i} />)}</div>
          ) : campaigns.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-[#9A9894]">No campaigns yet. Join one!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {campaigns.map(c => <CampaignCard key={c.id} campaign={c} />)}
            </div>
          )}
        </div>

        {/* Sign out */}
        <button
          onClick={handleSignOut}
          className="w-full py-4 text-sm font-semibold text-[#C4714A] text-center"
        >
          Sign Out
        </button>
      </div>
    </div>
  )
}
