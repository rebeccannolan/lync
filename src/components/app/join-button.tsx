'use client'

import { MessageCircle } from 'lucide-react'
import { openJoinSheet } from '@/lib/open-join'

export function JoinButton() {
  return (
    <button
      type="button"
      onClick={openJoinSheet}
      aria-haspopup="dialog"
      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-lync-dark px-6 py-3 font-semibold text-white"
    >
      <MessageCircle size={18} aria-hidden /> Join the WhatsApp group
    </button>
  )
}
