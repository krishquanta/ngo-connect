'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function PhonePageRedirect() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/onboarding/email')
  }, [router])

  return (
    <div className="min-h-dvh bg-[#F5F4F0] flex items-center justify-center">
      <div className="animate-spin text-2xl">🌱</div>
    </div>
  )
}
