// Article PDF export.
//
// jsPDF's standard fonts (Helvetica) only encode WinAnsi (cp1252): Arabic
// letters, emoji and the ﷺ ligature (U+FDFA) come out as broken glyphs.
// Instead of shipping an Arabic font + emoji font, body content is laid out
// and drawn onto canvases — the browser performs shaping, bidi and colour
// emoji rendering exactly like the article page — and each canvas page is
// embedded as a PNG image. Header/footer/meta stay as real (selectable)
// PDF text and pass through a WinAnsi sanitizer.

import type { jsPDF } from "jspdf"

export interface ArticlePdfInput {
  title: string
  /** Body paragraphs (already split on blank lines). */
  paragraphs: string[]
  categories: string[]
  author: string
  /** Pre-formatted Swahili date label. */
  dateLabel: string
  /** Logo as a data URL; rendered top-left when provided. */
  logoDataUrl?: string | null
}

const MARGIN = 50
const FOOTER_HEIGHT = 40
/** Canvas pixels per PDF point for rasterized body pages (~2x, crisp on print). */
const RASTER = 2
const BODY_WIDTH_PX = 1000
const BODY_FONT_PX = 22
const BODY_LINE_HEIGHT = 1.75
const PARA_GAP_FACTOR = 0.6

type FlowItem = { kind: "line"; text: string } | { kind: "gap"; height: number }

/**
 * Normalizes typography to ASCII equivalents and drops anything outside the
 * WinAnsi repertoire so jsPDF's standard fonts never mangle the string.
 */
export function winAnsiSafe(text: string): string {
  return text
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2015]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u2023\u25CF]/g, "-")
    .replace(/\u00A0/g, " ")
    // Keep printable ASCII + Latin-1 supplement (both safe in WinAnsi);
    // strip Arabic, emoji, ﷺ, CJK, …
    .replace(/[^\u0020-\u007E\u00A0-\u00FF]/g, "")
    .replace(/-{2,}/g, "-")
    .trim()
}

function loadImageAsDataUrl(src: string): Promise<string> {
  return fetch(src)
    .then((res) => res.blob())
    .then(
      (blob) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result as string)
          reader.onerror = reject
          reader.readAsDataURL(blob)
        }),
    )
}

/** Resolves the article body font from the live page (falls back to system UI). */
function resolveBodyFont(): string {
  if (typeof document === "undefined") return "system-ui, sans-serif"
  const probe = document.querySelector<HTMLElement>(".prose p")
  const family = probe ? getComputedStyle(probe).fontFamily : ""
  return family || "system-ui, sans-serif"
}

/** Greedy word wrap; hard-splits pathological single words that exceed `maxWidth`. */
function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  const pushWord = (word: string, current: string): string => {
    if (ctx.measureText(word).width <= maxWidth) return current ? `${current} ${word}` : word
    // Word alone is too wide — flush current, then split the word by chars.
    if (current) {
      lines.push(current)
    }
    let chunk = ""
    for (const ch of word) {
      if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
        lines.push(chunk)
        chunk = ch
      } else {
        chunk += ch
      }
    }
    return chunk
  }

  let current = ""
  for (const word of text.split(/\s+/).filter(Boolean)) {
    current = pushWord(word, current)
  }
  if (current) lines.push(current)
  return lines.length > 0 ? lines : [""]
}

/** Builds the linear flow of text lines + paragraph gaps for the body. */
function layoutFlow(paragraphs: string[], font: string): { flow: FlowItem[]; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas")
  canvas.width = BODY_WIDTH_PX
  canvas.height = 10
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("canvas 2d context unavailable")
  ctx.font = font
  ctx.direction = "ltr"

  const gap = Math.round(BODY_FONT_PX * PARA_GAP_FACTOR)
  const flow: FlowItem[] = []
  for (const raw of paragraphs) {
    const text = raw.trim()
    if (!text) continue
    if (flow.length > 0) flow.push({ kind: "gap", height: gap })
    for (const line of wrapLines(ctx, text, BODY_WIDTH_PX)) {
      flow.push({ kind: "line", text: line })
    }
  }
  return { flow, ctx }
}

/**
 * Rasterizes body flow onto page canvases and embeds them into `doc`.
 * `firstTop` is the y where the body starts on page 1 (below the header);
 * later pages start at `MARGIN`. All pages end above the footer rule.
 */
function drawBody(doc: jsPDF, flow: FlowItem[], ctx: CanvasRenderingContext2D, firstTop: number): void {
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const contentWidth = pageWidth - MARGIN * 2
  const bottom = pageHeight - FOOTER_HEIGHT - MARGIN
  const pxPerPt = BODY_WIDTH_PX / contentWidth
  const lineHeight = Math.round(BODY_FONT_PX * BODY_LINE_HEIGHT)

  ctx.font = `${BODY_FONT_PX}px ${resolveBodyFont()}`
  ctx.textBaseline = "top"

  let top = firstTop
  let capacity = Math.floor((bottom - top) * pxPerPt)
  let used = 0
  let canvas = document.createElement("canvas")
  canvas.width = BODY_WIDTH_PX
  canvas.height = Math.max(capacity, lineHeight)
  let cctx = canvas.getContext("2d")
  if (!cctx) throw new Error("canvas 2d context unavailable")
  cctx.fillStyle = "#ffffff"
  cctx.fillRect(0, 0, canvas.width, canvas.height)
  cctx.font = ctx.font
  cctx.direction = "ltr"
  cctx.textBaseline = "top"
  cctx.fillStyle = "#1a1a1a"

  const flush = () => {
    if (used === 0) return
    doc.addImage(canvas.toDataURL("image/png"), "PNG", MARGIN, top, contentWidth, canvas.height / pxPerPt)
    top = MARGIN
    capacity = Math.floor((bottom - top) * pxPerPt)
    used = 0
    canvas = document.createElement("canvas")
    canvas.width = BODY_WIDTH_PX
    canvas.height = Math.max(capacity, lineHeight)
    cctx = canvas.getContext("2d")
    if (!cctx) throw new Error("canvas 2d context unavailable")
    cctx.fillStyle = "#ffffff"
    cctx.fillRect(0, 0, canvas.width, canvas.height)
    cctx.font = ctx.font
    cctx.direction = "ltr"
    cctx.textBaseline = "top"
    cctx.fillStyle = "#1a1a1a"
  }

  for (const item of flow) {
    const height = item.kind === "line" ? lineHeight : item.height
    if (used + height > capacity) {
      flush()
    }
    if (item.kind === "line") {
      cctx.fillText(item.text, 0, used)
    }
    used += height
  }
  flush()
}

/** Generates the full article PDF (header, rasterized body, footer). */
export async function generateArticlePdf(input: ArticlePdfInput): Promise<jsPDF> {
  const { jsPDF } = await import("jspdf")
  // compress: Flate-compresses streams — the rasterized body pages are raw
  // RGB otherwise and balloon to multiple MB.
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = MARGIN
  const footerHeight = FOOTER_HEIGHT
  let y = margin

  // ---- Header (page 1): real PDF text, WinAnsi-safe ----
  if (input.logoDataUrl) {
    try {
      doc.addImage(input.logoDataUrl, "PNG", margin, y, 40, 40)
    } catch {
      // logo optional
    }
  }
  doc.setFont("helvetica", "bold")
  doc.setFontSize(16)
  doc.text("Tafakuri", margin + 50, y + 25)
  y += 60

  doc.setFontSize(10)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(120)
  doc.text(winAnsiSafe(input.categories.join(", ").toUpperCase()), margin, y)
  y += 22

  doc.setTextColor(20)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(20)
  const titleLines = doc.splitTextToSize(winAnsiSafe(input.title), pageWidth - margin * 2)
  for (const line of titleLines) {
    doc.text(line, margin, y)
    y += 26
  }
  y += 4

  doc.setFont("helvetica", "normal")
  doc.setFontSize(10)
  doc.setTextColor(120)
  doc.text(winAnsiSafe(`${input.author}  •  ${input.dateLabel}`), margin, y)
  y += 24

  doc.setDrawColor(220)
  doc.line(margin, y, pageWidth - margin, y)
  y += 24

  // ---- Body: canvas-rasterized (Arabic/emoji shaped by the browser) ----
  const { flow, ctx } = layoutFlow(input.paragraphs, `${BODY_FONT_PX}px ${resolveBodyFont()}`)
  drawBody(doc, flow, ctx, y)

  // ---- Footer on every page ----
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setDrawColor(220)
    doc.line(margin, pageHeight - footerHeight + 5, pageWidth - margin, pageHeight - footerHeight + 5)
    doc.setFontSize(9)
    doc.setTextColor(140)
    doc.text(winAnsiSafe("Tafakuri - Maarifa ya Kiislamu kwa Kiswahili"), margin, pageHeight - footerHeight + 22)
    doc.text(`Uk. ${i} / ${pageCount}`, pageWidth - margin, pageHeight - footerHeight + 22, { align: "right" })
  }

  return doc
}

export { loadImageAsDataUrl }
