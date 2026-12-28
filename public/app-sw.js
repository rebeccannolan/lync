/* Lync app service worker.
 *
 * Registered with scope "/app", so it only ever runs for the app screens.
 * The app shows members' profiles and private chats, so no page is ever stored:
 * without internet she gets the offline page. Only the app's own scripts,
 * styles, fonts and brand pictures are kept.
 *
 * v1 belonged to the old events app and saved its pages. Starting v2 deletes
 * everything it kept, so nobody with the icon ends up on an old screen.
 */
const VERSION = 'v2'
const PREFIX = 'lync-app-'
const OFFLINE = `${PREFIX}offline-${VERSION}`
const ASSETS = `${PREFIX}assets-${VERSION}`

const OFFLINE_URL = '/app-offline.html'
const MAX_ASSETS = 150

// Only a plain, successful, same-site answer is worth keeping.
const storable = (res) => res.ok && res.type === 'basic' && !res.redirected

async function dropOldCaches() {
  const names = await caches.keys()
  await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== OFFLINE && n !== ASSETS).map((n) => caches.delete(n)))
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const offline = await fetch(OFFLINE_URL, { cache: 'reload' })
      if (!storable(offline)) throw new Error('offline page unavailable')
      await (await caches.open(OFFLINE)).put(OFFLINE_URL, offline)
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(dropOldCaches().then(() => self.clients.claim()))
})

async function handlePage(event) {
  // The old version may still have been saving a page when this one took over.
  event.waitUntil(dropOldCaches())
  try {
    return await fetch(event.request)
  } catch {
    return (await (await caches.open(OFFLINE)).match(OFFLINE_URL)) || Response.error()
  }
}

async function cacheFirst(event) {
  const cache = await caches.open(ASSETS)
  const hit = await cache.match(event.request)
  if (hit) return hit
  const res = await fetch(event.request)
  if (storable(res)) {
    const copy = res.clone()
    event.waitUntil(
      (async () => {
        await cache.put(event.request, copy)
        const keys = await cache.keys()
        await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ASSETS)).map((k) => cache.delete(k)))
      })().catch(() => {})
    )
  }
  return res
}

// ── Notifications ──────────────────────────────────────────

const inApp = (url) => (typeof url === 'string' && /^\/app(\/|$)/.test(url) ? url : '/app')

// Always shows something: iPhones take the permission back from apps that stay silent.
self.addEventListener('push', (event) => {
  let news = {}
  try {
    news = event.data.json()
  } catch {
    // shown without details
  }
  event.waitUntil(
    self.registration.showNotification(news.title || 'There’s something new for you on Lync', {
      icon: '/brand/APP/icon-192.png',
      badge: '/brand/APP/badge-96.png',
      tag: news.tag || 'news',
      renotify: true,
      data: { url: inApp(news.url) },
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = inApp(event.notification.data?.url)
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: 'window' })
      const app = open.find((c) => inApp(new URL(c.url).pathname) === new URL(c.url).pathname)
      try {
        if (app) return await (await app.focus()).navigate(url)
      } catch {
        // some phones refuse: open it instead
      }
      return self.clients.openWindow(url)
    })()
  )
})

// The browser gave this phone a new address by itself.
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const key = event.oldSubscription?.options?.applicationServerKey
      const sub = event.newSubscription || (key && (await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })))
      if (sub) await fetch('/api/friends/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub) })
    })().catch(() => {}) // the next time she opens the app it is set right
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    if (url.pathname === '/app' || url.pathname.startsWith('/app/')) event.respondWith(handlePage(event))
  } else if (['/_next/static/', '/fonts/', '/brand/APP/'].some((p) => url.pathname.startsWith(p))) {
    event.respondWith(cacheFirst(event))
  }
})
