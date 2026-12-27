'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Camera } from 'lucide-react'
import Button from '@/components/ui/Button'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useNGOStore } from '@/lib/store'
import toast from 'react-hot-toast'

export default function AvatarPage() {
  const router = useRouter()
  const [preview, setPreview] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const handleNext = async (skip = false) => {
    setLoading(true)
    if (!skip && preview) {
      useNGOStore.getState().updateProfile({ avatar_url: preview })
    }
    if (!skip && file && isSupabaseConfigured) {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const ext = file.name.split('.').pop()
          const path = `avatars/${user.id}.${ext}`
          const { error: upErr } = await supabase.storage.from('media').upload(path, file, { upsert: true })
          if (!upErr) {
            const { data: { publicUrl } } = supabase.storage.from('media').getPublicUrl(path)
            await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', user.id)
            useNGOStore.getState().updateProfile({ avatar_url: publicUrl })
          }
        }
      } catch {}
    }
    router.push('/onboarding/city')
    setLoading(false)
  }

  return (
    <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center px-4 py-8 sm:py-12 safe-top safe-bottom">
      <div className="w-full max-w-[460px] bg-white rounded-[28px] p-6 sm:p-8 shadow-card border border-[#E8E6E1] space-y-6">
        {/* Progress */}
        <div className="h-1.5 bg-[#E8E6E1] rounded-full overflow-hidden">
          <div className="h-full w-[60%] bg-[#1A1A1A] rounded-full transition-all" />
        </div>

        <div className="space-y-6 flex flex-col items-center">
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] tracking-tight">Add a photo 📸</h1>
            <p className="text-[#9A9894] text-sm">Let your fellow volunteers recognise you.</p>
          </div>

          <button
            onClick={() => fileRef.current?.click()}
            className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#F5F4F0] border border-[#E8E6E1] flex items-center justify-center overflow-hidden relative hover:bg-[#E8E6E1] active:scale-95 transition-all shadow-sm"
          >
            {preview ? (
              <Image src={preview} alt="Avatar" fill sizes="128px" className="object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-[#9A9894]">
                <Camera size={28} />
                <span className="text-[11px] font-semibold">Tap to add</span>
              </div>
            )}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </div>

        <div className="space-y-2.5 pt-2">
          <Button variant="primary" size="lg" fullWidth loading={loading} onClick={() => handleNext(false)}>
            {preview ? 'Continue' : 'Continue without photo'}
          </Button>
          {preview && (
            <Button variant="ghost" size="sm" fullWidth onClick={() => handleNext(true)} className="text-xs text-[#9A9894]">
              Skip for now
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
