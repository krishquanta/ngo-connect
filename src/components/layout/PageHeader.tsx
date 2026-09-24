'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

interface PageHeaderProps {
  title: string
  right?: React.ReactNode
  onBack?: () => void
}

export default function PageHeader({ title, right, onBack }: PageHeaderProps) {
  const router = useRouter()
  return (
    <header className="flex items-center justify-between px-5 py-4 safe-top">
      <button
        onClick={onBack || (() => router.back())}
        className="w-10 h-10 rounded-full bg-[#E8E6E1] flex items-center justify-center active:scale-95 transition-transform"
      >
        <ArrowLeft size={20} strokeWidth={2} />
      </button>
      <h1 className="font-bold text-lg text-[#1A1A1A]">{title}</h1>
      <div className="w-10">{right}</div>
    </header>
  )
}
