"use client"

import { Check } from "lucide-react"

interface TasbihOptionProps {
  selected: boolean
  title: string
  hint: string
  onSelect: () => void
}

/**
 * One row in the scroll-down dhikr picker on the adhkar landing page.
 * Keeps the option markup out of the landing component so that file stays
 * within the 400-line guideline.
 */
export function TasbihOption({ selected, title, hint, onSelect }: TasbihOptionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex min-h-11 w-full items-center gap-3 rounded-[12px] px-3 py-2 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-primary ${selected ? "bg-[#C8A04A] text-[#052E27] shadow-sm" : "bg-[var(--m-greygreen)] text-[var(--m-ink-soft)]"}`}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{title}</span>
        <span className={`block truncate text-xs ${selected ? "text-[#052E27]" : "text-muted-foreground"}`}>{hint}</span>
      </span>
      {selected && <Check aria-hidden="true" className="h-4 w-4 shrink-0" />}
    </button>
  )
}
