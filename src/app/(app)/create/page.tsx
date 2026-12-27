'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Camera, Upload, MapPin, Calendar, Users, Check } from 'lucide-react'
import PageHeader from '@/components/layout/PageHeader'
import Button from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useAuth } from '@/lib/auth-context'
import { showXPToast } from '@/components/gamification/XPToast'
import { XP_EVENTS } from '@/lib/constants'
import { useNGOStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

type Step = 1 | 2 | 3 | 4 | 5

export default function CreatePage() {
  const router = useRouter()
  const { user, profile, refreshProfile } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<Step>(1)
  const [loading, setLoading] = useState(false)

  // Form state
  const [photos, setPhotos] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [locationName, setLocationName] = useState('')
  const [lat, setLat] = useState(13.0827)
  const [lng, setLng] = useState(80.2707)
  const [locationLoading, setLocationLoading] = useState(false)
  const [scheduleType, setScheduleType] = useState<'now' | 'schedule'>('now')
  const [scheduledAt, setScheduledAt] = useState('')
  const [membersNeeded, setMembersNeeded] = useState(10)

  const addPhotos = (files: FileList | null) => {
    if (!files) return
    const newFiles = Array.from(files).slice(0, 3 - photos.length)
    setPhotos(prev => [...prev, ...newFiles])
    setPreviews(prev => [...prev, ...newFiles.map(f => URL.createObjectURL(f))])
  }

  const detectLocation = () => {
    setLocationLoading(true)
    navigator.geolocation?.getCurrentPosition(
      async (pos) => {
        setLat(pos.coords.latitude)
        setLng(pos.coords.longitude)
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&format=json`)
          const data = await res.json()
          const addr = data.address
          const name = addr.road || addr.suburb || addr.city || 'Current Location'
          setLocationName(name + (addr.city ? `, ${addr.city}` : ''))
        } catch {
          setLocationName('Current Location')
        }
        setLocationLoading(false)
      },
      () => { toast.error('Could not get location'); setLocationLoading(false) }
    )
  }

  const handlePublish = async () => {
    if (!user?.id) {
      toast.error('Please sign in to organize a clean-up drive!')
      router.push('/onboarding/email')
      return
    }

    setLoading(true)
    const now = new Date().toISOString()
    const campaignId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : '10000000-0000-0000-0000-' + Date.now().toString(16).padStart(12, '0')
    const finalPhotoUrls = previews.length > 0 ? previews : [
      'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800&auto=format&fit=crop&q=80'
    ]

    if (isSupabaseConfigured) {
      try {
        const supabase = createClient()
        // 1. Upload photos in parallel to Supabase Storage bucket 'media'
        const uploadResults = await Promise.all(
          photos.map(async (photo, index) => {
            try {
              const ext = photo.name.split('.').pop() || 'jpg'
              const path = `campaigns/${user.id}/${campaignId}-${index}-${Date.now()}.${ext}`
              const { error: upErr } = await supabase.storage.from('media').upload(path, photo)
              if (!upErr) {
                const { data: { publicUrl } } = supabase.storage.from('media').getPublicUrl(path)
                return publicUrl
              }
            } catch (storageErr) {
              console.warn('Storage upload notice:', storageErr)
            }
            return null
          })
        )
        const photoUrls = uploadResults.filter((u): u is string => Boolean(u))
        const activePhotos = photoUrls.length > 0 ? photoUrls : finalPhotoUrls

        // 2. Insert into Supabase campaigns table
        const { error: insertErr } = await supabase.from('campaigns').insert({
          id: campaignId,
          creator_id: user.id,
          title: title.trim(),
          description: description.trim() || null,
          photo_urls: activePhotos,
          location_name: locationName,
          lat,
          lng,
          scheduled_at: scheduleType === 'now' ? now : scheduledAt,
          members_needed: membersNeeded,
          status: scheduleType === 'now' ? 'live' : 'scheduled',
        })

        if (insertErr) {
          console.error('Campaign insert error:', insertErr)
        } else {
          // 3. Creator automatically joins + Award XP in parallel
          await Promise.all([
            supabase.from('campaign_members').insert({
              campaign_id: campaignId,
              user_id: user.id,
              consent_accepted: true,
            }),
            Promise.resolve(
              supabase.rpc('increment_xp', { user_id: user.id, amount: XP_EVENTS.CREATE_CAMPAIGN })
            ).catch(() => {}),
          ])
          refreshProfile().catch(() => {})
        }
      } catch (err) {
        console.warn('Network sync notice:', err)
      }
    }

    // 5. Update reactive client store
    const { addCampaign } = useNGOStore.getState()
    const currentProfile = profile || useNGOStore.getState().currentUser
    addCampaign({
      id: campaignId,
      creator_id: user.id,
      title: title.trim(),
      description: description.trim() || null,
      photo_urls: finalPhotoUrls,
      location_name: locationName,
      lat,
      lng,
      scheduled_at: scheduleType === 'now' ? now : scheduledAt,
      members_needed: membersNeeded,
      status: scheduleType === 'now' ? 'live' : 'scheduled',
      created_at: now,
      completed_at: null,
      creator: currentProfile,
      member_count: 1,
      is_member: true,
    })

    showXPToast(XP_EVENTS.CREATE_CAMPAIGN, 'Campaign is live! 🌿 +50 XP')
    toast.success('Clean-up drive posted! 🚀')
    router.push(`/campaign/${campaignId}`)
    setLoading(false)
  }

  const progress = (step / 5) * 100

  const canNext = () => {
    if (step === 1) return previews.length > 0
    if (step === 2) return title.trim().length > 0
    if (step === 3) return locationName.length > 0
    if (step === 4) return scheduleType === 'now' || scheduledAt.length > 0
    return true
  }

  return (
    <div className="min-h-dvh bg-[#F5F4F0] flex flex-col items-center">
      <div className="w-full max-w-2xl flex flex-col flex-1">
        <PageHeader
          title={`Step ${step} of 5 — Create Clean-up`}
          onBack={step === 1 ? undefined : () => setStep(s => (s - 1) as Step)}
        />

        {/* Progress */}
        <div className="px-5">
          <div className="h-1.5 bg-[#E8E6E1] rounded-full overflow-hidden">
            <div className="h-full bg-[#1A1A1A] rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>

      <div className="flex-1 flex flex-col px-5 py-6">
        {/* Step 1: Photo */}
        {step === 1 && (
          <div className="flex-1 flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-black text-[#1A1A1A]">Capture the place 📸</h2>
              <p className="text-[#9A9894] text-sm mt-1">Take a photo of the area you want to clean.</p>
            </div>

            {previews.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {previews.map((p, i) => (
                  <div key={i} className="relative aspect-square rounded-[14px] overflow-hidden">
                    <Image src={p} alt="" fill sizes="(max-width: 672px) 33vw, 200px" className="object-cover" />
                    <button
                      onClick={() => {
                        setPhotos(prev => prev.filter((_, j) => j !== i))
                        setPreviews(prev => prev.filter((_, j) => j !== i))
                      }}
                      className="absolute top-1 right-1 w-6 h-6 bg-black/60 text-white rounded-full flex items-center justify-center text-xs"
                    >✕</button>
                  </div>
                ))}
              </div>
            )}

            {previews.length < 3 && (
              <div className="flex gap-3">
                <button
                  onClick={() => cameraRef.current?.click()}
                  className="flex-1 h-36 rounded-[20px] border-2 border-dashed border-[#E8E6E1] flex flex-col items-center justify-center gap-2 text-[#9A9894] active:bg-[#E8E6E1] transition-colors"
                >
                  <Camera size={28} />
                  <span className="text-sm font-medium">Camera</span>
                </button>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="flex-1 h-36 rounded-[20px] border-2 border-dashed border-[#E8E6E1] flex flex-col items-center justify-center gap-2 text-[#9A9894] active:bg-[#E8E6E1] transition-colors"
                >
                  <Upload size={28} />
                  <span className="text-sm font-medium">Gallery</span>
                </button>
              </div>
            )}
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={e => addPhotos(e.target.files)} />
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={e => addPhotos(e.target.files)} />
          </div>
        )}

        {/* Step 2: Title + Description */}
        {step === 2 && (
          <div className="flex-1 flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-black text-[#1A1A1A]">Tell the story 📝</h2>
              <p className="text-[#9A9894] text-sm mt-1">Give your campaign a catchy name.</p>
            </div>
            <Input
              label="Campaign Title"
              placeholder="e.g. Let's clean Marina Beach!"
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={80}
              autoFocus
            />
            <Textarea
              label="Description (optional)"
              placeholder="What's the plan? What to bring?"
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={4}
              maxLength={500}
            />
            <p className="text-xs text-[#9A9894] text-right">{description.length}/500</p>
          </div>
        )}

        {/* Step 3: Location */}
        {step === 3 && (
          <div className="flex-1 flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-black text-[#1A1A1A]">Where is it? 📍</h2>
              <p className="text-[#9A9894] text-sm mt-1">Set the cleanup location so volunteers can find it.</p>
            </div>
            <Button
              variant={locationName ? 'sage' : 'primary'}
              size="lg"
              fullWidth
              loading={locationLoading}
              onClick={detectLocation}
            >
              <MapPin size={18} />
              {locationName ? 'Update Location' : 'Use My Current Location'}
            </Button>
            {locationName && (
              <div className="bg-[#E8E6E1] rounded-[14px] p-4">
                <div className="flex items-start gap-2">
                  <MapPin size={16} className="text-[#C4714A] mt-0.5 shrink-0" />
                  <p className="text-sm font-medium text-[#1A1A1A]">{locationName}</p>
                </div>
              </div>
            )}
            <Input
              label="Or type address"
              placeholder="e.g. Besant Nagar Beach, Chennai"
              value={locationName}
              onChange={e => setLocationName(e.target.value)}
            />
          </div>
        )}

        {/* Step 4: When */}
        {step === 4 && (
          <div className="flex-1 flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-black text-[#1A1A1A]">When? 📅</h2>
              <p className="text-[#9A9894] text-sm mt-1">Start now or schedule for later.</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setScheduleType('now')}
                className={cn(
                  'flex-1 py-4 rounded-[16px] font-semibold text-sm transition-all',
                  scheduleType === 'now' ? 'bg-[#1A1A1A] text-[#F5F4F0]' : 'bg-[#E8E6E1] text-[#1A1A1A]'
                )}
              >
                ⚡ Right Now
              </button>
              <button
                onClick={() => setScheduleType('schedule')}
                className={cn(
                  'flex-1 py-4 rounded-[16px] font-semibold text-sm transition-all',
                  scheduleType === 'schedule' ? 'bg-[#1A1A1A] text-[#F5F4F0]' : 'bg-[#E8E6E1] text-[#1A1A1A]'
                )}
              >
                📅 Schedule
              </button>
            </div>
            {scheduleType === 'schedule' && (
              <Input
                label="Date & Time"
                type="datetime-local"
                value={scheduledAt}
                onChange={e => setScheduledAt(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
              />
            )}
          </div>
        )}

        {/* Step 5: Squad size + Review */}
        {step === 5 && (
          <div className="flex-1 flex flex-col gap-6">
            <div>
              <h2 className="text-2xl font-black text-[#1A1A1A]">Squad size 👥</h2>
              <p className="text-[#9A9894] text-sm mt-1">How many volunteers do you need?</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#9A9894]">Volunteers needed</span>
                <span className="text-3xl font-black text-[#1A1A1A]">{membersNeeded}</span>
              </div>
              <input
                type="range"
                min={2}
                max={50}
                value={membersNeeded}
                onChange={e => setMembersNeeded(Number(e.target.value))}
                className="w-full accent-[#1A1A1A]"
              />
              <div className="flex justify-between text-xs text-[#9A9894]">
                <span>2</span><span>50</span>
              </div>
            </div>

            {/* Preview card */}
            <div className="bg-white rounded-[20px] overflow-hidden shadow-card">
              {previews[0] && (
                <div className="relative h-40">
                  <Image src={previews[0]} alt="" fill sizes="(max-width: 672px) 100vw, 600px" className="object-cover" />
                </div>
              )}
              <div className="p-4 space-y-2">
                <h3 className="font-bold text-[#1A1A1A]">{title}</h3>
                <p className="text-xs text-[#9A9894] flex items-center gap-1"><MapPin size={11} /> {locationName}</p>
                <p className="text-xs text-[#9A9894] flex items-center gap-1"><Calendar size={11} /> {scheduleType === 'now' ? 'Starting now' : scheduledAt}</p>
                <p className="text-xs text-[#9A9894] flex items-center gap-1"><Users size={11} /> {membersNeeded} volunteers needed</p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="pt-4">
          {step < 5 ? (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => setStep(s => (s + 1) as Step)}
              disabled={!canNext()}
            >
              Continue
            </Button>
          ) : (
            <Button
              variant={scheduleType === 'now' ? 'sage' : 'primary'}
              size="lg"
              fullWidth
              loading={loading}
              onClick={handlePublish}
            >
              {scheduleType === 'now' ? 'Go Live 🚀' : 'Schedule 📅'}
            </Button>
          )}
        </div>
      </div>
    </div>
    </div>
  )
}
