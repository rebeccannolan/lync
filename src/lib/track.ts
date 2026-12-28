// The Meta Pixel and the visitor's cookie choice. Nothing from Meta is loaded, sent or stored until she accepts.
// Previews and `npm run dev` show the banner but never contact Meta, so test visits stay out of the numbers.
import { META_PIXEL_ID as PIXEL } from '@/lib/constants'

type Fbq = ((...args: unknown[]) => void) & Record<string, unknown>
type Choice = 'accepted' | 'declined' | null

const KEY = 'lync-cookie-choice'
const meta = () => window as unknown as { fbq?: Fbq; _fbq?: Fbq }

export const pixelEnabled = Boolean(PIXEL)

let memory: Choice = null // used when the browser blocks storage: the choice then lasts for this visit
let loaded = false
let stopped = false // declined after Meta's script had loaded; stays off until a full page load
let page = '' // the page she is on now
let counted = false // its PageView was sent
let settingsOpen = false
const listeners = new Set<() => void>()
const changed = () => listeners.forEach((fn) => fn())

export function choice(): Choice {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'accepted' || saved === 'declined' ? saved : memory
  } catch {
    return memory
  }
}

// No pixel and no banner here. Member pages carry a personal ID in their address, and the pixel sends the address.
const isPrivate = (path: string) => /^\/(member|app)(\/|$)/.test(path)
const allowed = () =>
  pixelEnabled && !stopped && choice() === 'accepted' && !isPrivate(location.pathname)

/** Sends a standard event, only if she accepted. Never pass names, emails or form answers. Never throws. */
export function track(event: string, data?: Record<string, string>) {
  if (!allowed()) return
  try {
    meta().fbq?.('track', event, data)
  } catch {}
}

/** Called once for every page she opens, including client-side navigation. */
export function pageChanged(path: string) {
  page = path
  counted = false
  sync()
}

/** Makes this page match the saved choice (also when it was changed in another tab). */
export function sync() {
  if (!pixelEnabled) return
  // She came here from a page that uses Meta without a full page load: load again, without it.
  if (loaded && isPrivate(location.pathname)) return location.reload()
  if (allowed()) {
    if (!loaded) load()
    if (!counted) {
      counted = true
      track('PageView')
      const [section, slug] = page.split('/').filter(Boolean)
      if (section === 'retreats' || section === 'events') {
        track('ViewContent', { content_category: section, content_name: slug ?? section })
      }
    }
  } else if (choice() !== 'accepted') {
    if (loaded) {
      stopped = true
      try {
        meta().fbq?.('consent', 'revoke')
      } catch {}
    }
    forget()
  }
  changed()
}

/** Saves her choice and acts on it. */
export function choose(value: 'accepted' | 'declined') {
  memory = value
  try {
    localStorage.setItem(KEY, value)
  } catch {}
  settingsOpen = false
  sync()
  // A fresh page is the one sure way to unload Meta's script (or to start it again after that).
  if (stopped) location.reload()
}

export const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
export const bannerOpen = () =>
  pixelEnabled && (settingsOpen || (choice() === null && !isPrivate(location.pathname)))
export function setSettingsOpen(open: boolean) {
  settingsOpen = open
  changed()
}

// Removes what the pixel stores on this site.
function forget() {
  const parts = location.hostname.split('.')
  const domains = ['', ...parts.map((_, i) => `; domain=.${parts.slice(i).join('.')}`)]
  for (const name of ['_fbp', '_fbc']) {
    for (const domain of domains) document.cookie = `${name}=; path=/; max-age=0${domain}`
  }
  try {
    for (const item of ['lastExternalReferrer', 'lastExternalReferrerTime', 'multiFbc']) {
      localStorage.removeItem(item)
    }
  } catch {}
}

function load() {
  loaded = true
  if (!/^(www\.)?lyncevents\.com$/.test(location.hostname)) return
  try {
    // The pixel also sends the page she came from: never a private one.
    const from = document.referrer && new URL(document.referrer)
    if (from && from.origin === location.origin && isPrivate(from.pathname)) {
      Object.defineProperty(document, 'referrer', { value: `${from.origin}/` })
    }
    // Meta's own loading code, written out.
    const w = meta()
    if (!w.fbq) {
      const fbq = ((...args: unknown[]) => {
        if (fbq.callMethod) (fbq.callMethod as Fbq)(...args)
        else (fbq.queue as unknown[]).push(args)
      }) as Fbq
      Object.assign(fbq, { push: fbq, loaded: true, version: '2.0', queue: [] })
      w.fbq = fbq
      w._fbq ??= fbq
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://connect.facebook.net/en_US/fbevents.js'
      document.head.append(script)
    }
    w.fbq.disablePushState = true // page changes are counted by pageChanged()
    w.fbq.allowDuplicatePageViews = true // without this, Meta drops every PageView after the first
    w.fbq('set', 'autoConfig', false, PIXEL) // no automatic events, and no automatic advanced matching (reading emails from forms)
    w.fbq('init', PIXEL)
  } catch {}
}
