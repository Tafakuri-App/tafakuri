"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { BookOpen, ChevronDown, Clock, FileText, Headphones, Library, LogIn, LogOut, Menu, Moon, Scroll, Search, ShieldCheck, Sparkles, Sun, User, Video, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useNextPrayer } from "@/hooks/use-next-prayer"
import { useUser } from "@/hooks/use-user"
import { createClient } from "@/lib/supabase/client"
import { signOut } from "@/app/auth/actions"
import { markThemeManual } from "@/components/auto-theme"
import { ZERO_PRAYER_OFFSETS, type PrayerOffsets } from "@/lib/utils/prayer-times"
import { PrayerTimesList, formatPrayerTime } from "@/components/layout/prayer-times-panel"

const contentSections = [
  {
    heading: "Qur'ani na Sunnah",
    items: [
      { href: "/quran", label: "Qur'ani", icon: BookOpen },
      { href: "/hadith", label: "Hadith", icon: Scroll },
      { href: "/adhkar", label: "Adhkar", icon: Sparkles },
    ],
  },
  {
    heading: "Maudhui",
    items: [
      { href: "/vitabu", label: "Vitabu", icon: Library },
      { href: "/sauti", label: "Sauti", icon: Headphones },
      { href: "/video", label: "Video", icon: Video },
      { href: "/articles", label: "Makala", icon: FileText },
    ],
  },
  {
    heading: "Vifaa",
    items: [
      { href: "/search", label: "Tafuta", icon: Search },
      { href: "/profile", label: "Alama", icon: User },
    ],
  },
]

export function MobileNav({
  prayerOffsets = ZERO_PRAYER_OFFSETS,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
}: {
  prayerOffsets?: PrayerOffsets
  /** Controlled open state (e.g. driven by the bottom nav's "Zaidi" tab). */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Hide the hamburger trigger when another control owns opening the sheet. */
  hideTrigger?: boolean
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const setOpen = onOpenChange ?? setInternalOpen
  const pathname = usePathname()
  const nextPrayer = useNextPrayer(prayerOffsets)
  const { resolvedTheme, setTheme } = useTheme()
  const { user, loading: userLoading } = useUser()
  const [mounted, setMounted] = useState(false)
  const [prayerOpen, setPrayerOpen] = useState(false)
  const [adminUserId, setAdminUserId] = useState<string | null>(null)
  const [adminAccess, setAdminAccess] = useState(false)
  useEffect(() => setMounted(true), [])
  useEffect(() => {
    if (!user) return

    let active = true
    const supabase = createClient()
    const loadAdminAccess = async () => {
      try {
        const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
        if (active) setAdminAccess(data?.role === "admin")
      } catch {
        if (active) setAdminAccess(false)
      } finally {
        if (active) setAdminUserId(user.id)
      }
    }
    void loadAdminAccess()

    return () => {
      active = false
    }
  }, [user])
  const showLogin = mounted && !userLoading && !user
  const showLogout = mounted && !userLoading && !!user
  const showAdminPortal = !!user && adminUserId === user.id && adminAccess
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/")

  if (isAdminPage) return null

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {!hideTrigger && (
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="lg:hidden">
            <Menu className="h-6 w-6" />
            <span className="sr-only">Fungua menyu</span>
          </Button>
        </SheetTrigger>
      )}
      <SheetContent side="left" className="w-64 overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-left">
            <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary p-1">
                <Image src="/tafakuri-ui-pack/assets/tafakuri-logo-icon.png" alt="Tafakuri" width={36} height={36} className="h-full w-full object-contain" />
              </div>
              <span className="font-bold text-lg">Tafakuri</span>
            </Link>
          </SheetTitle>
        </SheetHeader>

        {nextPrayer && (
          <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <button
              type="button"
              onClick={() => setPrayerOpen((v) => !v)}
              aria-expanded={prayerOpen}
              aria-label={prayerOpen ? "Funga orodha ya sala" : "Onyesha sala zote za leo"}
              className="w-full text-left"
            >
              <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5" />
                  Sala Inayofuata
                </span>
                {prayerOpen ? (
                  <X className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </span>
              <span className="mt-1 flex items-baseline justify-between">
                <span className="font-semibold">{nextPrayer.label}</span>
                <span className="text-sm text-muted-foreground">{formatPrayerTime(nextPrayer.time)}</span>
              </span>
              <span className="mt-0.5 block text-xs text-primary">Baada ya {nextPrayer.countdown}</span>
            </button>
            {prayerOpen && (
              <div className="mt-2 border-t border-primary/20 pt-2">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Sala za Leo</p>
                <PrayerTimesList offsets={prayerOffsets} tone="light" />
              </div>
            )}
          </div>
        )}

        <nav className="flex flex-col mt-6" aria-label="Menyu zote">
          {contentSections.map((section) => (
            <div key={section.heading} className="mb-2">
              <p className="px-3 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {section.heading}
              </p>
              {section.items.map((item) => {
                const isLoginSlot = item.href === "/profile" && showLogin
                const isLogoutSlot = item.href === "/profile" && showLogout

                if (isLogoutSlot) {
                  return (
                    <form action={signOut} key={`${item.href}-logout`}>
                      <Button type="submit" variant="ghost" className="w-full justify-start gap-3">
                        <LogOut className="h-5 w-5" />
                        Toka
                      </Button>
                    </form>
                  )
                }

                const Icon = isLoginSlot ? LogIn : item.icon
                const label = isLoginSlot ? "Ingia" : item.label
                const href = isLoginSlot ? "/auth/login" : item.href
                const isActive = !isLoginSlot && (pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href)))

                return (
                  <Link key={item.href} href={href} onClick={() => setOpen(false)}>
                    <Button
                      variant="ghost"
                      className={cn("w-full justify-start gap-3", isActive && "bg-muted text-primary font-medium")}
                    >
                      <Icon className="h-5 w-5" />
                      {label}
                    </Button>
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        {showAdminPortal && (
          <div className="mt-2">
            <p className="px-3 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Utawala
            </p>
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              aria-current={pathname.startsWith("/admin") ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
                pathname.startsWith("/admin") ? "bg-primary text-primary-foreground" : "text-primary hover:bg-primary/10",
              )}
            >
              <ShieldCheck aria-hidden="true" className="h-5 w-5" />
              Admin Portal
            </Link>
          </div>
        )}

        <Separator className="mt-4" />

        <Button
          variant="ghost"
          className="w-full justify-start gap-3 mt-2"
          onClick={() => {
            setTheme(resolvedTheme === "dark" ? "light" : "dark")
            markThemeManual()
          }}
        >
          {mounted && resolvedTheme === "dark" ? (
            <Sun className="h-5 w-5 text-amber-400" />
          ) : (
            <Moon className="h-5 w-5 text-indigo-400" />
          )}
          {mounted && resolvedTheme === "dark" ? "Washa Mwanga" : "Zima Mwanga"}
        </Button>
      </SheetContent>
    </Sheet>
  )
}
