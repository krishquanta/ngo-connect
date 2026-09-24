'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Map, Bell, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/home', icon: Home, label: 'Home' },
  { href: '/explore', icon: Map, label: 'Explore' },
  { href: '/notifications', icon: Bell, label: 'Alerts' },
  { href: '/profile', icon: User, label: 'Profile' },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 w-full glass border-t border-[#E8E6E1] safe-bottom z-40">
      <div className="flex items-center justify-around px-2 pt-2 pb-1 max-w-lg mx-auto">
        {navItems.map(({ href, icon: Icon, label }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center gap-0.5 px-4 py-2 rounded-2xl transition-all duration-200',
                active ? 'text-[#1A1A1A]' : 'text-[#9A9894]'
              )}
            >
              <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
              <span className={cn('text-[10px] font-semibold tracking-wide', active ? 'text-[#1A1A1A]' : 'text-[#9A9894]')}>
                {label}
              </span>
              {active && <div className="w-1 h-1 rounded-full bg-[#1A1A1A]" />}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
