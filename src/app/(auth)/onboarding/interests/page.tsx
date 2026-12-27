'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { INTEREST_TAGS } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { useNGOStore } from '@/lib/store'
import toast from 'react-hot-toast'

export default function InterestsPage() {
  const router = useRouter()
  const [selected, setSelected] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const toggle = (id: string) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleNext = async () => {
    if (selected.length === 0) return toast.error('Pick at least one interest')
    setLoading(true)
    if (isSupabaseConfigured) {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (user) await supabase.from('profiles').update({ interests: selected }).eq('id', user.id)
      } catch {}
    }
    useNGOStore.getState().updateProfile({ interests: selected })
    router.push('/onboarding/rank')
    setLoading(false)
  }

  return (
    <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center px-4 py-8 sm:py-12 safe-top safe-bottom">
      <div className="w-full max-w-[460px] bg-white rounded-[28px] p-6 sm:p-8 shadow-card border border-[#E8E6E1] space-y-6">
        {/* Progress */}
        <div className="h-1.5 bg-[#E8E6E1] rounded-full overflow-hidden">
          <div className="h-full w-[90%] bg-[#1A1A1A] rounded-full transition-all" />
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] tracking-tight">What drives you? ❤️</h1>
            <p className="text-[#9A9894] text-sm">Pick your causes. We&apos;ll personalise your feed.</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {INTEREST_TAGS.map(tag => {
              const active = selected.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  onClick={() => toggle(tag.id)}
                  className={cn(
                    'flex items-center gap-2.5 px-3.5 py-3 rounded-[16px] text-left transition-all active:scale-[0.97]',
                    active ? 'bg-[#1A1A1A] text-[#F5F4F0]' : 'bg-[#F5F4F0] text-[#1A1A1A] hover:bg-[#E8E6E1]'
                  )}
                >
                  <span className="text-xl">{tag.emoji}</span>
                  <span className="text-xs font-semibold leading-tight">{tag.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="pt-2">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onClick={handleNext}
            disabled={selected.length === 0}
          >
            Continue ({selected.length} selected)
          </Button>
        </div>
      </div>
    </div>
  )
}
