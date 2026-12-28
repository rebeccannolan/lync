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
