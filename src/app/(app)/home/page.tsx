'use client'

import { useEffect, useState } from 'react'
import { MapPin, TrendingUp, Sparkles, Plus, Trophy, Shield, Users, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import TopBar from '@/components/layout/TopBar'
import CampaignCard from '@/components/campaign/CampaignCard'
import RankCard from '@/components/gamification/RankCard'
import { CampaignCardSkeleton } from '@/components/ui/Skeleton'
import Avatar from '@/components/ui/Avatar'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth-context'
import { useNGOStore } from '@/lib/store'
import { DEMO_PROFILES } from '@/lib/mock-data'
import { RANKS } from '@/lib/constants'
import type { Campaign } from '@/lib/types'
import { haversineDistance, cn } from '@/lib/utils'

export default function HomePage() {
  const { profile } = useAuth()
  const storeCampaigns = useNGOStore((s) => s.campaigns)
  const [campaigns, setCampaigns] = useState<Campaign[]>(storeCampaigns)
  const [selectedTag, setSelectedTag] = useState<string>('all')
  const [loading, setLoading] = useState(false)
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>({
    lat: 13.0499,
    lng: 80.2824, // Marina Beach default
  })

  useEffect(() => {
    setCampaigns(storeCampaigns)
  }, [storeCampaigns])

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      )
    }
  }, [])

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        const supabase = createClient()
        const { data } = await supabase
          .from('campaigns')
          .select(`
            *,
            creator:profiles!creator_id(id,name,username,avatar_url),
            member_count:campaign_members(count)
          `)
          .in('status', ['live', 'scheduled', 'full'])
          .order('created_at', { ascending: false })
          .limit(20)

        if (data && data.length > 0) {
          const processed = data.map((c: any) => ({
            ...c,
            member_count: c.member_count?.[0]?.count || 0,
          }))
          setCampaigns(processed)
        }
      } catch {
        // Fall back to reactive store
      }
    }
    fetchCampaigns()
  }, [])

  const tags = [
    { id: 'all', label: 'All Cleanups' },
    { id: 'beach', label: '🏖️ Beach' },
    { id: 'roads', label: '🛣️ Roads & Streets' },
    { id: 'parks', label: '🌳 Parks' },
  ]

  const filteredCampaigns = campaigns.filter((c) => {
    if (selectedTag === 'all') return true
    if (selectedTag === 'beach') return c.title.toLowerCase().includes('beach') || c.location_name.toLowerCase().includes('beach')
    if (selectedTag === 'roads') return c.title.toLowerCase().includes('road') || c.location_name.toLowerCase().includes('street')
    if (selectedTag === 'parks') return c.title.toLowerCase().includes('park') || c.location_name.toLowerCase().includes('temple')
    return true
  })

  const withDistance = filteredCampaigns.map((c) => ({
    ...c,
    distanceKm: userLocation
      ? haversineDistance(userLocation.lat, userLocation.lng, c.lat, c.lng)
      : undefined,
  })).sort((a, b) => {
    if (a.distanceKm !== undefined && b.distanceKm !== undefined) return a.distanceKm - b.distanceKm
    return 0
  })

  const topLeaders = [...DEMO_PROFILES].sort((a, b) => (b.xp || 0) - (a.xp || 0)).slice(0, 3)

  return (
    <div className="min-h-dvh bg-[#F5F4F0]">
      <TopBar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Desktop & Laptop Grid Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Main Feed Column (8 cols on desktop) */}
          <div className="lg:col-span-8 space-y-6">

            {/* Welcome Banner Card */}
            <div className="bg-white rounded-[24px] p-6 sm:p-7 shadow-card border border-[#E8E6E1]/70 relative overflow-hidden">
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🌿</span>
                    <span className="text-xs font-bold text-[#6B8F71] uppercase tracking-wider">Chennai Clean-up Network</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] tracking-tight">
                    Hey {profile?.name?.split(' ')[0] || 'Volunteer'} 👋
                  </h1>
                  <p className="text-sm text-[#7A7874] font-medium max-w-md leading-relaxed">
                    Spot trash in your neighbourhood? Snap a photo, gather volunteers, clean together, and level up.
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-3 shrink-0">
                  <div className="flex items-center gap-2 bg-[#F5F4F0] px-3.5 py-2 rounded-xl text-xs font-bold text-[#1A1A1A]">
                    <MapPin size={14} className="text-[#C4714A]" />
                    <span>{profile?.city || 'Chennai'}</span>
                    <span className="w-2 h-2 rounded-full bg-[#6B8F71] live-dot ml-1" />
                  </div>

                  <Link
                    href="/create"
                    className="flex items-center gap-2 bg-[#1A1A1A] text-[#F5F4F0] px-5 py-2.5 rounded-[14px] text-xs font-bold shadow-button hover:bg-[#2a2a2a] active:scale-95 transition-all"
                  >
                    <Plus size={15} strokeWidth={2.5} className="text-[#6B8F71]" />
                    <span>Post New Drive</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Filter Chips & Feed Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-[#1A1A1A] text-xl tracking-tight">
                  Active Clean-ups
                </h2>
                <span className="bg-[#1A1A1A] text-[#F5F4F0] text-xs font-bold px-2.5 py-0.5 rounded-full">
                  {withDistance.length}
                </span>
              </div>

              {/* Tag filters */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-hide">
                {tags.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTag(t.id)}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap',
                      selectedTag === t.id
                        ? 'bg-[#1A1A1A] text-[#F5F4F0] shadow-sm'
                        : 'bg-white text-[#7A7874] hover:text-[#1A1A1A] border border-[#E8E6E1]'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Responsive Campaign Cards Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <CampaignCardSkeleton key={i} />
                ))}
              </div>
            ) : withDistance.length === 0 ? (
              <div className="text-center py-16 space-y-4 bg-white rounded-[24px] p-8 shadow-card border border-[#E8E6E1]">
                <div className="text-6xl">🏖️</div>
                <div className="space-y-1">
                  <h3 className="font-extrabold text-lg text-[#1A1A1A]">No campaigns matching this category</h3>
                  <p className="text-sm text-[#9A9894]">Be the pioneer to start a drive in your area!</p>
                </div>
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 bg-[#1A1A1A] text-white px-6 py-3 rounded-[14px] text-sm font-bold shadow-button"
                >
                  <Plus size={16} />
                  <span>Create Clean-up Campaign</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {withDistance.map((c) => (
                  <CampaignCard key={c.id} campaign={c} distanceKm={c.distanceKm} />
                ))}
              </div>
            )}
          </div>

          {/* Right Desktop Sidebar Column (4 cols on desktop) */}
          <div className="hidden lg:block lg:col-span-4 space-y-6 sticky top-24">

            {/* Volunteer Rank Card */}
            <RankCard xp={profile?.xp || 0} rank={profile?.rank || 'seedling'} showLadder />

            {/* Volunteer Quick Impact Stats */}
            <div className="bg-white rounded-[22px] p-5 shadow-card border border-[#E8E6E1]/70 space-y-4">
              <h3 className="text-sm font-extrabold text-[#1A1A1A] uppercase tracking-wider">Your Impact</h3>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-[#F5F4F0] rounded-[16px] p-3 text-center">
                  <p className="text-xl font-black text-[#1A1A1A]">{profile?.campaigns_joined || 0}</p>
                  <p className="text-[10px] text-[#9A9894] font-semibold mt-0.5">Joined</p>
                </div>
                <div className="bg-[#F5F4F0] rounded-[16px] p-3 text-center">
                  <p className="text-xl font-black text-[#1A1A1A]">{profile?.campaigns_hosted || 0}</p>
                  <p className="text-[10px] text-[#9A9894] font-semibold mt-0.5">Hosted</p>
                </div>
                <div className="bg-[#F5F4F0] rounded-[16px] p-3 text-center">
                  <p className="text-xl font-black text-[#6B8F71]">28</p>
                  <p className="text-[10px] text-[#9A9894] font-semibold mt-0.5">Bags Saved</p>
                </div>
              </div>
            </div>

            {/* Top Volunteers Preview */}
            <div className="bg-white rounded-[22px] p-5 shadow-card border border-[#E8E6E1]/70 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy size={16} className="text-[#C4714A]" />
                  <h3 className="text-sm font-extrabold text-[#1A1A1A] uppercase tracking-wider">City Champions</h3>
                </div>
                <Link href="/leaderboard" className="text-xs font-bold text-[#6B8F71] hover:underline flex items-center gap-1">
                  <span>View All</span>
                  <ArrowRight size={12} />
                </Link>
              </div>

              <div className="space-y-2.5 pt-1">
                {topLeaders.map((u, idx) => (
                  <div key={u.id} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-[#F5F4F0] transition-colors">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-black w-5 text-center">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
                      </span>
                      <Avatar src={u.avatar_url} name={u.name} size="sm" />
                      <div>
                        <p className="text-xs font-bold text-[#1A1A1A] line-clamp-1">{u.name}</p>
                        <p className="text-[10px] text-[#9A9894]">@{u.username}</p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-[#C4714A]">{u.xp} XP</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Direct Create Callout */}
            <div className="bg-[#1A1A1A] text-[#F5F4F0] rounded-[22px] p-5 space-y-3 shadow-card">
              <div className="flex items-center gap-2 text-[#6B8F71]">
                <Sparkles size={16} />
                <span className="text-xs font-bold uppercase tracking-wider">Spotted a messy spot?</span>
              </div>
              <p className="text-xs text-[#E8E6E1] leading-relaxed">
                Take a quick photo, choose date and volunteers needed, and watch your neighbours rally together!
              </p>
              <Link
                href="/create"
                className="w-full flex items-center justify-center gap-2 bg-[#6B8F71] hover:bg-[#5a7d60] text-white py-2.5 rounded-[12px] text-xs font-bold transition-all shadow-button"
              >
                <Plus size={14} />
                <span>Launch New Clean-up Drive</span>
              </Link>
            </div>

          </div>

        </div>
      </main>
    </div>
  )
}
