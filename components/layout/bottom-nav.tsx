"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { BookOpen, HandHeart, Home, MoreHorizontal, Scroll } from "lucide-react"
import { cn } from "@/lib/utils"
import { ZERO_PRAYER_OFFSETS, type PrayerOffsets } from "@/lib/utils/prayer-times"
import { MobileNav } from "./mobile-nav"

// Mockup palette (Tafakuri UI Pack): Usiku bar, Dhahabu gold, Usiku icon
// on gold. Regular tabs show a small gold tab above the active icon and
// a white label; the center Qur'ani tab is a raised gold mihrab arch.
const USIKU = "#052E27"
const IDLE = "text-[#8FB1A6]"
const GOLD = "#C8A04A"

const sideTabs = [
  { href: "/", label: "Nyumbani", icon: Home },
  { href: "/dua", label: "Dua", icon: HandHeart },
  { href: "/hadith", label: "Hadith", icon: Scroll },
]

/** Regular tab body; route loading is handled by the branded global loader. */
function TabBody({
  active,
  label,
  Icon,
}: {
  active: boolean
  label: string
  Icon: (typeof sideTabs)[number]["icon"]
}) {
  return (
    <>
      <span className="relative flex h-6 w-10 items-center justify-center">
        {active && (
          <span
            aria-hidden="true"
            className="absolute -top-2.5 h-1 w-[22px] rounded-b-[4px]"
            style={{ background: GOLD }}
          />
        )}
        <Icon
          className={cn("h-[21px] w-[21px] transition-colors duration-200", active ? "" : IDLE)}
          style={active ? { color: GOLD } : undefined}
          strokeWidth={active ? 2.25 : 1.9}
        />
      </span>
      <span
        className={cn("text-[10.5px] font-semibold leading-none transition-colors duration-200", active ? "text-white" : IDLE)}
      >
        {label}
      </span>
    </>
  )
}

/** Center Qur'ani tab: raised gold mihrab arch above the bar. */
function QuranTabBody({ active }: { active: boolean }) {
  return (
    <>
      <span
        className={cn(
          "grid h-[68px] w-[58px] place-items-center rounded-[29px_29px_16px_16px]",
          "border-4 shadow-[0_8px_16px_rgba(5,46,39,0.35)] transition-transform duration-150",
        )}
        style={{ background: GOLD, borderColor: "var(--background)" }}
      >
        <BookOpen className="h-6 w-6" style={{ color: USIKU }} strokeWidth={2.2} />
      </span>
      <span
        className={cn("mt-0.5 text-[10.5px] font-semibold leading-none", active ? "" : IDLE)}
        style={active ? { color: GOLD } : undefined}
      >
        Qur&apos;ani
      </span>
    </>
  )
}

export function BottomNav({ prayerOffsets = ZERO_PRAYER_OFFSETS }: { prayerOffsets?: PrayerOffsets }) {
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)

  const isTabActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href)
  const quranActive = isTabActive("/quran")
  const moreActive = ![...sideTabs, { href: "/quran" }].some((t) => isTabActive(t.href))
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/")

  if (isAdminPage) return null

  return (
    <>
      {/* Reuses the full categorized drawer for the non-primary destinations. */}
      <MobileNav open={moreOpen} onOpenChange={setMoreOpen} hideTrigger prayerOffsets={prayerOffsets} />

      {/* Floating night-green bar — mockup: left/right 12px, bottom 14px,
          66px tall, radius 26, gold border, deep shadow. */}
      <nav
        aria-label="Menyu kuu"
        className="fixed inset-x-3 z-50 flex h-[66px] items-center justify-around rounded-[26px] border shadow-[0_12px_30px_rgba(5,46,39,0.4)] lg:hidden"
        style={{
          background: USIKU,
          borderColor: "rgba(200,160,74,0.35)",
          bottom: "calc(14px + env(safe-area-inset-bottom, 0px))",
        }}
      >
        {sideTabs.slice(0, 2).map((tab) => (
          <NavTab key={tab.href} tab={tab} active={isTabActive(tab.href)} pathname={pathname} />
        ))}

        {/* Raised Qur'ani arch (center). */}
        <Link
          href="/quran"
          aria-current={quranActive ? "page" : undefined}
          className="-mt-[34px] flex min-h-11 w-[64px] touch-manipulation flex-col items-center gap-1 rounded-lg outline-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-[#C8A04A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#052E27] active:scale-90"
        >
          <QuranTabBody active={quranActive} />
        </Link>

        <NavTab tab={sideTabs[2]} active={isTabActive(sideTabs[2].href)} pathname={pathname} />

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          className="flex min-h-11 w-[58px] touch-manipulation flex-col items-center justify-center gap-1 rounded-lg outline-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-[#C8A04A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#052E27] active:scale-90"
        >
          <span className="relative flex h-6 w-10 items-center justify-center">
            {moreActive && (
              <span
                aria-hidden="true"
                className="absolute -top-2.5 h-1 w-[22px] rounded-b-[4px]"
                style={{ background: GOLD }}
              />
            )}
            <MoreHorizontal
              className={cn("h-[21px] w-[21px] transition-colors duration-200", moreActive ? "" : IDLE)}
              style={moreActive ? { color: GOLD } : undefined}
              strokeWidth={moreActive ? 2.25 : 1.9}
            />
          </span>
          <span
            className={cn("text-[10.5px] font-semibold leading-none transition-colors duration-200", moreActive ? "text-white" : IDLE)}
          >
            Zaidi
          </span>
        </button>
      </nav>
    </>
  )
}

function NavTab({
  tab,
  active,
}: {
  tab: (typeof sideTabs)[number]
  active: boolean
  pathname?: string
}) {
  return (
    <Link
      href={tab.href}
      aria-current={active ? "page" : undefined}
      className="flex min-h-11 w-[58px] touch-manipulation flex-col items-center justify-center gap-1 rounded-lg outline-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-[#C8A04A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#052E27] active:scale-90"
    >
      <TabBody active={active} label={tab.label} Icon={tab.icon} />
    </Link>
  )
}
