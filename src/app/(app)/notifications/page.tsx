'use client'

import { useEffect, useState } from 'react'
import { Bell, Users, Trophy, MapPin } from 'lucide-react'
import PageHeader from '@/components/layout/PageHeader'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth-context'
import { formatRelativeTime } from '@/lib/utils'
import type { Notification } from '@/lib/types'

function NotifIcon({ title }: { title: string }) {
  if (title.includes('joined')) return <Users size={18} className="text-[#6B8F71]" />
  if (title.includes('XP') || title.includes('rank')) return <Trophy size={18} className="text-[#C4714A]" />
  if (title.includes('campaign') || title.includes('nearby')) return <MapPin size={18} className="text-[#1A1A1A]" />
  return <Bell size={18} className="text-[#9A9894]" />
}

export default function NotificationsPage() {
  const { user } = useAuth()
  const [notifs, setNotifs] = useState<Notification[]>([])

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return
    const supabase = createClient()
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => data && setNotifs(data as Notification[]))
  }, [user])

  return (
    <div className="min-h-dvh bg-[#F5F4F0] max-w-3xl mx-auto w-full px-4 sm:px-6">
      <PageHeader title="Notifications" />
      <div className="px-4 space-y-2">
        {notifs.length === 0 ? (
          <div className="text-center py-20 space-y-3">
            <Bell size={48} className="text-[#E8E6E1] mx-auto" />
            <p className="font-semibold text-[#1A1A1A]">All quiet here</p>
            <p className="text-sm text-[#9A9894]">Notifications will appear when you join or create campaigns.</p>
          </div>
        ) : (
          notifs.map(n => (
            <div
              key={n.id}
              className={`flex items-start gap-3 p-4 rounded-[16px] transition-all ${
                n.read ? 'bg-white' : 'bg-[#6B8F71]/10 border border-[#6B8F71]/20'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-[#E8E6E1] flex items-center justify-center shrink-0">
                <NotifIcon title={n.title} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-[#1A1A1A]">{n.title}</p>
                <p className="text-xs text-[#9A9894] mt-0.5">{n.body}</p>
                <p className="text-[10px] text-[#9A9894] mt-1">{formatRelativeTime(n.created_at)}</p>
              </div>
              {!n.read && <div className="w-2 h-2 rounded-full bg-[#6B8F71] mt-1 shrink-0" />}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
