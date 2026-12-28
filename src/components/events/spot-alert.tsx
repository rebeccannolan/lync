'use client'

import { useState } from 'react'
import { createPortal } from 'react-dom'
import { WishDialog } from '@/components/events/bring-it-back'

/** For a sold-out date: leaves her email with the event and date, in the same place as "I want this" on /events. */
export function SpotAlert({ title, when, id, className }: { title: string; when: string; id?: string; className: string }) {
  const [email, setEmail] = useState('')
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(false)

  return (
    <>
      <button id={id} type="button" disabled={sent} onClick={() => setOpen(true)} className={className}>
        {sent ? 'Noted, thank you!' : 'Tell me if a spot opens'}
      </button>
      {open &&
        createPortal(
          <WishDialog
            name={title}
            wish={`Spot opens: ${title}, ${when}`}
            text={`${when} is sold out. Leave your email and we'll tell you if a spot opens.`}
            action="Tell me"
            email={email}
            onEmail={setEmail}
            onSent={() => setSent(true)}
            onClose={() => setOpen(false)}
          />,
          document.body
        )}
    </>
  )
}
