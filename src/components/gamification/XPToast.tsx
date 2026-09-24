'use client'

import { useEffect } from 'react'
import toast from 'react-hot-toast'

export function showXPToast(amount: number, reason: string) {
  toast.custom(
    (t) => (
      <div
        className={`flex items-center gap-3 bg-[#1A1A1A] text-white px-4 py-3 rounded-2xl shadow-button transition-all ${
          t.visible ? 'animate-in' : 'opacity-0'
        }`}
      >
        <span className="text-2xl">⚡</span>
        <div>
          <p className="text-xs text-[#9A9894]">XP Earned</p>
          <p className="font-bold">+{amount} XP — {reason}</p>
        </div>
      </div>
    ),
    { duration: 3000 }
  )
}

export function showRankUpToast(rank: string, emoji: string) {
  toast.custom(
    (t) => (
      <div
        className={`flex items-center gap-3 bg-[#C4714A] text-white px-4 py-3 rounded-2xl shadow-button transition-all ${
          t.visible ? 'animate-in' : 'opacity-0'
        }`}
      >
        <span className="text-2xl">{emoji}</span>
        <div>
          <p className="text-xs text-white/70">Rank Up!</p>
          <p className="font-bold">You are now a {rank}!</p>
        </div>
      </div>
    ),
    { duration: 4000 }
  )
}
