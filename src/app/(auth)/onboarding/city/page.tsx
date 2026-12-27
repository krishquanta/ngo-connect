'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MapPin } from 'lucide-react'
import Button from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useNGOStore } from '@/lib/store'
import toast from 'react-hot-toast'

const CITIES = ['Chennai', 'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Surat']

export default function CityPage() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState('')
  const [loading, setLoading] = useState(false)

  const filtered = CITIES.filter(c => c.toLowerCase().includes(search.toLowerCase()))

  const handleNext = async () => {
    if (!selected) return toast.error('Please select a city')
    setLoading(true)
    if (isSupabaseConfigured) {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (user) await supabase.from('profiles').update({ city: selected }).eq('id', user.id)
      } catch {}
    }
    useNGOStore.getState().updateProfile({ city: selected })
    router.push('/onboarding/interests')
    setLoading(false)
  }

  return (
    <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center px-4 py-8 sm:py-12 safe-top safe-bottom">
      <div className="w-full max-w-[460px] bg-white rounded-[28px] p-6 sm:p-8 shadow-card border border-[#E8E6E1] space-y-6">
        {/* Progress */}
        <div className="h-1.5 bg-[#E8E6E1] rounded-full overflow-hidden">
          <div className="h-full w-[80%] bg-[#1A1A1A] rounded-full transition-all" />
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] tracking-tight">Your city 📍</h1>
            <p className="text-[#9A9894] text-sm">We&apos;ll show campaigns near you.</p>
          </div>
          <Input
            placeholder="Search city..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            autoFocus
          />
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {filtered.map(city => (
              <button
                key={city}
                onClick={() => { setSelected(city); setSearch(city) }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-[14px] text-left transition-all ${
                  selected === city
                    ? 'bg-[#1A1A1A] text-[#F5F4F0]'
                    : 'bg-[#F5F4F0] text-[#1A1A1A] hover:bg-[#E8E6E1]'
                }`}
              >
                <MapPin size={16} />
                <span className="font-medium text-sm">{city}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onClick={handleNext}
            disabled={!selected}
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  )
}
