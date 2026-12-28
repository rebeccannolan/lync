'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { agree } from '@/lib/friends/actions'
import { card, ErrorText, primary } from './ui'

const link = 'font-semibold text-lync-dark underline'

export function ConsentForm({ groups }: { groups: boolean }) {
  const router = useRouter()
  const [ticks, setTicks] = useState({ adult: false, rules: false, privacy: false })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const boxes = [
    { key: 'adult', text: <>I’m a woman and I’m 18 or older.</> },
    { key: 'rules', text: <>I’ll follow the <Link href="/app/friends/rules" className={link}>community rules</Link>: be kind, no selling, not for dating{groups && ', no links or numbers in groups'}.</> },
    { key: 'privacy', text: <>I agree that Lync keeps my profile shows it to approved members, uses it to pick matches, and checks my email against its own lists, as the <Link href="/app/friends/rules" className={link}>privacy text</Link> explains. I can delete it any time.</> },
  ] as const

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    const result = await agree(ticks)
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    router.refresh()
  }

  return (
    <form onSubmit={submit} className={`${card} space-y-2`}>
      {boxes.map(({ key, text }) => (
        <label key={key} className="flex cursor-pointer gap-4 rounded-2xl py-3 text-[15px] leading-relaxed">
          <input
            type="checkbox" className="mt-0.5 size-6 shrink-0 accent-lync-dark" checked={ticks[key]}
            onChange={(e) => setTicks({ ...ticks, [key]: e.target.checked })}
          />
          <span>{text}</span>
        </label>
      ))}
      <ErrorText>{error}</ErrorText>
      <button disabled={busy} className={`${primary} w-full`}>{busy ? 'One moment…' : 'I agree, let’s go'}</button>
    </form>
  )
}
