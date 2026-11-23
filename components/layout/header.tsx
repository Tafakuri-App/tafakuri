"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { BookOpen, ChevronDown, Clock, FileText, Headphones, Home, Library, LogIn, LogOut, Moon, Scroll, Search, Sparkles, Sun, User, HandHeart, Settings2, Video } from "lucide-react"
import { cn } from "@/lib/utils"
import { useNextPrayer } from "@/hooks/use-next-prayer"
import { useUser } from "@/hooks/use-user"
import { signOut } from "@/app/auth/actions"
import { markThemeManual } from "@/components/auto-theme"
import { ZERO_PRAYER_OFFSETS, type PrayerOffsets } from "@/lib/utils/prayer-times"
import { PrayerTimesDropdown } from "@/components/layout/prayer-times-panel"

const navItems = [
  { href: "/", label: "Nyumbani", icon: Home },
  { href: "/quran", label: "Qur'ani", icon: BookOpen },
  { href: "/hadith", label: "Hadith", icon: Scroll },
  { href: "/dua", label: "Dua", icon: HandHeart },
  { href: "/adhkar", label: "Adhkar", icon: Sparkles },
  { href: "/vitabu", label: "Vitabu", icon: Library },
  { href: "/profile", label: "Alama", icon: User },
]

const moreNavItems = [
  { href: "/sauti", label: "Sauti", icon: Headphones },
  { href: "/video", label: "Video", icon: Video },
  { href: "/articles", label: "Makala", icon: FileText },
]

export function Header({ prayerOffsets = ZERO_PRAYER_OFFSETS }: { prayerOffsets?: PrayerOffsets }) {
  const pathname = usePathname()
  const nextPrayer = useNextPrayer(prayerOffsets)
  const { resolvedTheme, setTheme } = useTheme()
  const { user, loading: userLoading } = useUser()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  // Dropdown state is keyed to the pathname: navigating away closes it
  // without needing an effect (render-time derivation).
  const [prayerOpenPath, setPrayerOpenPath] = useState<string | null>(null)
  const prayerOpen = prayerOpenPath === pathname
  const showLogin = mounted && !userLoading && !user
  const showLogout = mounted && !userLoading && !!user
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/")

  if (isAdminPage) return null

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 pt-safe backdrop-blur supports-[backdrop-filter]:bg-background/60 max-lg:border-b-0 max-lg:bg-[#052E27]">
      {/* ============ Mobile top bar (mockup .top) ============
          Night-green bar: gold-bordered logo, Fraunces brand + tagline,
          next-prayer pill (name + time). Desktop keeps the old bar. */}
      <div className="bg-[#052E27] pb-2.5 pt-3 text-white lg:hidden">
        <div className="mx-auto flex w-full max-w-md items-center gap-2.5 px-4">
          <Link href="/" className="shrink-0" aria-label="Tafakuri">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[12px] border-[1.5px] border-[#C8A04A] bg-white/5">
              <Image src="/tafakuri-ui-pack/assets/tafakuri-logo-icon.png" alt="Tafakuri" width={40} height={40} className="h-full w-full object-contain" priority />
            </div>
          </Link>
          <div className="min-w-0 flex-1 leading-tight">
            <span className="font-fraunces block text-[19px] font-bold">Tafakuri</span>
            <span className="block truncate text-[11px] text-[#A9C9BF]">Maarifa ya Kiislamu kwa Kiswahili</span>
          </div>
          {nextPrayer && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setPrayerOpenPath(prayerOpen ? null : pathname)}
                aria-expanded={prayerOpen}
                aria-haspopup="dialog"
                aria-label={`Sala inayofuata: ${nextPrayer.label}. Bonyeza kuona sala zote za leo`}
                className="flex items-center gap-1.5 rounded-[14px] border border-[#C8A04A]/45 bg-white/[0.08] px-2.5 py-1 pl-2"
              >
                <Clock className="h-5 w-5 text-[#C8A04A]" strokeWidth={2} />
                <span className="leading-[1.2]">
                  <small className="block text-[10px] text-[#A9C9BF]">{nextPrayer.label}</small>
                  <b className="font-fraunces block text-[15px] font-bold text-[#F3E7C6]">
                    {nextPrayer.time.toLocaleTimeString("sw-TZ", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                      timeZone: "Africa/Dar_es_Salaam",
                    })}
                  </b>
                </span>
                <ChevronDown
                  className={cn("h-3.5 w-3.5 text-[#C8A04A] transition-transform", prayerOpen && "rotate-180")}
                  strokeWidth={2.5}
                />
              </button>
              <PrayerTimesDropdown
                offsets={prayerOffsets}
                open={prayerOpen}
                onClose={() => setPrayerOpenPath(null)}
              />
            </div>
          )}
        </div>
      </div>

      <div className="container mx-auto hidden h-16 items-center gap-3 px-4 lg:flex">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary p-1.5">
            <Image src="/tafakuri-ui-pack/assets/tafakuri-logo-icon.png" alt="Tafakuri" width={40} height={40} className="h-full w-full object-contain" priority />
          </div>
          <span className="font-bold text-lg">Tafakuri</span>
        </Link>

        {nextPrayer && (
          <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-1.5 text-sm lg:hidden">
            <Clock className="h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0 truncate font-medium">{nextPrayer.label}</span>
            <span className="hidden shrink-0 sm:inline">&middot;</span>
            <span className="hidden text-muted-foreground sm:inline">imebaki</span>
            <span className="hidden shrink-0 sm:inline">&middot;</span>
            <span className="shrink-0 font-medium tabular-nums">{nextPrayer.countdownHMS}</span>
          </div>
        )}

        <nav className="hidden lg:flex items-center gap-1 ml-auto">
          {navItems.map((item) => {
            const isLoginSlot = item.href === "/profile" && showLogin
            const isLogoutSlot = item.href === "/profile" && showLogout
            const isMoreActive = moreNavItems.some((m) => pathname.startsWith(m.href))

            if (isLogoutSlot) {
              return (
                <form action={signOut} key={item.href}>
                  <Button type="submit" variant="ghost" className="gap-2">
                    <LogOut className="h-4 w-4" />
                    Toka
                  </Button>
                </form>
              )
            }

            const Icon = isLoginSlot ? LogIn : item.icon
            const label = isLoginSlot ? "Ingia" : item.label
            const href = isLoginSlot ? "/auth/login" : item.href
            const isActive = !isLoginSlot && (pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href)))

            // The "Zaidi" dropdown sits right before the profile/login slot.
            return (
              <div key={item.href} className="contents">
                {item.href === "/profile" && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        className={cn("gap-1.5", isMoreActive && "bg-muted text-primary font-medium")}
                      >
                        Zaidi
                        <ChevronDown className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {moreNavItems.map((m) => (
                        <DropdownMenuItem key={m.href} asChild>
                          <Link href={m.href} className="gap-2">
                            <m.icon className="h-4 w-4" />
                            {m.label}
                          </Link>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                <Link href={href}>
                  <Button
                    variant="ghost"
                    className={cn("gap-2", isActive && "bg-muted text-primary font-medium")}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </Button>
                </Link>
              </div>
            )
          })}
          <Button
            variant="ghost"
            size="icon"
            title={mounted && resolvedTheme === "dark" ? "Washa mwanga" : "Zima mwanga"}
            onClick={() => {
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
              markThemeManual()
            }}
          >
            {mounted && resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Link href="/search">
            <Button variant="ghost" size="icon" className="ml-1" title="Tafuta">
              <Search className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/admin">
            <Button variant="ghost" size="icon" title="Paneli ya Wasimamizi">
              <Settings2 className="h-4 w-4" />
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  )
}
