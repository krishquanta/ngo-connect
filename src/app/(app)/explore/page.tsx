'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { MapPin, Calendar, Users, ArrowRight } from 'lucide-react'
import TopBar from '@/components/layout/TopBar'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusBadge } from '@/components/ui/Badge'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useNGOStore } from '@/lib/store'
import { formatCampaignTime } from '@/lib/utils'
import type { Campaign } from '@/lib/types'

const MapView = dynamic(() => import('@/components/campaign/MapView'), {
  ssr: false,
  loading: () => <Skeleton className="w-full h-full min-h-[500px]" />
})

export default function ExplorePage() {
  const storeCampaigns = useNGOStore((s) => s.campaigns)
  const [remoteCampaigns, setRemoteCampaigns] = useState<Campaign[] | null>(null)
  const campaigns = remoteCampaigns ?? storeCampaigns

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    try {
      const supabase = createClient()
      supabase
        .from('campaigns')
        .select('id,title,lat,lng,status,photo_urls,scheduled_at,members_needed,location_name')
        .in('status', ['live','scheduled','full'])
        .then(({ data }) => {
          if (active && data && data.length > 0) {
            setRemoteCampaigns(data as Campaign[])
          }
        })
    } catch {}
    return () => { active = false }
  }, [])

  return (
    <div className="flex flex-col h-dvh bg-[#F5F4F0] overflow-hidden">
      <TopBar title="Explore Clean-up Map" />

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* Left Desktop Sidebar with Campaign Cards */}
        <aside className="hidden md:flex flex-col w-80 lg:w-96 bg-white border-r border-[#E8E6E1] shrink-0 overflow-y-auto">
          <div className="p-4 border-b border-[#E8E6E1] bg-[#F5F4F0]/60 sticky top-0 z-10">
            <h2 className="font-extrabold text-[#1A1A1A] text-base">Clean-ups on Map</h2>
            <p className="text-xs text-[#9A9894] mt-0.5">{campaigns.length} active sites in Chennai</p>
          </div>

          <div className="p-3 space-y-3 flex-1 overflow-y-auto">
            {campaigns.map((c) => (
              <Link
                key={c.id}
                href={`/campaign/${c.id}`}
                className="block p-3.5 rounded-[16px] bg-[#F5F4F0] hover:bg-[#E8E6E1] transition-all border border-transparent hover:border-[#1A1A1A]/10 group"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-bold text-sm text-[#1A1A1A] group-hover:text-[#6B8F71] transition-colors line-clamp-1">
                    {c.title}
                  </h4>
                  <StatusBadge status={c.status} />
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#7A7874] mt-2">
                  <MapPin size={12} className="text-[#C4714A] shrink-0" />
                  <span className="line-clamp-1">{c.location_name}</span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#9A9894] mt-2 pt-2 border-t border-[#E8E6E1]">
                  <span>{formatCampaignTime(c.scheduled_at)}</span>
                  <span className="font-semibold text-[#1A1A1A] group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                    View <ArrowRight size={10} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </aside>

        {/* Map Container */}
        <main className="flex-1 h-full w-full relative">
          <MapView campaigns={campaigns} />
        </main>
      </div>
    </div>
  )
}
