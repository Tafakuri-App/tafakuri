// Mus'haf page paper colours (settings sheet ".sg", mockup 16) shared by the
// Mus'haf panels and the full-screen focus mode (mockups 14/15, ".im.night").

export type PageColor = "pembe" | "nyeupe" | "sepia" | "usiku"

export interface PagePalette {
  /** Page background. */
  bg: string
  /** Ayah text colour. */
  ink: string
  /** Header, page number and ayah-marker text colour. */
  accent: string
  /** Circular ayah-marker background. */
  markerBg: string
  /** Basmala banner gradient stops (from, via, to). */
  banner: [string, string, string]
  /** Frame border colour (gold double-border effect). */
  border: string
  /** Inset ring colour of the double border. */
  inset: string
  /** Softer ring/divider colour inside the frame. */
  ring: string
  /** Basmala banner text colour. */
  bannerInk: string
  /** Active-ayah highlight background. */
  highlight: string
  /** Ayah hover tint. */
  hover: string
}

export const PAGE_COLORS: { value: PageColor; label: string; swatch: string }[] = [
  { value: "pembe", label: "Pembe", swatch: "#FBF7EA" },
  { value: "nyeupe", label: "Nyeupe", swatch: "#FFFFFF" },
  { value: "sepia", label: "Sepia", swatch: "#EFE0C4" },
  { value: "usiku", label: "Usiku", swatch: "#07211B" },
]

const PALETTES: Record<PageColor, PagePalette> = {
  pembe: {
    bg: "#FBF7EA",
    ink: "#10261F",
    accent: "#7A5C16",
    markerBg: "#FBF7EA",
    banner: ["#F3E7C6", "#FBF7EA", "#F3E7C6"],
    border: "#C8A04A",
    inset: "#FBF7EA",
    ring: "rgba(200,160,74,0.45)",
    bannerInk: "#052E27",
    highlight: "rgba(200,160,74,0.32)",
    hover: "rgba(200,160,74,0.12)",
  },
  nyeupe: {
    bg: "#FFFFFF",
    ink: "#10261F",
    accent: "#7A5C16",
    markerBg: "#FFFFFF",
    banner: ["#F7F2E4", "#FFFFFF", "#F7F2E4"],
    border: "#C8A04A",
    inset: "#FFFFFF",
    ring: "rgba(200,160,74,0.45)",
    bannerInk: "#052E27",
    highlight: "rgba(200,160,74,0.28)",
    hover: "rgba(200,160,74,0.10)",
  },
  sepia: {
    bg: "#EFE0C4",
    ink: "#3A2E15",
    accent: "#7A5C16",
    markerBg: "#EFE0C4",
    banner: ["#E4D2AC", "#F5EAD2", "#E4D2AC"],
    border: "#B38A35",
    inset: "#EFE0C4",
    ring: "rgba(179,138,53,0.45)",
    bannerInk: "#2E2410",
    highlight: "rgba(179,138,53,0.30)",
    hover: "rgba(179,138,53,0.14)",
  },
  usiku: {
    bg: "#07211B",
    ink: "#F3E7C6",
    accent: "#E4C375",
    markerBg: "#07211B",
    banner: ["#0C3A30", "#124A3D", "#0C3A30"],
    border: "rgba(200,160,74,0.7)",
    inset: "#07211B",
    ring: "rgba(200,160,74,0.3)",
    bannerInk: "#F3E7C6",
    highlight: "rgba(200,160,74,0.30)",
    hover: "rgba(200,160,74,0.14)",
  },
}

export function pagePalette(color: PageColor): PagePalette {
  return PALETTES[color]
}
