'use client'

import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import GoogleSignInButton from '@/components/auth/GoogleSignInButton'
import { useAuth } from '@/lib/auth-context'
import { Sparkles } from 'lucide-react'

export default function WelcomePage() {
  const router = useRouter()
  const { loginAsDemo } = useAuth()

  const handleInstantDemo = () => {
    loginAsDemo()
    router.push('/home')
  }

  return (
    <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center px-4 py-8 sm:py-12 safe-top safe-bottom">
      <div className="w-full max-w-[380px] flex flex-col items-center space-y-6">
        {/* Logo & Headline */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl sm:text-5xl font-black text-[#1A1A1A] tracking-tight leading-none">
            NGO<span className="text-[#6B8F71]">Connect</span>
          </h1>
          <p className="text-[#9A9894] text-sm font-semibold tracking-wide">
            Clean streets. Real people. Real impact.
          </p>
        </div>

        {/* Hero Visual Card with Matte Finish */}
        <div className="w-full bg-white rounded-[24px] p-6 shadow-card border border-[#E8E6E1] text-center space-y-4">
          <div className="w-16 h-16 bg-[#6B8F71]/10 rounded-2xl flex items-center justify-center text-3xl mx-auto">
            🏖️
          </div>
          <div>
            <h3 className="text-lg font-black text-[#1A1A1A]">Pull out your phone</h3>
            <p className="text-xs text-[#9A9894] mt-1.5 leading-relaxed">
              Spot trash in your neighbourhood? Snap a photo, set squad size & date, gather volunteers, discuss in group chat, and celebrate a clean community!
            </p>
          </div>

          {/* Feature Pills */}
          <div className="flex items-center justify-center gap-2 pt-1 text-[11px] font-bold text-[#1A1A1A]">
            <span className="bg-[#E8E6E1] px-2.5 py-1 rounded-full">📸 Snap</span>
            <span className="bg-[#E8E6E1] px-2.5 py-1 rounded-full">👥 Assemble</span>
            <span className="bg-[#6B8F71] text-white px-2.5 py-1 rounded-full">🏆 Level Up</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full space-y-3">
          <GoogleSignInButton />

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => router.push('/onboarding/email')}
          >
            Continue with Email
          </Button>

          <Button
            variant="sage"
            size="md"
            fullWidth
            onClick={handleInstantDemo}
            className="flex items-center justify-center gap-2"
          >
            <Sparkles size={16} />
            <span>Quick Demo as Asif</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            fullWidth
            onClick={() => router.push('/onboarding/email')}
          >
            Already have an account? Sign in
          </Button>
        </div>
      </div>
    </div>
  )
}
