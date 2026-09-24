'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import PageHeader from '@/components/layout/PageHeader'
import Button from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

export default function SettingsPage() {
  const router = useRouter()
  const { profile, refreshProfile } = useAuth()
  const supabase = createClient()

  const [name, setName] = useState(profile?.name || '')
  const [city, setCity] = useState(profile?.city || '')
  const [bio, setBio] = useState(profile?.bio || '')
  const [loading, setLoading] = useState(false)

  const handleSave = async () => {
    if (!profile) return
    setLoading(true)
    const { error } = await supabase.from('profiles').update({
      name: name.trim(),
      city: city.trim(),
      bio: bio.trim(),
    }).eq('id', profile.id)

    if (error) {
      toast.error('Failed to update profile')
    } else {
      await refreshProfile()
      toast.success('Profile updated!')
      router.back()
    }
    setLoading(false)
  }

  return (
    <div className="min-h-dvh bg-[#F5F4F0] pb-10">
      <PageHeader title="Edit Profile" />
      <div className="px-5 space-y-5">
        <Input label="Name" value={name} onChange={e => setName(e.target.value)} />
        <Input label="City" value={city} onChange={e => setCity(e.target.value)} />
        <Textarea label="Bio" value={bio} onChange={e => setBio(e.target.value)} rows={3} placeholder="Tell volunteers about yourself" />
        <Button variant="primary" size="lg" fullWidth loading={loading} onClick={handleSave}>
          Save Changes
        </Button>
      </div>
    </div>
  )
}
