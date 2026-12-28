/* Lync app service worker.
 *
 * Registered with scope "/app", so it only ever runs for the app screens
 * (/app, /app/...). The rest of the site, including /member, /admin, /studio
 * and /api, is outside its reach. On top of that, only the short allowlist
 * below is ever stored; every other request goes straight to the network.
 *
 * Pages are always fetched fresh when online; saved copies are used only when
 * the network fails, so a new version of the site can't get stuck behind an
 * old one. Bump VERSION when this file's caching rules change.
 */
const VERSION = 'v1'
const PREFIX = 'lync-app-'
const PAGES = `${PREFIX}pages-${VERSION}`
const ASSETS = `${PREFIX}assets-${VERSION}`
const IMAGES = `${PREFIX}images-${VERSION}`

const OFFLINE_URL = '/app-offline.html'
const APP_PAGES = ['/app', '/app/retreats', '/app/more', '/app/install']
const MAX_ASSETS = 150
const MAX_IMAGES = 60

// Only a plain, successful, same-site answer is worth keeping. This rules out
// login redirects and error pages.
const storable = (res) => res.ok && res.type === 'basic' && !res.redirected

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)))
}

// Save a page plus the scripts and styles that exact version needs.
async function savePage(path, res) {
  const html = await res.clone().text()
  const urls = [...new Set(html.match(/\/_next\/static\/[^"'\\\s<>)]+\.(?:js|css)(?:\?[^"'\\\s<>)]*)?/g) || [])]
  const assets = await caches.open(ASSETS)
  await Promise.all(
    urls.map(async (url) => {
      if (await assets.match(url)) return
      const r = await fetch(url)
      if (storable(r)) await assets.put(url, r)
    })
  )
  await (await caches.open(PAGES)).put(path, res)
  await trim(ASSETS, MAX_ASSETS)
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const offline = await fetch(OFFLINE_URL, { cache: 'reload' })
      if (!storable(offline)) throw new Error('offline page unavailable')
      await (await caches.open(PAGES)).put(OFFLINE_URL, offline)
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = [PAGES, ASSETS, IMAGES]
      const names = await caches.keys()
      await Promise.all(
        names.filter((n) => n.startsWith(PREFIX) && !keep.includes(n)).map((n) => caches.delete(n))
      )
      await self.clients.claim()
    })()
  )
})

// The page asks for this once it is up, so the app screens work offline
// after the very first visit without slowing that visit down.
self.addEventListener('message', (event) => {
  if (event.data !== 'save-app-pages') return
  event.waitUntil(
    (async () => {
      for (const path of APP_PAGES) {
        try {
          const res = await fetch(path)
          if (storable(res)) await savePage(path, res)
        } catch {
          return
        }
      }
    })()
  )
})

async function handlePage(event, path) {
  try {
    const res = await fetch(event.request)
    if (APP_PAGES.includes(path) && storable(res)) {
      event.waitUntil(savePage(path, res.clone()).catch(() => {}))
    }
    return res
  } catch {
    const cache = await caches.open(PAGES)
    return (await cache.match(path)) || (await cache.match(OFFLINE_URL)) || Response.error()
  }
}

async function cacheFirst(event, cacheName, max) {
  const cache = await caches.open(cacheName)
  const hit = await cache.match(event.request)
  if (hit) return hit
  const res = await fetch(event.request)
  if (storable(res)) {
    const copy = res.clone()
    event.waitUntil(
      cache
        .put(event.request, copy)
        .then(() => trim(cacheName, max))
        .catch(() => {})
    )
  }
  return res
}

function isPublicImage(url) {
  if (url.pathname.startsWith('/brand/')) return true
  if (url.pathname !== '/_next/image') return false
  const src = url.searchParams.get('url') || ''
  return (
    src.startsWith('/brand/') ||
    src.startsWith('https://cdn-s.acuityscheduling.com/') ||
    src.startsWith('https://cdn.sanity.io/')
  )
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    if (url.pathname === '/app' || url.pathname.startsWith('/app/')) {
      event.respondWith(handlePage(event, url.pathname))
    }
    return
  }
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/fonts/')) {
    event.respondWith(cacheFirst(event, ASSETS, MAX_ASSETS))
    return
  }
  if (isPublicImage(url)) {
    event.respondWith(cacheFirst(event, IMAGES, MAX_IMAGES))
  }
})
