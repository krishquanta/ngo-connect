'use client'

import { useState } from 'react'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

interface GoogleSignInButtonProps {
  next?: string
  label?: string
  className?: string
}

export default function GoogleSignInButton({
  next = '/home',
  label = 'Continue with Google',
  className = '',
}: GoogleSignInButtonProps) {
  const [loading, setLoading] = useState(false)

  const handleGoogleSignIn = async () => {
    if (!isSupabaseConfigured) {
      toast.error('Supabase is not configured. Use demo mode instead.')
      return
    }

    setLoading(true)
    try {
      const supabase = createClient()
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      })

      if (error) {
        toast.error(error.message || 'Could not start Google sign-in.')
        setLoading(false)
      }
    } catch {
      toast.error('Network error starting Google sign-in.')
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={loading}
      className={`w-full inline-flex items-center justify-center gap-3 bg-white border border-[#E8E6E1] text-[#1A1A1A] font-semibold text-sm px-6 py-3.5 rounded-[14px] shadow-sm hover:bg-[#F5F4F0] active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none select-none ${className}`}
    >
      {loading ? (
        <span className="h-4 w-4 rounded-full border-2 border-[#1A1A1A] border-t-transparent animate-spin" />
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
          />
        </svg>
      )}
      <span>{loading ? 'Redirecting to Google...' : label}</span>
    </button>
  )
}
