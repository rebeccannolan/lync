/* Notifications, on her side: what this browser can do, and switching them on and off. Runs in the browser only. */

export type PushState =
  | 'on' | 'off'
  /** iPhone browser: they only exist in the app on her home screen. */
  | 'home-screen'
  /** On her home screen, but iOS is older than 16.4. */
  | 'update'
  /** Any other browser that has none, like the one inside Instagram. */
  | 'browser'
  /** She or the phone said no. Only the phone's settings can change that. */
  | 'blocked'

const API = '/api/friends/push'
/** What she chose on this phone: "on", "off", or "later" for "Not now" on the card. */
const CHOICE = 'lync-push'
export function choice(next?: 'on' | 'off' | 'later' | null): string | null {
  try {
    if (next === null) localStorage.removeItem(CHOICE)
    else if (next) localStorage.setItem(CHOICE, next)
    return localStorage.getItem(CHOICE)
  } catch {
    return 'later' // no memory: then we don't ask at all, rather than every time
  }
}

export const isIPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export const appWorker = () => navigator.serviceWorker.register('/app-sw.js', { scope: '/app', updateViaCache: 'none' })

const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const current = async () => (canPush() ? ((await (await navigator.serviceWorker.getRegistration('/app'))?.pushManager.getSubscription()) ?? null) : null)

export async function look(): Promise<PushState> {
  if (!canPush()) return isIPhone() ? (isInstalled() ? 'update' : 'home-screen') : 'browser'
  if (Notification.permission === 'denied') return 'blocked'
  return Notification.permission === 'granted' && (await current()) ? 'on' : 'off'
}

const keyBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const sameKey = (sub: PushSubscription, key: Uint8Array) => {
  const old = sub.options?.applicationServerKey
  return !old || new Uint8Array(old).join() === key.join()
}

/** Gets this phone's address (a new one if needed) and gives it to our server. */
async function connect(publicKey: string) {
  await appWorker()
  const { pushManager } = await navigator.serviceWorker.ready
  const key = keyBytes(publicKey)
  let sub = await pushManager.getSubscription()
  if (sub && !sameKey(sub, key)) {
    await sub.unsubscribe()
    sub = null
  }
  sub ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  return { sub, res: await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub) }) }
}

const FAILED = 'That didn’t work. Check your internet and try again.'

/** Call it straight from her tap: that is when the phone may ask its own question. */
export async function turnOn(publicKey: string): Promise<{ state: PushState; error?: string }> {
  const answer = await Notification.requestPermission()
  if (answer === 'denied') return { state: 'blocked' }
  if (answer !== 'granted') return { state: 'off' }
  try {
    const { sub, res } = await connect(publicKey)
    if (!res.ok) {
      const { error } = (await res.json().catch(() => ({}))) as { error?: string }
      await sub.unsubscribe()
      return { state: 'off', error: error ?? FAILED }
    }
    choice('on')
    return { state: 'on' }
  } catch {
    return { state: 'off', error: FAILED }
  }
}

/** The phone forgets its address too, so nothing arrives even if our server can't be reached. */
export async function turnOff() {
  choice('off')
  await Promise.allSettled([fetch(API, { method: 'DELETE' }), current().then((sub) => sub?.unsubscribe())])
}

/** Phones change their address now and then. On every visit our server hears the one that works. */
export async function keepOn(publicKey: string) {
  if (canPush() && Notification.permission === 'granted' && (choice() === 'on' || (await current()))) await connect(publicKey)
}

/** She signed out here: this phone stays quiet, and the next girl who signs in is asked herself. */
export async function forget() {
  if (choice() !== 'later') choice(null)
  await (await current())?.unsubscribe()
}
