"use client"

import { useEffect } from "react"

/**
 * iOS Safari only applies `:active` styles when a touch listener is attached
 * somewhere in the document. This one-time, no-op passive listener activates
 * the `tap` press-feedback utility (scale + dim while pressed) on touch screens.
 */
export function TouchActivation() {
  useEffect(() => {
    const activate = () => document.addEventListener("touchend", () => {}, { passive: true, once: true })
    document.addEventListener("touchstart", activate, { passive: true, once: true })
    return () => document.removeEventListener("touchstart", activate)
  }, [])
  return null
}
