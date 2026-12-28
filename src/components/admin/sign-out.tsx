'use client'

import { useRouter } from 'next/navigation'

/** Ends the session on this device. `next`: where she comes back to after signing in again. */
export function SignOut({ next, className }: { next: string; className?: string }) {
  const router = useRouter()
  const out = async () => {
    const res = await fetch('/api/admin/login', { method: 'DELETE' }).catch(() => null)
    if (res?.ok) router.replace(`/admin?next=${next}`)
  }
  return <button onClick={out} className={`cursor-pointer ${className ?? ''}`}>Sign out</button>
}
