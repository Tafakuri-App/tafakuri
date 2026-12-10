"use client"

// One module-level <video> element that is never destroyed: detail pages
// "claim" it into their player container while mounted, and on navigation
// away it is parked on <body> so playback — and any active Picture-in-
// Picture window — survives. This mirrors lib/sauti/playback-store.ts.

export interface VideoSource {
  id: string
  fileUrl?: string
  poster?: string
}

interface VideoClaim {
  container: HTMLElement
  source: VideoSource
  className: string
}

// Invisible parking spot while no video page is mounted (keeps the element
// connected to the document, which PiP requires).
const HOLDER_STYLE = "position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:-1;"

let element: HTMLVideoElement | null = null
let claims: VideoClaim[] = []
let pendingRelease: ReturnType<typeof setTimeout> | null = null
let breakpointWatcherStarted = false

function isVisible(node: HTMLElement): boolean {
  return node.getClientRects().length > 0
}

function ensureEngine(): HTMLVideoElement | null {
  if (typeof window === "undefined") return null
  if (!element) {
    const video = document.createElement("video")
    video.playsInline = true
    video.controls = true
    video.preload = "metadata"
    video.style.cssText = HOLDER_STYLE
    document.body.appendChild(video)
    element = video
  }
  return element
}

function loadSource(video: HTMLVideoElement, source: VideoSource) {
  // Same source → keep position; a new source resets playback via src.
  if (video.dataset.sourceId === source.id) return
  video.dataset.sourceId = source.id
  if (source.fileUrl) video.src = source.fileUrl
  video.poster = source.poster ?? ""
}

function park(video: HTMLVideoElement) {
  if (video.parentElement !== document.body) document.body.appendChild(video)
  video.className = ""
  video.style.cssText = HOLDER_STYLE
  // The 1x1 holder is invisible — keep it out of the tab order and off
  // screen readers so nobody lands on unlabelled, off-screen controls.
  video.setAttribute("tabindex", "-1")
  video.setAttribute("aria-hidden", "true")
}

/** Moves the shared element into the first *visible* claimant's container. */
function syncClaims() {
  const video = element
  if (!video) return
  const target = claims.find((claim) => isVisible(claim.container))
  if (!target) {
    park(video)
    return
  }
  loadSource(video, target.source)
  video.className = target.className
  video.style.cssText = ""
  video.removeAttribute("tabindex")
  video.removeAttribute("aria-hidden")
  if (video.parentElement !== target.container) target.container.appendChild(video)
}

// The mobile and desktop players are both mounted (CSS-toggled); follow the
// lg breakpoint so the element always lives in whichever one is on screen.
function watchBreakpoint() {
  if (breakpointWatcherStarted || typeof window === "undefined") return
  breakpointWatcherStarted = true
  const mql = window.matchMedia("(min-width: 1024px)")
  const onChange = () => syncClaims()
  if (typeof mql.addEventListener === "function") mql.addEventListener("change", onChange)
  else mql.addListener(onChange)
}

/**
 * Claims the shared video element for `container` (call from a mount
 * effect). Returns the element for fullscreen/PiP controls, or null on
 * the server.
 */
export function claimVideo(container: HTMLElement, source: VideoSource, className: string): HTMLVideoElement | null {
  if (typeof window === "undefined") return null
  if (pendingRelease) {
    clearTimeout(pendingRelease)
    pendingRelease = null
  }
  claims = claims.filter((claim) => claim.container !== container)
  claims.push({ container, source, className })
  const video = ensureEngine()
  if (!video) return null
  syncClaims()
  watchBreakpoint()
  return video
}

/**
 * Releases `container` (call from effect cleanup). After a short grace
 * period — so a same-tick re-claim (route A → route B) cancels it — the
 * element is parked on <body>; a still-playing video then tries to float
 * into Picture-in-Picture, and only pauses if PiP is unavailable.
 */
export function releaseVideo(container: HTMLElement): void {
  claims = claims.filter((claim) => claim.container !== container)
  if (typeof window === "undefined") return
  const video = element
  if (!video || video.parentElement !== container) return

  if (pendingRelease) clearTimeout(pendingRelease)
  pendingRelease = setTimeout(() => {
    pendingRelease = null
    // Another mounted player took over meanwhile (e.g. breakpoint change).
    if (claims.some((claim) => isVisible(claim.container))) {
      syncClaims()
      return
    }
    park(video)
    if (video.paused || document.pictureInPictureElement === video) return
    const request = typeof video.requestPictureInPicture === "function" ? video.requestPictureInPicture() : Promise.reject()
    request.catch(() => {
      // No PiP: don't leave audio playing with no visible control.
      if (document.pictureInPictureElement !== video) video.pause()
    })
  }, 150)
}
