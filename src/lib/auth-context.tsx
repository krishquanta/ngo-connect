'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'
import type { User, Session } from '@supabase/supabase-js'
import { useNGOStore } from './store'
import { DEMO_USER } from './mock-data'

const DEMO_AUTH_USER = {
  id: DEMO_USER.id,
  email: DEMO_USER.email || 'asif@ngoconnect.org',
  app_metadata: {},
  user_metadata: {},
  aud: 'authenticated',
  created_at: DEMO_USER.created_at,
} as User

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
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const updateStoreProfile = useNGOStore((s) => s.updateProfile)

  const syncProfile = useCallback(async (userId: string, userEmail?: string) => {
    if (!isSupabaseConfigured) return null
    try {
      const supabase = createClient()
      const { data: dbProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (dbProfile) {
        const mergedProfile: Profile = {
          ...(dbProfile as Profile),
          email: (dbProfile as Profile).email ?? userEmail ?? null,
        }
        setProfile(mergedProfile)
        updateStoreProfile(mergedProfile)
        return mergedProfile
      } else {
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
  }, [updateStoreProfile])

  useEffect(() => {
    const restoreDemoIfActive = () => {
      const isDemo = typeof window !== 'undefined' && localStorage.getItem('ngo_demo_active') === 'true'
      if (isDemo) {
        setUser(DEMO_AUTH_USER)
        setProfile(DEMO_USER)
        updateStoreProfile(DEMO_USER)
      } else {
        setUser(null)
        setProfile(null)
      }
    }

    if (!isSupabaseConfigured) {
      queueMicrotask(() => {
        restoreDemoIfActive()
      })
      return
    }

    const supabase = createClient()

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session)
      if (session?.user) {
        setUser(session.user)
        await syncProfile(session.user.id, session.user.email)
      } else {
        restoreDemoIfActive()
      }
      setLoading(false)
    }).catch(() => {
      restoreDemoIfActive()
      setLoading(false)
    })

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
  }, [syncProfile, updateStoreProfile])

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) {
      try {
        const supabase = createClient()
        await supabase.auth.signOut()
      } catch {}
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ngo_demo_active')
      sessionStorage.removeItem('otp_email')
    }
    setUser(null)
    setSession(null)
    setProfile(null)
  }, [])

  const loginAsDemo = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ngo_demo_active', 'true')
    }
    setUser(DEMO_AUTH_USER)
    setProfile(DEMO_USER)
    updateStoreProfile(DEMO_USER)
  }, [updateStoreProfile])

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      await syncProfile(user.id, user.email)
    }
  }, [syncProfile, user])

  const value = useMemo(
    () => ({
      user,
      session,
      profile,
      loading,
      signOut,
      refreshProfile,
      loginAsDemo,
    }),
    [user, session, profile, loading, signOut, refreshProfile, loginAsDemo]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
