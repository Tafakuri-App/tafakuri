"use client"

import { useEffect } from "react"

const PAGE_VERSION_KEY = "tafakuri_page_cache_version"

/**
 * Refreshes public page and asset caches when their manifest changes, and
 * keeps core Qur'an/Hadith/Dua/Adhkar data in IndexedDB for structured reads.
 * Both operations are best-effort and retry on a later online visit.
 */
export function ContentPrecache() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    let active = true

    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "PRECACHE_DONE" && typeof event.data.version !== "undefined") {
        localStorage.setItem(PAGE_VERSION_KEY, String(event.data.version))
        // Ask the browser to exempt this origin from automatic storage
        // eviction so the offline bundle and IndexedDB data survive.
        void navigator.storage?.persist?.()
      }
    }

    async function checkAndPrecache() {
      try {
        const manifestResponse = await fetch("/api/precache-manifest")
        if (!manifestResponse.ok || !active) return
        const manifest = await manifestResponse.json()

        // syncCoreContent checks its own database version, so this is cheap
        // when core text content is already current.
        void import("@/lib/offline/sync").then(({ syncCoreContent }) => syncCoreContent())

        // A service-worker cache-version bump (e.g. after a rebrand) deletes
        // the pages cache even when the content manifest is unchanged, so
        // also treat a missing pages cache as stale.
        const cacheKeys = await caches.keys()
        const hasPagesCache = cacheKeys.some((key) => key.startsWith("tafakuri-pages-"))
        const stale = !hasPagesCache || localStorage.getItem(PAGE_VERSION_KEY) !== String(manifest.version)
        if (!stale) return

        const registration = await navigator.serviceWorker.ready
        if (!active || !registration.active) return
        registration.active.postMessage({ type: "PRECACHE_CONTENT", manifest })
      } catch {
        // Offline, or SW not ready yet - skip silently, retried on next load.
      }
    }

    navigator.serviceWorker.addEventListener("message", handleMessage)
    // Delay so this background sweep never competes with whatever the user
    // is doing in the first moments after opening the app (e.g. reading or
    // downloading a book) for a connection slot.
    const timer = setTimeout(checkAndPrecache, 5000)

    return () => {
      active = false
      clearTimeout(timer)
      navigator.serviceWorker.removeEventListener("message", handleMessage)
    }
  }, [])

  return null
}
