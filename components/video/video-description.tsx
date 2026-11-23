"use client"

import { useId, useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
import { cn } from "@/lib/utils"

/** Keep long video descriptions out of the initial detail layout until requested. */
export function VideoDescription({ description }: { description: string }) {
  const [expanded, setExpanded] = useState(false)
  const contentId = useId()

  if (!description.trim()) return null

  return (
    <div className="max-lg:rounded-xl max-lg:border max-lg:border-[var(--m-line)] max-lg:bg-[var(--m-paper)] max-lg:px-3">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded((current) => !current)}
        className="tap flex min-h-11 w-full items-center justify-between gap-3 text-left text-[12.5px] font-bold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span>{expanded ? "Ficha maelezo" : "Maelezo zaidi"}</span>
        {expanded ? <ChevronUp aria-hidden="true" className="h-4 w-4 flex-none" /> : <ChevronDown aria-hidden="true" className="h-4 w-4 flex-none" />}
      </button>
      <div id={contentId} hidden={!expanded} className={cn("pb-3 text-sm leading-relaxed text-muted-foreground", expanded && "pt-0.5")}>
        <p>{description}</p>
      </div>
    </div>
  )
}
