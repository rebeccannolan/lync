import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRight, Smartphone } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'

export const metadata: Metadata = { title: 'More' }

const pages = [
  { href: '/membership', label: 'Membership' },
  { href: '/guides', label: 'Guides' },
  { href: '/study-abroad', label: 'Study abroad' },
  { href: '/accommodations', label: 'Accommodations' },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'About us' },
  { href: '/', label: 'Full website' },
]
const socials = [
  { href: 'https://www.instagram.com/lyncevents/', label: 'Instagram' },
  { href: 'https://www.tiktok.com/@lyncevents', label: 'TikTok' },
]

const row = 'flex min-h-14 items-center justify-between px-5 font-semibold'
const chevron = <ChevronRight size={18} aria-hidden className="text-lync" />

export default function AppMorePage() {
  return (
    <>
      <AppHeader title="More" intro="Everything else from Lync." />
      <main className="mx-auto max-w-xl space-y-5 px-4 pt-6">
        <Link href="/app/install" className={`${row} rounded-3xl bg-lync-light text-lync-dark`}>
          <span className="flex items-center gap-3">
            <Smartphone size={20} aria-hidden /> Add Lync to your home screen
          </span>
          {chevron}
        </Link>
        <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-white shadow-sm">
          {/* Full page loads: these live on the regular site. */}
          {pages.map((p) => (
            <li key={p.href}>
              <a href={p.href} className={row}>{p.label}{chevron}</a>
            </li>
          ))}
        </ul>
        <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-white shadow-sm">
          {socials.map((s) => (
            <li key={s.href}>
              <a href={s.href} target="_blank" rel="noopener noreferrer" className={row}>{s.label}{chevron}</a>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
