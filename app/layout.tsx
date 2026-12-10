import type React from "react"
import type { Metadata, Viewport } from "next"
import { Amiri, Geist } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Toaster } from "@/components/ui/toaster"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { BottomNav } from "@/components/layout/bottom-nav"
import { SplashScreen } from "@/components/layout/splash-screen"
import { ServiceWorkerRegister } from "@/components/pwa/sw-register"
import { InstallBanner } from "@/components/pwa/install-banner"
import { ContentPrecache } from "@/components/pwa/content-precache"
import { OfflineSync } from "@/components/pwa/offline-sync"
import { ThemeProvider } from "@/components/theme-provider"
import { TouchActivation } from "@/components/layout/touch-activation"
import { OfflineNavigationGuard } from "@/components/pwa/offline-navigation-guard"
import { AutoTheme } from "@/components/auto-theme"
import { AdhkarProgressSettings } from "@/components/adhkar/adhkar-progress-settings"
import { GlobalAudioCard } from "@/components/sauti/global-audio-card"
import { createClient } from "@/lib/supabase/server"
import { mapRotationSettings } from "@/lib/mappers"
import { DEFAULT_ROTATION_SETTINGS, getPrayerOffsets } from "@/lib/utils/rotation"
import "./globals.css"

const amiri = Amiri({
  weight: ["400", "700"],
  subsets: ["arabic", "latin"],
  variable: "--font-amiri",
})

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
})

export const metadata: Metadata = {
  title: "Tafakuri - Maarifa ya Kiislamu",
  description: "Programu ya kusambaza maarifa ya Kiislamu kwa Kiswahili",
  icons: {
    // ?v=2 busts aggressive favicon/apple-touch caches so devices show the
    // rebranded emerald icon instead of the old blue logo.
    icon: [
      { url: "/favicon.ico?v=2", sizes: "any" },
      { url: "/favicon.svg?v=2", type: "image/svg+xml" },
      { url: "/favicon-96x96.png?v=2", sizes: "96x96", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tafakuri",
  },
  // Prevent all browser auto-translation — Quranic text must never be
  // machine-translated as it would distort the meaning of the revelation.
  other: {
    google: "notranslate",
  },
}

export const viewport: Viewport = {
  themeColor: "#047857",
  // Extend the app into the notch/home-bar area in standalone PWA mode;
  // layout components pad themselves with env(safe-area-inset-*).
  viewportFit: "cover",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const supabase = await createClient()
  const { data: rotationRow } = await supabase.from("rotation_settings").select("*").eq("id", 1).single()
  const settings = rotationRow ? mapRotationSettings(rotationRow) : DEFAULT_ROTATION_SETTINGS
  const prayerOffsets = getPrayerOffsets(settings)

  return (
    <html lang="sw" dir="ltr" translate="no" suppressHydrationWarning>
      <body className={`${geist.variable} ${amiri.variable} font-sans antialiased pb-nav-safe`}>
        <ThemeProvider attribute="class" defaultTheme="light" disableTransitionOnChange>
          <AdhkarProgressSettings settings={settings} />
          <TouchActivation />
          <OfflineNavigationGuard />
          <SplashScreen />
          <AutoTheme sunrise={settings.sunriseTime} sunset={settings.sunsetTime} />
          <Header prayerOffsets={prayerOffsets} />
          <main className="min-h-[calc(100dvh-4rem)]">{children}</main>
          <Footer />
          <Toaster />
          <GlobalAudioCard />
          <BottomNav prayerOffsets={prayerOffsets} />
          <Analytics />
          <ServiceWorkerRegister />
          <ContentPrecache />
          <OfflineSync />
          <InstallBanner />
        </ThemeProvider>
      </body>
    </html>
  )
}
