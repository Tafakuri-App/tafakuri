import Link from "next/link"
import { type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

// Mockup "Gundua" tile tints — soft category colors on white cards.
const tones = {
  emerald: "bg-[var(--m-mint)] text-[var(--m-emerald)]", // Qur'ani — mint
  amber: "bg-[var(--m-sand)] text-[var(--m-amber)]", // Hadith — sand
  rose: "bg-[var(--m-skychip)] text-[var(--m-sky)]", // Dua — sky
  violet: "bg-[var(--m-claychip)] text-[var(--m-clay)]", // Adhkar — clay
  indigo: "bg-[var(--m-lilacchip)] text-[var(--m-lilac)]", // Vitabu — lilac
  sky: "bg-[var(--m-tealchip)] text-[var(--m-emerald)]", // Sauti — teal
  red: "bg-[var(--m-rosechip)] text-[var(--m-rose)]", // Video — rose
  teal: "bg-[var(--m-greygreen)] text-[var(--m-wino)]", // Makala — grey-green
} as const

export type QuickTileTone = keyof typeof tones

interface QuickTileProps {
  title: string
  description: string
  icon: LucideIcon
  href: string
  tone: QuickTileTone
}

/**
 * Mockup "Gundua" tile: a white bordered card with a tinted 44px icon
 * square, bold title and a one-line description. Laid out in a 2-column
 * grid on phones (see the home page).
 */
export function QuickTile({ title, description, icon: Icon, href, tone }: QuickTileProps) {
  return (
    <Link
      href={href}
      className="group flex min-h-[128px] flex-col rounded-[18px] border border-[var(--m-line)] bg-[var(--m-surface)] p-3.5 outline-none transition-transform duration-150 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <span
        className={cn(
          "flex h-11 w-11 items-center justify-center rounded-[14px]",
          tones[tone],
        )}
      >
        <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
      </span>
      <span className="mt-2.5 text-[15px] font-bold leading-tight text-foreground">
        {title}
      </span>
      <span className="mt-0.5 text-xs leading-snug text-muted-foreground">
        {description}
      </span>
    </Link>
  )
}
