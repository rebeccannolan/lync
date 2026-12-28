'use client'

import { useRouter } from 'next/navigation'

export function BackLink() {
  const router = useRouter()
  return (
    <button type="button" onClick={() => router.back()} className="w-full py-2 text-center text-sm font-semibold text-lync-dark underline">
      Back
    </button>
  )
}
