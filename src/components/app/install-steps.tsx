'use client'

import { useState, useSyncExternalStore } from 'react'
import { EllipsisVertical, Share, SquarePlus } from 'lucide-react'
import { cn } from '@/lib/utils'

type InstallOffer = Event & { prompt: () => Promise<{ outcome: string }> }
type OfferWindow = Window & { __lyncInstall?: InstallOffer }
type Phone = 'iphone' | 'android'

const never = () => () => {}

function onOfferChange(cb: () => void) {
  window.addEventListener('lync-install', cb)
  window.addEventListener('appinstalled', cb)
  return () => {
    window.removeEventListener('lync-install', cb)
    window.removeEventListener('appinstalled', cb)
  }
}

const getOffer = () => (window as OfferWindow).__lyncInstall
const guessPhone = (): Phone => (/android/i.test(navigator.userAgent) ? 'android' : 'iphone')
const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches

const steps = {
  iphone: [
    {
      icon: Share,
      title: 'In Safari, tap Share',
      text: "It's the square with an arrow. If you don't see it, tap the three dots first.",
    },
    {
      icon: SquarePlus,
      title: 'Tap "Add to Home Screen", then "Add"',
      text: 'You may need to scroll down to find it. If you see "Open as Web App", leave it on.',
    },
  ],
  android: [
    {
      icon: EllipsisVertical,
      title: 'Open the browser menu',
      text: 'The three dots at the top in Chrome, or the three lines at the bottom in Samsung Internet.',
    },
    {
      icon: SquarePlus,
      title: 'Tap "Add to Home screen"',
      text: 'Then confirm with "Install" or "Add". In Samsung Internet it may say "Add page to".',
    },
  ],
}

export function InstallSteps() {
  const guess = useSyncExternalStore<Phone>(never, guessPhone, () => 'iphone')
  const installed = useSyncExternalStore(never, isInstalled, () => false)
  const offer = useSyncExternalStore(onOfferChange, getOffer, () => undefined)
  const [picked, setPicked] = useState<Phone | null>(null)
  const phone = picked ?? guess

  if (installed) {
    return (
      <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
        <h2 className="font-display text-2xl font-semibold uppercase">You&apos;re all set!</h2>
        <p className="mt-2 text-dark/75">Lync is already on your home screen.</p>
      </div>
    )
  }

  async function install() {
    if (!offer) return
    await offer.prompt()
    // An offer can only be used once; the steps below stay available.
    ;(window as OfferWindow).__lyncInstall = undefined
    window.dispatchEvent(new Event('lync-install'))
  }

  return (
    <div className="space-y-5">
      {offer && (
        <button
          type="button"
          onClick={install}
          className="w-full rounded-full bg-lync-dark px-6 py-4 text-lg font-semibold text-white transition-transform active:scale-[0.98]"
        >
          Install Lync
        </button>
      )}

      <div className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 shadow-sm">
        {(['iphone', 'android'] as const).map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={phone === p}
            onClick={() => setPicked(p)}
            className={cn('rounded-full py-3 font-semibold transition-colors', phone === p ? 'bg-lync-dark text-white' : 'text-dark/65')}
          >
            {p === 'iphone' ? 'iPhone' : 'Android'}
          </button>
        ))}
      </div>

      <ol className="space-y-3">
        {steps[phone].map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex gap-4 rounded-3xl bg-white p-5 shadow-sm">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-lync-light text-lync-dark">
              <Icon size={24} aria-hidden />
            </span>
            <div>
              <h2 className="text-lg leading-snug font-semibold [font-family:var(--font-body)]">
                {i + 1}. {title}
              </h2>
              <p className="mt-1 text-[15px] leading-relaxed text-dark/75">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="px-2 text-center text-sm text-dark/70">
        Opened this from Instagram or TikTok? Open it in {phone === 'iphone' ? 'Safari' : 'Chrome'} first.
      </p>
    </div>
  )
}
