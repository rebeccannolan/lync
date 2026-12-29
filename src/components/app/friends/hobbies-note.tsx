'use client'

import { useState } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { closeHobbiesNote } from '@/lib/friends/actions'

/** Once, for girls who filled in their profile before the list grew. */
export function HobbiesNote() {
  const [gone, setGone] = useState(false)
  if (gone) return null
  const close = () => { setGone(true); closeHobbiesNote().catch(() => {}) } // no connection: it comes back next time
  return (
    <section aria-label="New interests" className="flex items-center gap-2 rounded-3xl bg-white py-2 pr-2 pl-5 shadow-sm">
      <p className="min-w-0 flex-1 py-1 text-[15px] leading-snug">
        <span className="font-semibold">New interests added.</span>{' '}
        <Link href="/app/me/profile#likes" onClick={close} className="font-semibold text-lync-dark underline">Add yours</Link>
      </p>
      <button type="button" onClick={close} aria-label="Close" className="flex size-11 shrink-0 items-center justify-center rounded-full text-dark/65"><X size={20} aria-hidden /></button>
    </section>
  )
}
