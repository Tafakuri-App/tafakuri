// Tafakuri service worker - caches public content pages for offline use and
// keeps large media files in a separate, persistent on-demand cache.

// v4: purge old-blue branding assets cached under v3 (favicon, apple-touch
// and manifest icons were regenerated for the emerald rebrand).
const CACHE_VERSION = "v4"
const SHELL_CACHE = `tafakuri-shell-${CACHE_VERSION}`
const PAGES_CACHE = `tafakuri-pages-${CACHE_VERSION}`
const ASSETS_CACHE = `tafakuri-assets-${CACHE_VERSION}`
// Unversioned caches must never be wiped by CACHE_VERSION bumps (large
// user files / frequently updated API data).
const QURAN_CACHE = "tafakuri-quran"
// Not versioned: media downloads are large user files that should survive
// app updates - bumping CACHE_VERSION must never wipe them.
const BOOKS_CACHE = "tafakuri-books"

const CURRENT_CACHES = [SHELL_CACHE, PAGES_CACHE, ASSETS_CACHE, BOOKS_CACHE]

const APP_SHELL_URLS = [
  "/offline",
  "/favicon.ico",
  "/favicon.svg",
  "/favicon-96x96.png",
  "/apple-touch-icon.png",
  "/web-app-manifest-192x192.png",
  "/web-app-manifest-512x512.png",
  "/tafakuri-ui-pack/assets/tafakuri-logo-icon.png",
  "/tafakuri-ui-pack/assets/tafakuri-logo-icon-on-light.png",
]

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const shellCache = await caches.open(SHELL_CACHE)
    await shellCache.addAll(APP_SHELL_URLS)
    const offlinePage = await shellCache.match("/offline", { ignoreVary: true })
    if (offlinePage) await precachePageAssets(offlinePage)
  })())
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => !CURRENT_CACHES.includes(key)).map((key) => caches.delete(key))),
    ),
  )
  self.clients.claim()
})

// Offline precache of public content pages. The client sends the current URL
// manifest after comparing its version with the last successful precache.
let activePrecache = null

self.addEventListener("message", (event) => {
  if (event.data?.type === "PRECACHE_CONTENT") {
    if (!activePrecache) {
      activePrecache = precacheContent(event.data.manifest).finally(() => {
        activePrecache = null
      })
    }
    event.waitUntil(activePrecache)
  }
})

// Kept low (not the per-origin connection-limit ceiling) so a background
// precache sweep never starves a real foreground request - e.g. opening a
// book - of a connection slot.
const PRECACHE_CONCURRENCY = 3
const ASSET_PRECACHE_CONCURRENCY = 4

async function notifyClients(message) {
  const clients = await self.clients.matchAll()
  for (const client of clients) client.postMessage(message)
}

async function notifyClient(clientId, message) {
  if (!clientId) return
  const client = await self.clients.get(clientId)
  client?.postMessage(message)
}

async function precacheOneUrl(pagesCache, url) {
  try {
    const response = await fetch(url)
    if (!response.ok) return false
    await pagesCache.put(url, response.clone())
    await precachePageAssets(response)
    return true
  } catch {
    // A route may be temporarily unavailable; keep the rest of the manifest.
    return false
  }
}

async function precachePageAssets(pageResponse) {
  try {
    const html = await pageResponse.clone().text()
    const urls = new Set()
    const attributePattern = /(?:src|href)=["']([^"']+)["']/g
    for (const match of html.matchAll(attributePattern)) {
      const rawUrl = match[1].replaceAll("&amp;", "&")
      let asset
      try {
        asset = new URL(rawUrl, self.location.origin)
      } catch {
        continue
      }
      if (asset.origin !== self.location.origin) continue
      const path = asset.pathname
      if (
        path.startsWith("/_next/static/") ||
        path.startsWith("/_next/image") ||
        /\.(?:avif|gif|ico|jpe?g|png|svg|webp|woff2?)$/i.test(path)
      ) {
        urls.add(asset.href)
      }
      if (urls.size >= 48) break
    }

    const assetCache = await caches.open(ASSETS_CACHE)
    const assetList = Array.from(urls)
    for (let i = 0; i < assetList.length; i += ASSET_PRECACHE_CONCURRENCY) {
      await Promise.all(assetList.slice(i, i + ASSET_PRECACHE_CONCURRENCY).map(async (assetUrl) => {
        if (await assetCache.match(assetUrl, { ignoreVary: true })) return
        try {
          const response = await fetch(assetUrl)
          if (response.ok) await assetCache.put(assetUrl, response)
        } catch {
          // The page HTML remains useful even if one optional asset is absent.
        }
      }))
    }
  } catch {
    // Asset discovery is best-effort; the route itself is already cached.
  }
}

async function precacheContent(manifest) {
  try {
    if (!manifest || !Array.isArray(manifest.urls)) {
      const manifestRes = await fetch("/api/precache-manifest")
      if (!manifestRes.ok) throw new Error(`manifest fetch failed: ${manifestRes.status}`)
      manifest = await manifestRes.json()
    }
    const { version } = manifest
    const urls = manifest.urls.filter((value) => {
      if (typeof value !== "string") return false
      try {
        const url = new URL(value, self.location.origin)
        return url.origin === self.location.origin && !isPrivatePage(url.pathname) && !url.pathname.startsWith("/api/")
      } catch {
        return false
      }
    })

    const pagesCache = await caches.open(PAGES_CACHE)

    let done = 0
    let failed = 0
    for (let i = 0; i < urls.length; i += PRECACHE_CONCURRENCY) {
      const batch = urls.slice(i, i + PRECACHE_CONCURRENCY)
      const results = await Promise.all(batch.map((url) => precacheOneUrl(pagesCache, url)))
      done += batch.length
      failed += results.filter((success) => !success).length
      notifyClients({ type: "PRECACHE_PROGRESS", done, total: urls.length })
    }

    if (failed > 0) {
      notifyClients({ type: "PRECACHE_ERROR", message: `Failed to cache ${failed} public pages` })
      return
    }
    notifyClients({ type: "PRECACHE_DONE", version })
  } catch (err) {
    notifyClients({ type: "PRECACHE_ERROR", message: String(err) })
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (request.method !== "GET") return

  const url = new URL(request.url)

  // Downloaded/opened media files - cache when requested for later offline use
  if (url.pathname.startsWith("/api/media/file/") || url.pathname.startsWith("/api/drive/file/")) {
    event.respondWith(cacheFirst(request, BOOKS_CACHE))
    return
  }

  // Reader verse payloads (translations / reciters) - network first so a
  // switched translation is fresh, replayed from cache when offline.
  if (url.pathname.startsWith("/api/quran/")) {
    event.respondWith(networkFirstJSON(request))
    return
  }

  // Hashed Next.js build assets - safe to cache indefinitely
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request, ASSETS_CACHE))
    return
  }

  // Images
  if (request.destination === "image") {
    event.respondWith(staleWhileRevalidate(request, ASSETS_CACHE))
    return
  }

  // Next.js App Router client navigations fetch RSC payloads. On a network
  // miss, ask the client to retry as a document navigation so it can use the
  // full-page cache (or show /offline) instead of leaving the app blank.
  if (request.headers.get("RSC") === "1") {
    event.respondWith(networkFirstRSC(request, event.clientId))
    return
  }

  // Page navigations (hard reload / typed URL) - try network, fall back to
  // last cached copy, then offline page
  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request))
    return
  }
})

// Reader data: network first (fresh translation/reciter), cache fallback so
// a previously viewed surah stays readable offline.
async function networkFirstJSON(request) {
  try {
    const response = await fetch(request)
    if (response && response.ok) {
      const cache = await caches.open(QURAN_CACHE)
      await cache.put(request, response.clone())
    }
    return response
  } catch (err) {
    const cached = await caches.match(request, { ignoreVary: true })
    if (cached) return cached
    return Response.json({ error: "Ukwa wa nje haupatikani" }, { status: 503 })
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request, { ignoreVary: true })
  if (cached) return cached
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch (err) {
    if (cached) return cached
    throw err
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request, { ignoreVary: true })
  const networkPromise = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone())
      return response
    })
    .catch(() => cached)
  return cached || networkPromise
}

function isPrivatePage(pathname) {
  // Profile HTML is only a static shell; its bookmarks hydrate from the
  // current device's IndexedDB after load. Never persist admin pages.
  return pathname === "/admin" || pathname.startsWith("/admin/")
}

async function networkFirstRSC(request, clientId) {
  try {
    return await fetch(request)
  } catch {
    const isPrefetch = request.headers.get("Next-Router-Prefetch") === "1"
    await notifyClient(clientId, isPrefetch
      ? { type: "OFFLINE_NETWORK_FAILURE" }
      : { type: "OFFLINE_RSC_MISS", url: request.url })
    return Response.error()
  }
}

async function networkFirstPage(request) {
  const cache = await caches.open(PAGES_CACHE)
  const url = new URL(request.url)
  const cacheable = !isPrivatePage(url.pathname)
  try {
    const response = await fetch(request)
    if (response.ok && cacheable) await cache.put(request.url, response.clone())
    return response
  } catch {
    let cached = cacheable ? await cache.match(request.url, { ignoreVary: true }) : null
    // Resume links add a client-only query flag, but the rendered surah page
    // itself is the same cached document. Keep search queries distinct.
    if (!cached && cacheable && url.search && url.pathname !== "/search") {
      url.search = ""
      cached = await cache.match(url.href, { ignoreVary: true })
    }
    if (cached) return cached
    const offline = await caches.match("/offline", { ignoreVary: true })
    return offline || Response.error()
  }
}
