import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { BookOpen, FileText, HandHeart, Headphones, Library, Scroll, Sparkles, Video, WifiOff } from "lucide-react"

const offlineLinks = [
  { href: "/quran", label: "Qur'ani", icon: BookOpen },
  { href: "/hadith", label: "Hadith", icon: Scroll },
  { href: "/dua", label: "Dua", icon: HandHeart },
  { href: "/adhkar", label: "Adhkar", icon: Sparkles },
  { href: "/articles", label: "Makala", icon: FileText },
  { href: "/vitabu", label: "Vitabu", icon: Library },
  { href: "/sauti", label: "Sauti", icon: Headphones },
  { href: "/video", label: "Video", icon: Video },
]

export default function OfflinePage() {
  return (
    <div className="container mx-auto flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 py-12 text-center">
      <Image src="/tafakuri-ui-pack/assets/tafakuri-logo-icon-on-light.png" alt="Tafakuri" width={64} height={64} className="h-16 w-16 rounded-2xl mb-4" />
      <div className="flex items-center gap-2 text-muted-foreground mb-2">
        <WifiOff className="h-5 w-5" />
        <span className="text-sm">Hauna mtandao</span>
      </div>
      <h1 className="text-2xl font-bold mb-2">Ukurasa huu haupatikani nje ya mtandao</h1>
      <p className="text-muted-foreground max-w-md mb-5">
        Huna mtandao kwa sasa. Fungua maudhui yaliyohifadhiwa kwenye kifaa chako au rudi mtandaoni kujaribu tena.
      </p>
      <section className="mb-6 w-full max-w-md" aria-labelledby="offline-content-heading">
        <h2 id="offline-content-heading" className="mb-3 text-sm font-bold">Jaribu maudhui haya</h2>
        <div className="grid grid-cols-2 gap-2">
          {offlineLinks.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Icon aria-hidden="true" className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </div>
      </section>
      <Link href="/">
        <Button>Rudi Nyumbani</Button>
      </Link>
    </div>
  )
}
