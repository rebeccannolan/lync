import { ArrowRight } from 'lucide-react'

/** From the app to the admin page. That page has its own sign-in; the way back is at its top. */
export function OwnerLink() {
  return (
    <a href="/admin/friends" className="flex min-h-12 items-center justify-between gap-3 rounded-3xl bg-lync-light px-5 py-3 text-[15px] font-semibold text-lync-dark">
      Go to the admin page <ArrowRight size={18} aria-hidden className="shrink-0" />
    </a>
  )
}
