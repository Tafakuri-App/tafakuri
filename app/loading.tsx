import Image from "next/image"
import { Loader2 } from "lucide-react"

/**
 * Branded global route loader. Navigation stays calm: the tab bar icons do
 * not spin; the route boundary shows the same identity as the startup splash.
 */
export default function Loading() {
  return (
    <div
      className="flex min-h-[60dvh] items-center justify-center px-6"
      role="status"
      aria-busy="true"
      aria-label="Tafakuri inapakia"
    >
      <div className="flex flex-col items-center text-center">
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-primary p-2 shadow-md ring-1 ring-primary/20">
          <Image src="/tafakuri-ui-pack/assets/tafakuri-logo-icon.png" alt="" width={64} height={64} priority className="h-full w-full object-contain" />
        </div>
        <span className="font-fraunces mt-4 text-2xl font-bold text-foreground">Tafakuri</span>
        <span className="mt-1 text-sm text-muted-foreground">Maarifa ya Kiislamu kwa Kiswahili</span>
        <Loader2 className="mt-5 h-4 w-4 animate-spin text-primary" aria-hidden="true" />
      </div>
    </div>
  )
}
