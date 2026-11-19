"use client"

import { useEffect } from "react"

function sameOriginLink(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null
  const link = target.closest("a[href]")
  if (!(link instanceof HTMLAnchorElement)) return null
  if (link.hasAttribute("download") || (link.target && link.target !== "_self")) return null

  try {
    return new URL(link.href).origin === window.location.origin ? link : null
  } catch {
    return null
  }
}

function getLocalUrl(value: string): URL | null {
  try {
    const url = new URL(value, window.location.origin)
    if (url.origin !== window.location.origin) return null
    url.searchParams.delete("_rsc")
    url.hash = ""
    return url
  } catch {
    return null
  }
}

/** Convert offline App Router clicks into document navigations for SW fallback. */
export function OfflineNavigationGuard() {
  useEffect(() => {
    let networkUnavailable = !navigator.onLine

    const handleClick = (event: MouseEvent) => {
      if ((!networkUnavailable && navigator.onLine) || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = sameOriginLink(event.target)
      if (!link) return

      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
      window.location.assign(link.href)
    }

    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data?.type === "OFFLINE_NETWORK_FAILURE") {
        networkUnavailable = true
        return
      }
      if (event.data?.type !== "OFFLINE_RSC_MISS" || typeof event.data.url !== "string") return
      networkUnavailable = true
      const url = getLocalUrl(event.data.url)
      if (url) window.location.assign(url.href)
    }

    const handleOffline = () => {
      networkUnavailable = true
    }
    const handleOnline = () => {
      networkUnavailable = false
    }

    document.addEventListener("click", handleClick, true)
    window.addEventListener("offline", handleOffline)
    window.addEventListener("online", handleOnline)
    navigator.serviceWorker?.addEventListener("message", handleServiceWorkerMessage)
    return () => {
      document.removeEventListener("click", handleClick, true)
      window.removeEventListener("offline", handleOffline)
      window.removeEventListener("online", handleOnline)
      navigator.serviceWorker?.removeEventListener("message", handleServiceWorkerMessage)
    }
  }, [])

  return null
}
