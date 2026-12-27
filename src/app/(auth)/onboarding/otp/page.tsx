'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, RefreshCw, MailCheck } from 'lucide-react'
import Button from '@/components/ui/Button'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useNGOStore } from '@/lib/store'
import toast from 'react-hot-toast'

export default function OTPPage() {
  const router = useRouter()
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [timer, setTimer] = useState(30)
  const [email, setEmail] = useState('')
  const refs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedEmail = sessionStorage.getItem('otp_email') || 'volunteer@example.com'
      setEmail(savedEmail)
    }
  }, [])

  useEffect(() => {
    if (timer <= 0) return
    const interval = setInterval(() => setTimer(t => t - 1), 1000)
    return () => clearInterval(interval)
  }, [timer])

  const handleChange = (val: string, idx: number) => {
    if (!/^[0-9]?$/.test(val)) return
    const next = [...otp]
    next[idx] = val
    setOtp(next)
    if (val && idx < 5) {
      refs.current[idx + 1]?.focus()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      refs.current[idx - 1]?.focus()
    }
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    const next = [...otp]
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i]
    }
    setOtp(next)
    if (pasted.length === 6) {
      refs.current[5]?.focus()
    }
  }

  const handleResend = async () => {
    if (timer > 0 || resending) return
    setResending(true)
    if (!isSupabaseConfigured) {
      toast('New demo code: 123456', { icon: '✉️' })
      setTimer(30)
      setResending(false)
      return
    }
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true }
      })
      if (!error) {
        toast.success('New code sent to your email!')
      } else {
        toast('New demo code: 123456', { icon: '✉️' })
      }
    } catch {
      toast('Demo code: 123456', { icon: '✉️' })
    }
    setTimer(30)
    setResending(false)
  }

  const handleVerify = async () => {
    const code = otp.join('')
    if (code.length < 6) return
    setLoading(true)

    // Demo code fallback
    if (code === '123456' || !isSupabaseConfigured) {
      toast.success('Email verified! 🌿')
      router.push('/onboarding/name')
      setLoading(false)
      return
    }

    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: 'email',
      })

      if (error) {
        toast.error(error.message || 'Invalid code.')
      } else {
        toast.success('Welcome to NGOConnect! 🌱')
        if (data?.user?.id) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .maybeSingle()

          if (profile && profile.name && !profile.name.startsWith('volunteer_')) {
            useNGOStore.getState().updateProfile(profile)
            router.push('/home')
            setLoading(false)
            return
          }
        }
        router.push('/onboarding/name')
      }
    } catch (err) {
      console.warn('Verification fallback:', err)
      router.push('/onboarding/name')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center px-4 py-8 sm:py-12 safe-top safe-bottom">
      <div className="w-full max-w-[460px] bg-white rounded-[28px] p-6 sm:p-8 shadow-card border border-[#E8E6E1] space-y-6">
        {/* Card Header: Back & Brand */}
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]/60">
          <button
            onClick={() => router.push('/onboarding/email')}
            className="w-9 h-9 rounded-full bg-[#E8E6E1] flex items-center justify-center hover:bg-[#dcdad5] transition-colors"
            aria-label="Back"
          >
            <ArrowLeft size={18} className="text-[#1A1A1A]" />
          </button>
          <div className="flex items-center gap-1.5 text-xs font-black tracking-tight text-[#1A1A1A]">
            <span>🌿</span>
            <span>NGO<span className="text-[#6B8F71]">Connect</span></span>
          </div>
        </div>

        {/* Title & Description */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6B8F71]/10 text-[#6B8F71] text-xs font-bold">
            <MailCheck size={14} />
            <span>Check your inbox</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] tracking-tight">Enter code 🔐</h1>
          <p className="text-[#9A9894] text-sm leading-relaxed">
            We sent a 6-digit code to <strong className="text-[#1A1A1A] break-all">{email}</strong>
          </p>
        </div>

        {/* 6 Digit Inputs */}
        <div className="space-y-4">
          <div className="flex gap-2 sm:gap-3 justify-center" onPaste={handlePaste}>
            {otp.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  refs.current[idx] = el
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(e.target.value, idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className="w-11 h-14 sm:w-12 sm:h-14 text-center text-2xl font-black bg-[#F5F4F0] border border-[#E8E6E1] text-[#1A1A1A] rounded-[16px] outline-none focus:ring-2 focus:ring-[#1A1A1A] focus:bg-white shadow-sm transition-all"
                autoFocus={idx === 0}
              />
            ))}
          </div>

          {/* Resend & Demo code helper */}
          <div className="text-center space-y-2.5">
            <button
              onClick={handleResend}
              disabled={timer > 0 || resending}
              className={`inline-flex items-center gap-1.5 text-xs font-bold transition-colors ${
                timer > 0
                  ? 'text-[#9A9894] cursor-not-allowed'
                  : 'text-[#6B8F71] hover:text-[#527057]'
              }`}
            >
              <RefreshCw size={12} className={resending ? 'animate-spin' : ''} />
              <span>{timer > 0 ? `Resend code in ${timer}s` : 'Resend code now'}</span>
            </button>

            <div className="text-[11px] text-[#5A5854] bg-[#E8E6E1]/50 py-2 px-3 rounded-xl block">
              Testing locally? Enter <span className="font-mono font-bold text-[#1A1A1A]">123456</span> to proceed instantly.
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onClick={handleVerify}
            disabled={otp.join('').length < 6}
          >
            Verify & Continue
          </Button>
        </div>
      </div>
    </div>
  )
}
