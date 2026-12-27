'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { generateUsername } from '@/lib/utils'
import { useNGOStore } from '@/lib/store'
import toast from 'react-hot-toast'

export default function NamePage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)

  const handleNext = async () => {
    if (!name.trim()) return toast.error('Please enter your name')
    setLoading(true)
    const username = generateUsername(name.trim())

    const savedEmail = typeof window !== 'undefined' ? sessionStorage.getItem('otp_email') : null

    if (isSupabaseConfigured) {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const uniqueUsername = `${username}_${user.id.slice(0, 4)}`
          const { error } = await supabase.from('profiles').upsert({
            id: user.id,
            name: name.trim(),
            username: uniqueUsername,
            xp: 0,
            rank: 'seedling',
            interests: [],
            campaigns_joined: 0,
            campaigns_hosted: 0,
          })
          if (error) {
            await supabase.from('profiles').update({
              name: name.trim(),
            }).eq('id', user.id)
          }
          const contactEmail = user.email || savedEmail
          if (contactEmail) {
            await supabase.from('user_private').upsert({
              id: user.id,
              email: contactEmail,
            })
          }
        }
      } catch (err) {
        console.warn('Error saving profile name:', err)
      }
    }

    // Update store
    useNGOStore.getState().updateProfile({
      name: name.trim(),
      username,
      ...(savedEmail ? { email: savedEmail } : {}),
    })

    router.push('/onboarding/avatar')
    setLoading(false)
  }

  return (
    <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center px-4 py-8 sm:py-12 safe-top safe-bottom">
      <div className="w-full max-w-[460px] bg-white rounded-[28px] p-6 sm:p-8 shadow-card border border-[#E8E6E1] space-y-6">
        {/* Progress */}
        <div className="h-1.5 bg-[#E8E6E1] rounded-full overflow-hidden">
          <div className="h-full w-[40%] bg-[#1A1A1A] rounded-full transition-all" />
        </div>

        <div className="space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] tracking-tight">What&apos;s your name? 👋</h1>
            <p className="text-[#9A9894] text-sm">This is how other volunteers will know you.</p>
          </div>
          <Input
            placeholder="e.g. Asif"
            value={name}
            onChange={e => setName(e.target.value)}
            autoFocus
            maxLength={30}
          />
        </div>

        <div className="pt-2">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onClick={handleNext}
            disabled={!name.trim()}
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  )
}
