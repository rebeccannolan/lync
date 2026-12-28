'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { Menu, X, ArrowRight, ChevronDown } from 'lucide-react'

import { NavPanel, PhoneGroup, useNavMenu, type MenuId } from '@/components/layout/nav-menu'
import { NewTabHint, newTabProps } from '@/components/ui/new-tab'
import { RETREATS_URL, SHOW_STUDY_ABROAD } from '@/lib/constants'
import { PAGE_SHELL } from '@/lib/page-shell'

const ROW_H = 'min-h-[2.25rem] md:min-h-[2.5rem]'

/** Keep 1px border always so scroll state doesn’t reflow layout */
const navShellTransition =
  'transition-[background-color,backdrop-filter,box-shadow,border-color] duration-200 ease-out'

/** Desktop nav links: same tap/hit padding in hero + scrolled so nothing "shrinks" on scroll */
const DESKTOP_LINK_PAD =
  'rounded-full px-1.5 py-1 xl:px-2 transition-[color,text-decoration-color] duration-150'

const HERO_PAGES = ['/', '/find-an-apartment', '/membership', '/booked', '/creators']

export function Navbar({ eventDates }: { eventDates: string[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const barRef = useRef<HTMLDivElement>(null)
  const menu = useNavMenu(barRef)
  const [scrolled, setScrolled] = useState(false)
  /* When Vercel refreshes the cached homepage, the server sees its path as "/index".
     Without this the refreshed page gets the dark menu, and the browser keeps it. */
  const path = usePathname()
  const pathname = path === '/index' ? '/' : path

  /* Check scroll position before paint to avoid hero flash */
  const useBrowserLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect
  useBrowserLayoutEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  /** Blue or photo hero behind nav — white logo/links until scroll */
  const isHeroNav = HERO_PAGES.includes(pathname)
  /** Use dark (black text, blue logo) on inner pages or when scrolled */
  const dark = scrolled || !isHeroNav || menu.open !== null
  /** Retreat pages show the frosted bar from the start, so it reads over the photo hero */
  const isRetreatPage = pathname === '/retreats' || pathname.startsWith('/retreats/')
  /** Same for the page of a single event, and a creator's brief */
  const isEventPage = pathname.startsWith('/events/') || pathname.startsWith('/creators/')
  /** Show white container only after scrolling, except on retreat and event pages or with a menu open */
  const showContainer = scrolled || menu.open !== null || isRetreatPage || isEventPage

  const links: { href: string; label: string; menu?: MenuId }[] = [
    { href: '/events', label: 'Events', menu: 'events' },
    { href: '/guides', label: 'Guides', menu: 'guides' },
    { href: '/find-an-apartment', label: 'Find an Apartment' },
    { href: RETREATS_URL, label: 'Retreats' },
    { href: '/app', label: 'Find friends' },
    { href: '/about', label: 'About' },
    ...(SHOW_STUDY_ABROAD ? [{ href: '/study-abroad', label: 'Study Abroad' }] : []),
  ]

  return (
    <header className="fixed top-0 left-0 right-0 z-[100] pointer-events-none">
      <nav aria-label="Main" style={{ fontFamily: 'var(--font-nav)' }} className="pointer-events-auto pt-3">
        <div className={PAGE_SHELL}>
          <div
            ref={barRef}
            className={`relative w-full rounded-full px-3 py-1.5 md:px-4 md:py-1.5 ${navShellTransition} ${
              showContainer
                ? `border border-white/40 ${menu.open ? 'bg-white/95' : 'bg-white/60'} shadow-xl backdrop-blur-xl backdrop-saturate-150`
                : 'border border-transparent bg-transparent shadow-none [backdrop-filter:none]'
            }`}
          >
            <div className={`hidden lg:grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-0 ${ROW_H}`}>
              <Link
                href="/"
                className="relative h-6 w-20 shrink-0 justify-self-start xl:w-24"
                aria-label="LYNC — Home"
              >
                <Image
                  src={dark ? '/brand/LOGO_BLUETEXT_NOBG.png' : '/brand/LOGO_WHITETEXT_NOBG.png'}
                  alt=""
                  fill
                  className="object-contain object-left"
                  sizes="120px"
                  priority
                />
              </Link>

              <div className="flex items-center justify-center gap-0 xl:gap-1">
                {links.map((link) => {
                  const isActive = pathname === link.href
                  let linkClass: string
                  let heroHover: string
                  if (dark) {
                    linkClass = isActive
                      ? 'text-black font-bold border border-black/15'
                      : 'text-black border border-transparent hover:border-black/15'
                    heroHover = 'bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lync focus-visible:ring-offset-2'
                  } else {
                    linkClass = isActive ? 'text-white font-bold' : 'text-white'
                    heroHover = 'border border-transparent bg-transparent hover:border-border hover:bg-white hover:text-black hover:shadow-sm focus-visible:border-border focus-visible:bg-white focus-visible:text-black focus-visible:outline-none'
                  }
                  if (link.menu && menu.open === link.menu) linkClass = 'text-lync-dark border border-transparent'
                  const tab = (
                    <Link
                      key={link.href}
                      href={link.href}
                      {...newTabProps(link.href)}
                      onClick={menu.close}
                      className={`inline-flex items-center justify-center whitespace-nowrap text-[13px] font-semibold leading-none xl:text-sm ${DESKTOP_LINK_PAD} ${linkClass} ${heroHover}`}
                    >
                      {link.label}
                      <NewTabHint href={link.href} />
                    </Link>
                  )
                  const id = link.menu
                  if (!id) return tab
                  const open = menu.open === id
                  return (
                    <div key={link.href} className="flex items-center" {...menu.group(id)}>
                      {tab}
                      <button
                        type="button"
                        onClick={() => menu.toggle(id)}
                        aria-expanded={open}
                        aria-controls={`nav-${id}`}
                        aria-label={`${link.label} menu`}
                        className={`-ml-1 flex h-8 w-6 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-lync ${
                          open ? 'text-lync-dark' : dark ? 'text-black' : 'text-white'
                        }`}
                      >
                        <ChevronDown size={15} strokeWidth={2.5} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
                      </button>
                      {open && <NavPanel id={id} eventDates={eventDates} onNavigate={menu.close} />}
                    </div>
                  )
                })}
              </div>

              <div className="flex justify-self-end">
                <Link
                  href="/events"
                  onClick={menu.close}
                  className={`inline-flex items-center whitespace-nowrap rounded-full px-5 py-2.5 text-sm leading-tight font-semibold transition duration-150 outline-none hover:shadow-md focus-visible:ring-2 focus-visible:ring-offset-2 ${
                    dark
                      ? 'bg-gradient-to-b from-[#3a78da] to-lync-dark text-white focus-visible:ring-lync-dark'
                      : 'bg-white text-ink focus-visible:ring-white focus-visible:ring-offset-brand'
                  }`}
                >
                  Book an event
                </Link>
              </div>
            </div>

            <div className={`flex items-center lg:hidden ${ROW_H} pl-0 pr-0`}>
              <Link href="/" className="relative h-8 w-28 shrink-0" aria-label="LYNC — Home">
                <Image
                  src={dark ? '/brand/LOGO_BLUETEXT_NOBG.png' : '/brand/LOGO_WHITETEXT_NOBG.png'}
                  alt=""
                  fill
                  className="object-contain object-left"
                  sizes="128px"
                  priority
                />
              </Link>
              <button
                onClick={() => setIsOpen(!isOpen)}
                className={`ml-auto p-1.5 transition-colors duration-150 ${dark ? 'text-black' : 'text-white'}`}
                aria-label="Menu"
                aria-expanded={isOpen}
              >
                {isOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {isOpen && (
          <div className={`${PAGE_SHELL} mt-2 lg:hidden`}>
            <div className="animate-scale-in max-h-[calc(100dvh-6.5rem)] overflow-y-auto rounded-2xl border border-border bg-white p-5 shadow-2xl">
              {links.map((link) =>
                link.menu ? (
                  <PhoneGroup
                    key={link.href}
                    id={link.menu}
                    label={link.label}
                    eventDates={eventDates}
                    onNavigate={() => setIsOpen(false)}
                  />
                ) : (
                  <Link
                    key={link.href}
                    href={link.href}
                    {...newTabProps(link.href)}
                    className={`block rounded-xl py-3 px-4 text-base font-semibold ${
                      pathname === link.href ? 'bg-lync-light text-lync' : 'text-dark hover:bg-surface'
                    }`}
                    onClick={() => setIsOpen(false)}
                  >
                    {link.label}
                    <NewTabHint href={link.href} />
                  </Link>
                )
              )}
              <Link
                href="/events"
                className="mt-3 flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#3a78da] to-lync-dark py-3 text-base font-semibold text-white shadow-sm"
                onClick={() => setIsOpen(false)}
              >
                Book an event <ArrowRight size={16} />
              </Link>
              <Link
                href="/membership"
                className="mt-2 block rounded-xl px-4 py-3 text-center text-sm font-semibold text-muted hover:bg-surface"
                onClick={() => setIsOpen(false)}
              >
                Membership
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  )
}
