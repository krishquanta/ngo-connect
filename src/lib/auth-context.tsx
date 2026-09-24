'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'
import type { User, Session } from '@supabase/supabase-js'
import { useNGOStore } from './store'
import { DEMO_USER } from './mock-data'

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: Profile | null
  loading: boolean
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  loginAsDemo: () => void
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  profile: null,
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
  loginAsDemo: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const updateStoreProfile = useNGOStore((s) => s.updateProfile)

  const syncProfile = async (userId: string, userEmail?: string) => {
    try {
      const supabase = createClient()
      const { data: dbProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (dbProfile) {
        setProfile(dbProfile as Profile)
        updateStoreProfile(dbProfile as Profile)
        return dbProfile as Profile
      } else {
        // Fallback placeholder profile while user finishes onboarding wizard
        const fallback: Profile = {
          id: userId,
          email: userEmail || null,
          name: userEmail?.split('@')[0] || 'Volunteer',
          username: `volunteer_${userId.slice(0, 6)}`,
          avatar_url: null,
          city: 'Chennai',
          bio: null,
          xp: 0,
          rank: 'seedling',
          interests: [],
          campaigns_joined: 0,
          campaigns_hosted: 0,
          created_at: new Date().toISOString(),
        }
        setProfile(fallback)
        updateStoreProfile(fallback)
        return fallback
      }
    } catch (err) {
      console.warn('Error fetching profile from Supabase:', err)
      return null
    }
  }

  useEffect(() => {
    const supabase = createClient()

    // 1. Check real Supabase session first
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session)
      if (session?.user) {
        setUser(session.user)
        await syncProfile(session.user.id, session.user.email)
      } else {
        // Only if user explicitly enabled demo mode
        const isDemo = typeof window !== 'undefined' && localStorage.getItem('ngo_demo_active') === 'true'
        if (isDemo) {
          setUser({
            id: DEMO_USER.id,
            email: DEMO_USER.email || 'asif@ngoconnect.org',
            app_metadata: {},
            user_metadata: {},
            aud: 'authenticated',
            created_at: new Date().toISOString(),
          } as User)
          setProfile(DEMO_USER)
          updateStoreProfile(DEMO_USER)
        } else {
          setUser(null)
          setProfile(null)
        }
      }
      setLoading(false)
    }).catch(() => {
      setUser(null)
      setProfile(null)
      setLoading(false)
    })

    // 2. Listen to real-time auth changes (Sign In, Sign Out, Token Refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      setSession(newSession)
      if (newSession?.user) {
        setUser(newSession.user)
        await syncProfile(newSession.user.id, newSession.user.email)
      } else if (event === 'SIGNED_OUT') {
        setUser(null)
        setProfile(null)
        if (typeof window !== 'undefined') {
          localStorage.removeItem('ngo_demo_active')
          sessionStorage.removeItem('otp_email')
        }
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
    } catch {}
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ngo_demo_active')
      sessionStorage.removeItem('otp_email')
    }
    setUser(null)
    setSession(null)
    setProfile(null)
  }

  const loginAsDemo = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ngo_demo_active', 'true')
    }
    setUser({
      id: DEMO_USER.id,
      email: DEMO_USER.email || 'asif@ngoconnect.org',
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: new Date().toISOString(),
    } as User)
    setProfile(DEMO_USER)
    updateStoreProfile(DEMO_USER)
  }

  const refreshProfile = async () => {
    if (user?.id) {
      await syncProfile(user.id, user.email)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        signOut,
        refreshProfile,
        loginAsDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
