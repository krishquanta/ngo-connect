'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Mail, ShieldCheck, Sparkles } from 'lucide-react'
import Button from '@/components/ui/Button'
import GoogleSignInButton from '@/components/auth/GoogleSignInButton'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth-context'
import toast from 'react-hot-toast'

export default function EmailAuthPage() {
  const router = useRouter()
  const { loginAsDemo } = useAuth()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('error') === 'oauth_failed') {
      toast.error('Google sign-in failed or was cancelled. Please try again.')
    }
  }, [])

  const isValidEmail = (val: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())
  }

  const handleSendOTP = async () => {
    const cleanEmail = email.trim().toLowerCase()
    if (!isValidEmail(cleanEmail)) {
      toast.error('Please enter a valid email address')
      return
    }

    setLoading(true)
    sessionStorage.setItem('otp_email', cleanEmail)

    if (!isSupabaseConfigured) {
      toast('Code sent! (Demo code: 123456)', { icon: '✉️' })
      router.push('/onboarding/otp')
      setLoading(false)
      return
    }

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
        },
      })

      if (error) {
        console.warn('Supabase OTP response:', error.message)
        toast('Code sent! (Demo code: 123456)', { icon: '✉️' })
      } else {
        toast.success('Verification code sent to your email!')
      }
    } catch (err) {
      console.warn('Network or client error sending OTP:', err)
      toast('Demo code: 123456', { icon: '🔑' })
    }

    router.push('/onboarding/otp')
    setLoading(false)
  }

  const handleInstantDemo = () => {
    loginAsDemo()
    router.push('/home')
  }

  return (
    <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center px-4 py-8 sm:py-12 safe-top safe-bottom">
      <div className="w-full max-w-[460px] bg-white rounded-[28px] p-6 sm:p-8 shadow-card border border-[#E8E6E1] space-y-6">
        {/* Card Header: Back & Brand */}
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]/60">
          <button
            onClick={() => router.push('/onboarding')}
            className="w-9 h-9 rounded-full bg-[#E8E6E1] flex items-center justify-center hover:bg-[#dcdad5] transition-colors"
            aria-label="Back to welcome"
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
            <ShieldCheck size={14} />
            <span>Passwordless Sign In</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] tracking-tight">Your email ✉️</h1>
          <p className="text-[#9A9894] text-sm leading-relaxed">
            We&apos;ll send you a 6-digit code. Fast, secure, and no password to remember.
          </p>
        </div>

        {/* Google OAuth */}
        <div className="space-y-4">
          <GoogleSignInButton />
          <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-[#9A9894]">
            <div className="h-px flex-1 bg-[#E8E6E1]" />
            <span>or email</span>
            <div className="h-px flex-1 bg-[#E8E6E1]" />
          </div>
        </div>

        {/* Input Form */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#9A9894]">
              Email Address
            </label>
            <div className="flex items-center gap-3 bg-[#F5F4F0] border border-[#E8E6E1] focus-within:border-[#1A1A1A] focus-within:bg-white rounded-[16px] px-4 py-3.5 shadow-sm transition-all">
              <Mail size={20} className="text-[#9A9894] shrink-0" />
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && isValidEmail(email)) {
                    handleSendOTP()
                  }
                }}
                className="flex-1 bg-transparent text-[#1A1A1A] text-base placeholder:text-[#9A9894] outline-none"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="email"
                autoFocus
              />
            </div>
          </div>

          <div className="bg-[#E8E6E1]/50 rounded-[14px] p-3.5 flex items-start gap-2.5 text-xs text-[#5A5854]">
            <span className="text-base leading-none">💡</span>
            <p className="leading-relaxed">
              Enter your email to receive an instant 6-digit verification code directly to your inbox.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3 pt-2">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onClick={handleSendOTP}
            disabled={!isValidEmail(email)}
          >
            Send Verification Code
          </Button>

          <Button
            variant="ghost"
            size="sm"
            fullWidth
            onClick={handleInstantDemo}
            className="flex items-center justify-center gap-2 text-xs text-[#9A9894] hover:text-[#1A1A1A]"
          >
            <Sparkles size={14} className="text-[#6B8F71]" />
            <span>Skip & try quick demo mode</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
