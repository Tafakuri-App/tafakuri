import Link from "next/link"
import { type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

// Mockup "Gundua" tile tints — soft category colors on white cards.
const tones = {
  emerald: "bg-[#DDF0E7] text-[#0B5D4B]", // Qur'ani — mint
  amber: "bg-[#F7ECCF] text-[#9A7516]", // Hadith — sand
  rose: "bg-[#E3ECF6] text-[#3D6E9E]", // Dua — sky
  violet: "bg-[#F6E4DC] text-[#A05C3B]", // Adhkar — clay
  indigo: "bg-[#E8E2F3] text-[#66519B]", // Vitabu — lilac
  sky: "bg-[#DCEFEF] text-[#0B5D4B]", // Sauti — teal
  red: "bg-[#F9E1E6] text-[#A04A63]", // Video — rose
  teal: "bg-[#E4EBE5] text-[#11302A]", // Makala — grey-green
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
      className="group flex min-h-[128px] flex-col rounded-[18px] border border-[#DCE5DE] bg-white p-3.5 outline-none transition-transform duration-150 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring/50"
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
