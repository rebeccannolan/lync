'use client'

import Image from 'next/image'
import Link from 'next/link'
import { NewTabHint, newTabProps } from '@/components/ui/new-tab'
import { MATCH_LABEL, RETREATS_URL } from '@/lib/constants'
import { openJoinSheet } from '@/lib/open-join'
import { pixelEnabled, setSettingsOpen } from '@/lib/track'

const COLUMNS = [
  {
    title: 'Lync',
    links: [
      { href: '/about', label: 'About' },
      { href: '/membership', label: 'Membership' },
      { href: '/creators', label: 'Become a creator' },
    ],
  },
  {
    title: 'Explore',
    links: [
      { href: '/events', label: 'Events' },
      { href: '/app', label: MATCH_LABEL },
      { href: '/find-an-apartment', label: 'Housing' },
      { href: '/guides', label: 'Guides' },
      { href: RETREATS_URL, label: 'Retreats' },
    ],
  },
]

const COLUMN_TITLE = 'mb-3 font-body text-sm font-bold text-butter'
const COLUMN_LINK = 'text-sm text-white/85 transition-colors hover:text-white'

export function Footer() {
  return (
    <footer className="bg-navy pb-[var(--cookie-h,0px)] text-white">
      <div className="mx-auto max-w-6xl px-5 pt-10 pb-24 md:pt-12">
        <div className="flex flex-col items-center gap-8 md:flex-row md:items-start md:justify-between">
          {/* Logo + tagline */}
          <div className="text-center md:text-left">
            <Link href="/" className="relative mb-3 inline-block h-8 md:h-9" aria-label="LYNC — Home">
              <Image
                src="/brand/LOGO_WHITETEXT_NOBG.png"
                alt=""
                width={640}
                height={200}
                className="block h-8 w-auto max-w-[9rem] object-contain md:h-9 md:max-w-[10rem]"
                sizes="160px"
              />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-white/80">
              Making meaningful friendships in Madrid, one event at a time.
            </p>
          </div>

          {/* Links */}
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-9 gap-y-8 md:flex md:gap-x-16">
            {COLUMNS.map(({ title, links }) => (
              // On a phone Explore is the tall column on the right and "Say hi" sits under Lync.
              <div key={title} className={title === 'Explore' ? 'row-span-2' : undefined}>
                <h3 className={COLUMN_TITLE}>{title}</h3>
                <ul className="space-y-2">
                  {links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} {...newTabProps(link.href)} className={COLUMN_LINK}>
                        {link.label}
                        <NewTabHint href={link.href} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h3 className={COLUMN_TITLE}>Say hi</h3>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={openJoinSheet} aria-haspopup="dialog" className={`${COLUMN_LINK} cursor-pointer`}>
                    WhatsApp group
                  </button>
                </li>
                <li>
                  <Link href="/quiz" className={COLUMN_LINK}>
                    Join the email list
                  </Link>
                </li>
                <li>
                  <a href="https://www.instagram.com/lyncevents/" target="_blank" rel="noopener noreferrer" className={COLUMN_LINK}>
                    Instagram
                  </a>
                </li>
                <li>
                  <a href="https://www.tiktok.com/@lyncevents" target="_blank" rel="noopener noreferrer" className={COLUMN_LINK}>
                    TikTok
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/75 md:flex-row">
          <p>&copy; 2026 LYNC Events. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="text-white/80 transition-colors hover:text-white">Privacy</Link>
            <Link href="/cookies" className="text-white/80 transition-colors hover:text-white">Cookies</Link>
            {pixelEnabled && (
              <button id="cookie-settings" type="button" onClick={() => setSettingsOpen(true)} className="cursor-pointer text-white/80 transition-colors hover:text-white">
                Cookie settings
              </button>
            )}
            <span className="mx-1 hidden h-3 w-px bg-white/15 md:block" />
            <div className="flex items-center gap-3">
              <a href="https://www.instagram.com/lyncevents/" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white" aria-label="Instagram">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>
              </a>
              <a href="https://www.tiktok.com/@lyncevents" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white" aria-label="TikTok">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" /></svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
