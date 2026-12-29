'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { startChat } from '@/lib/friends/actions'
import { ErrorText, primary } from './ui'

/** Only the owner sees this button, and the server only takes it from her. One girl at a time, and nothing is sent until she writes. */
export function StartChat({ id, name, chat }: { id: string; name: string; chat: string | null }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [opening, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  if (chat) return <Link href={`/app/chats/${chat}`} className={`${primary} mt-5 block text-center`}>Open your chat</Link>

  async function go() {
    setBusy(true)
    setError(null)
    const result = await startChat(id).catch(() => ({ error: 'No connection. Try again.' }))
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    start(() => router.push(`/app/chats/${result.data}`))
  }
  return (
    <>
      <button type="button" disabled={busy || opening} onClick={go} className={`${primary} mt-5 w-full`}>{busy || opening ? 'Opening…' : `Write to ${name}`}</button>
      <ErrorText>{error}</ErrorText>
    </>
  )
}
