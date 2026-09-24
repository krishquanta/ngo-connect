'use client'

import { useEffect, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface ModalProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  className?: string
}

export default function Modal({ open, onClose, children, className }: ModalProps) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className={cn(
          'relative z-10 w-full max-w-[480px] bg-[#F5F4F0] rounded-t-[28px] p-6 animate-in',
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1 bg-[#E8E6E1] rounded-full mx-auto mb-6" />
        {children}
      </div>
    </div>
  )
}
