'use client'

import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { CheckCircle } from 'lucide-react'

interface ConsentModalProps {
  open: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
  loading?: boolean
  campaignTitle: string
}

const consents = [
  'Show up at the scheduled time',
  'Bring your own gloves/bags if possible',
  'Be respectful of other volunteers',
  'Help keep the area safe during cleanup',
]

export default function ConsentModal({ open, onClose, onConfirm, loading, campaignTitle }: ConsentModalProps) {
  return (
    <Modal open={open} onClose={onClose}>
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-black text-[#1A1A1A]">You&apos;re in! ✊</h2>
          <p className="text-sm text-[#9A9894] mt-1">By joining <strong className="text-[#1A1A1A]">{campaignTitle}</strong>, you agree to:</p>
        </div>
        <div className="space-y-3">
          {consents.map((c, i) => (
            <div key={i} className="flex items-start gap-3">
              <CheckCircle size={18} className="text-[#6B8F71] shrink-0 mt-0.5" />
              <span className="text-sm text-[#1A1A1A] font-medium">{c}</span>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <Button variant="sage" size="lg" fullWidth loading={loading} onClick={onConfirm}>
            I&apos;m In ✊
          </Button>
          <Button variant="ghost" size="md" fullWidth onClick={onClose}>
            Maybe later
          </Button>
        </div>
      </div>
    </Modal>
  )
}
