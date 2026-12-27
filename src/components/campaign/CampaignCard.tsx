'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { MapPin, Calendar, Users, Sparkles } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import { formatCampaignTime } from '@/lib/utils'
import type { Campaign } from '@/lib/types'

interface CampaignCardProps {
  campaign: Campaign
  distanceKm?: number
  priority?: boolean
}

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80'

export default function CampaignCard({ campaign, distanceKm, priority = false }: CampaignCardProps) {
  const [imgError, setImgError] = useState(false)
  const filled = campaign.member_count || 0
  const needed = campaign.members_needed
  const pct = Math.round((filled / needed) * 100)

  const photo = !imgError && campaign.photo_urls?.[0] ? campaign.photo_urls[0] : FALLBACK_IMAGE

  return (
    <Link href={`/campaign/${campaign.id}`} className="block h-full group">
      <div className="bg-white rounded-[22px] overflow-hidden shadow-card border border-[#E8E6E1]/70 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col h-full">
        {/* Photo Container */}
        <div className="relative w-full h-52 sm:h-56 bg-[#E8E6E1] overflow-hidden">
          <Image
            src={photo}
            alt={campaign.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            onError={() => setImgError(true)}
            preload={priority}
            loading={priority ? 'eager' : undefined}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60" />

          {/* Status Badge */}
          <div className="absolute top-3 left-3">
            <StatusBadge status={campaign.status} />
          </div>

          {/* Distance Pill */}
          {distanceKm !== undefined && (
            <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm">
              📍 {distanceKm < 1 ? `${Math.round(distanceKm * 1000)}m` : `${distanceKm.toFixed(1)}km`}
            </div>
          )}
        </div>

        {/* Card Content */}
        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <h3 className="font-extrabold text-[#1A1A1A] text-lg leading-snug line-clamp-2 group-hover:text-[#6B8F71] transition-colors">
              {campaign.title}
            </h3>

            <div className="flex flex-col gap-1.5 text-xs text-[#7A7874]">
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-[#C4714A] shrink-0" />
                <span className="font-medium text-[#1A1A1A]">{formatCampaignTime(campaign.scheduled_at)}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-[#C4714A] shrink-0" />
                <span className="line-clamp-1">{campaign.location_name}</span>
              </div>
            </div>
          </div>

          {/* Members progress bar */}
          <div className="space-y-2 pt-1 border-t border-[#E8E6E1]/60">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-[#7A7874]">
                <Users size={13} className="text-[#1A1A1A]" />
                <span className="font-semibold text-[#1A1A1A]">{filled}</span> of {needed} volunteers
              </div>
              <span className="text-xs font-bold text-[#1A1A1A]">{pct}%</span>
            </div>
            <div className="h-2 bg-[#E8E6E1] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  background: campaign.status === 'full' ? '#6B8F71' : '#1A1A1A'
                }}
              />
            </div>
          </div>

          {/* Footer author & CTA */}
          <div className="flex items-center justify-between pt-1">
            {campaign.creator ? (
              <div className="text-xs text-[#9A9894] truncate max-w-[140px]">
                by <span className="font-semibold text-[#1A1A1A]">@{campaign.creator.username}</span>
              </div>
            ) : <div />}

            <Button
              size="sm"
              variant={campaign.is_member ? 'sage' : campaign.status === 'full' ? 'primary' : 'primary'}
              className="text-xs font-bold"
            >
              {campaign.is_member ? '✓ Joined' : campaign.status === 'full' ? 'View Chat' : 'Join'}
            </Button>
          </div>
        </div>
      </div>
    </Link>
  )
}
