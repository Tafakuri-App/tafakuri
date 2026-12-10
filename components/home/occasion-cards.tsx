import Link from "next/link"
import { CalendarDays, Moon, Star, type LucideIcon } from "lucide-react"
import type { OccasionCardData, OccasionCardIcon } from "@/lib/utils/upcoming-occasions"

const ICONS: Record<OccasionCardIcon, LucideIcon> = {
  star: Star,
  moon: Moon,
  calendar: CalendarDays,
}

const HEADER_GRADIENTS = {
  active: "linear-gradient(125deg,#D8B25C,#5E9A6B 58%,#0B5D4B)",
  upcoming: "linear-gradient(135deg,#0B3B5A,#052E27)",
} as const

function OccasionCard({ card }: { card: OccasionCardData }) {
  const Icon = ICONS[card.icon]
  const body = (
    <>
      <span
        className="star-pattern relative flex items-center justify-between gap-2 p-3"
        style={{ background: HEADER_GRADIENTS[card.active ? "active" : "upcoming"] }}
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15">
          <Icon aria-hidden="true" className="h-4.5 w-4.5 text-white" />
        </span>
        <span
          className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold ${card.active ? "bg-[#052E27]/85 text-[#F3E7C6]" : "bg-white/90 text-[#052E27]"}`}
        >
          {card.badge}
        </span>
      </span>
      <span className="block p-3">
        <span className="font-fraunces block line-clamp-1 text-[15px] font-bold">{card.title}</span>
        <span className="mt-0.5 block line-clamp-1 text-[11.5px] text-muted-foreground">{card.hijri}</span>
        {card.note && <span className="mt-1.5 block line-clamp-2 text-[12px] font-semibold leading-snug text-primary">{card.note}</span>}
      </span>
    </>
  )

  const className = `w-[212px] shrink-0 snap-start overflow-hidden rounded-[18px] border bg-[var(--m-surface)] outline-none transition-transform active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring ${
    card.active ? "border-[#C8A04A]/60 shadow-[0_8px_20px_rgba(5,46,39,0.12)]" : "border-border"
  }`

  return card.href ? (
    <Link href={card.href} aria-label={`${card.title} — ${card.badge}`} className={className}>
      {body}
    </Link>
  ) : (
    <article aria-label={`${card.title} — ${card.badge}`} className={className}>
      {body}
    </article>
  )
}

/**
 * Mobile "Matukio Maalum" section: a horizontally scrollable row of event
 * cards (Ijumaa, Ramadhani day-count, Eid countdowns, admin occasions)
 * with Hijri dates. Renders nothing when the list is empty.
 */
export function OccasionCards({ cards }: { cards: OccasionCardData[] }) {
  if (cards.length === 0) return null

  return (
    <section aria-label="Matukio Maalum" className="mt-8">
      <div className="flex items-baseline justify-between">
        <h2 className="font-fraunces text-[21px] font-bold">Matukio Maalum</h2>
      </div>
      <div className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {cards.map((card) => (
          <OccasionCard key={card.id} card={card} />
        ))}
      </div>
    </section>
  )
}
