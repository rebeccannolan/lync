'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { joinGroup, leaveGroup } from '@/lib/friends/actions'
import { ErrorText, primary } from './ui'

export function JoinButton({ slug }: { slug: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="mt-5 space-y-3">
      <ErrorText>{error}</ErrorText>
      <button
        type="button" disabled={busy} className={`${primary} w-full`}
        onClick={async () => { setBusy(true); setError((await joinGroup(slug)).error ?? null); setBusy(false) }}
      >
        {busy ? 'One moment…' : 'Got it, let me in'}
      </button>
    </div>
  )
}

export function LeaveGroup({ slug, name }: { slug: string; name: string }) {
  const router = useRouter()
  async function leave() {
    if (!window.confirm(`Leave ${name}? If you come back, you’ll only see messages from then on.`)) return
    const result = await leaveGroup(slug)
    if (result.error !== undefined) return window.alert(result.error)
    router.replace('/app/friends/groups')
  }
  return (
    <button type="button" onClick={leave} className="min-h-11 shrink-0 rounded-full border border-white/60 px-4 text-sm font-semibold">Leave</button>
  )
}
