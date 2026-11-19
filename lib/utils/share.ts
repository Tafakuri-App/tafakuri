export async function shareContent(title: string, text: string): Promise<boolean> {
  if (navigator.share) {
    try {
      await navigator.share({ title, text })
      return true
    } catch (error) {
      console.log("[v0] Share cancelled or failed", error)
      return false
    }
  }
  return false
}

export type ShareContentResult = "shared" | "copied" | "cancelled" | "failed"

/** Share text where supported; otherwise copy the actual content as a useful fallback. */
export async function shareContentWithFallback(title: string, text: string): Promise<ShareContentResult> {
  if (typeof navigator === "undefined") return "failed"

  if (navigator.share) {
    try {
      await navigator.share({ title, text })
      return "shared"
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled"
      console.warn("[share] Native share failed; trying clipboard fallback", error)
    }
  }

  return (await copyToClipboard(text)) ? "copied" : "failed"
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (error) {
    console.log("[v0] Copy failed", error)
    return false
  }
}

export type ShareResult = "shared" | "copied" | "failed"

/**
 * Share via the Web Share API when available; otherwise copy the link to the clipboard.
 * User-cancelled shares return "failed" without copying.
 */
export async function shareOrCopy(title: string, text: string, url?: string): Promise<ShareResult> {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title, text, ...(url ? { url } : {}) })
      return "shared"
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "failed"
      console.log("[v0] Share failed, falling back to clipboard", error)
    }
  }
  const fallbackUrl = url ?? (typeof window !== "undefined" ? window.location.href : "")
  const copied = await copyToClipboard(fallbackUrl)
  return copied ? "copied" : "failed"
}
