'use client'

import { MessageCircle } from 'lucide-react'
import { openJoinSheet } from '@/lib/open-join'

/** Group chat lives on WhatsApp. Opens the site's own join step, so the invite link is never in this page. */
export function WhatsAppLine() {
  return (
    <p className="mx-auto mt-6 flex max-w-xl flex-wrap items-center justify-center gap-x-1.5 px-2 text-center text-sm text-dark/75">
      <MessageCircle size={16} aria-hidden className="text-lync" /> Want a group chat? We have one on WhatsApp.
      <button type="button" onClick={openJoinSheet} aria-haspopup="dialog" className="min-h-11 cursor-pointer px-1 font-semibold text-lync-dark underline">
        Join the group
      </button>
    </p>
  )
}
