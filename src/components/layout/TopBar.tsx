'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, Home, Map, Trophy, Plus, Sparkles } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import Avatar from '@/components/ui/Avatar'
import { RANKS } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface TopBarProps {
  title?: string
  showLogo?: boolean
  right?: React.ReactNode
}

export default function TopBar({ title, showLogo = true, right }: TopBarProps) {
  const { profile } = useAuth()
  const pathname = usePathname()

  const navLinks = [
    { href: '/home', label: 'Home', icon: Home },
    { href: '/explore', label: 'Explore Map', icon: Map },
    { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { href: '/notifications', label: 'Alerts', icon: Bell },
  ]

  const rank = profile?.rank || 'seedling'
  const rankInfo = RANKS[rank] || RANKS.seedling

  return (
    <header className="sticky top-0 glass border-b border-[#E8E6E1] z-30 safe-top">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
        {/* Brand Logo / Page Title */}
        <div className="flex items-center gap-8">
          {showLogo ? (
            <Link href="/home" className="flex items-center gap-2 group">
              <span className="text-2xl group-hover:scale-110 transition-transform">🌿</span>
              <span className="text-[#1A1A1A] font-black text-2xl tracking-tight">
                NGO<span className="text-[#6B8F71]">Connect</span>
              </span>
            </Link>
          ) : (
            <h1 className="text-[#1A1A1A] font-bold text-xl">{title}</h1>
          )}

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href)
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    'flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200',
                    active
                      ? 'bg-[#1A1A1A] text-[#F5F4F0] shadow-sm'
                      : 'text-[#5A5854] hover:text-[#1A1A1A] hover:bg-[#E8E6E1]/60'
                  )}
                >
                  <Icon size={16} strokeWidth={active ? 2.5 : 2} />
                  <span>{label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {right}

          {/* Desktop CTA Button */}
          <Link
            href="/create"
            className="hidden md:flex items-center gap-2 bg-[#1A1A1A] text-[#F5F4F0] px-4 py-2 rounded-[14px] text-sm font-bold shadow-button hover:bg-[#2a2a2a] active:scale-95 transition-all"
          >
            <Plus size={16} strokeWidth={2.5} className="text-[#6B8F71]" />
            <span>Start Clean-up</span>
          </Link>

          {/* Desktop Rank Badge */}
          <div className="hidden lg:flex items-center gap-1.5 bg-[#E8E6E1] px-3 py-1.5 rounded-full text-xs font-bold text-[#1A1A1A]">
            <span>{rankInfo.emoji}</span>
            <span>{rankInfo.label}</span>
            <span className="text-[#C4714A] font-extrabold ml-1">{(profile?.xp || 0)} XP</span>
          </div>

          {/* Mobile Alerts Icon */}
          <Link href="/notifications" className="relative p-1 md:hidden">
            <Bell size={22} strokeWidth={1.8} className="text-[#1A1A1A]" />
          </Link>

          {/* User Profile Avatar / Chip */}
          <Link
            href={profile ? "/profile" : "/onboarding/email"}
            className="flex items-center gap-2.5 p-1 rounded-full md:rounded-2xl hover:bg-[#E8E6E1]/60 transition-colors"
          >
            <Avatar src={profile?.avatar_url} name={profile?.name || 'Sign In'} size="sm" />
            <div className="hidden md:block text-left pr-2">
              <p className="text-xs font-bold text-[#1A1A1A] leading-tight line-clamp-1">{profile?.name || 'Sign In'}</p>
              <p className="text-[10px] text-[#9A9894]">{profile ? `@${profile.username}` : 'Join us'}</p>
            </div>
          </Link>
        </div>
      </div>
    </header>
  )
}
