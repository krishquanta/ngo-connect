'use client'

import Link from 'next/link'
import { Plus } from 'lucide-react'

export default function FAB() {
  return (
    <Link
      href="/create"
      className="md:hidden fixed bottom-20 right-5 z-40 w-14 h-14 bg-[#1A1A1A] text-[#F5F4F0] rounded-full shadow-button flex items-center justify-center active:scale-95 transition-transform"
      aria-label="Create Campaign"
    >
      <Plus size={26} strokeWidth={2.5} />
    </Link>
  )
}
