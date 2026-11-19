import { ChevronRight } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface PageHeaderCardProps {
  icon: LucideIcon
  title: string
  description: string
  /** Preserve legacy desktop copy when mobile uses a shorter mockup title. */
  desktopTitle?: string
  desktopDescription?: string
  /** Extend the dark mobile band so the following feature card can overlap it. */
  mobileOverlap?: boolean
  /** Extra actions rendered under the description (e.g. a search field). */
  children?: React.ReactNode
}

/**
 * Mockup ".ph" page header: full-bleed night-green band with the gold
 * khatam star pattern and a Fraunces display title. On desktop it keeps
 * the original bordered card.
 */
export function PageHeaderCard({ icon: Icon, title, description, desktopTitle, desktopDescription, mobileOverlap = false, children }: PageHeaderCardProps) {
  return (
    <>
      {/* Mobile: full-bleed band (page renders it outside the container) */}
      <div className={`star-pattern bg-[#052E27] px-4 ${mobileOverlap ? "pb-[74px]" : "pb-5"} pt-3 text-white max-lg:mx-[-16px] lg:hidden`}>
        <div className="mx-auto max-w-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-[#C8A04A]/45 bg-white/[0.08]">
              <Icon className="h-[18px] w-[18px] text-[#C8A04A]" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <h1 className="font-fraunces truncate text-[24px] font-bold leading-[1.15]">{title}</h1>
            </div>
          </div>
          <p className="mt-1 max-w-[320px] text-[13.5px] text-[#C9DDD6]">{description}</p>
          {children && <div className="mt-3">{children}</div>}
        </div>
      </div>

      {/* Desktop: original card */}
      <Card className="mb-6 hidden bg-gradient-to-br from-background to-muted/20 border-primary/10 hover:border-primary/30 transition-colors lg:block">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-muted p-2">
              <Icon className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle className="text-2xl md:text-3xl font-bold">{desktopTitle ?? title}</CardTitle>
              <CardDescription className="text-base mt-1">{desktopDescription ?? description}</CardDescription>
            </div>
          </div>
          <ChevronRight className="h-6 w-6 text-muted-foreground" />
        </CardHeader>
      </Card>
    </>
  )
}
