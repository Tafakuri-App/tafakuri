"use client"

import { Search } from "lucide-react"
import { cn } from "@/lib/utils"

interface MobileSearchFieldProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  placeholder: string
  label: string
  variant?: "paper" | "night"
  className?: string
  name?: string
  autoFocus?: boolean
  landmark?: boolean
}

/** Shared 48px search field used across the mobile content browsers. */
export function MobileSearchField({
  value,
  defaultValue,
  onValueChange,
  placeholder,
  label,
  variant = "paper",
  className,
  name,
  autoFocus,
  landmark = true,
}: MobileSearchFieldProps) {
  const night = variant === "night"

  return (
    <div className={cn("relative", className)} role={landmark ? "search" : undefined}>
      <Search aria-hidden="true" className={cn("pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2", night ? "text-[#A9C9BF]" : "text-[var(--m-ink-soft)]")} />
      <input
        type="search"
        name={name}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => onValueChange?.(event.currentTarget.value)}
        aria-label={label}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className={cn(
          "h-12 w-full rounded-[14px] border pl-10 pr-3.5 text-sm outline-none transition-colors focus-visible:ring-2",
          night
            ? "border-[#C8A04A]/40 bg-white/[0.08] text-white placeholder:text-[#A9C9BF] focus-visible:border-[#C8A04A] focus-visible:ring-[#C8A04A]/30"
            : "border-[var(--m-line)] bg-[var(--m-surface)] text-[var(--m-wino)] placeholder:text-[var(--m-ink-soft)] focus-visible:border-[#0B5D4B] focus-visible:ring-[#0B5D4B]/20",
        )}
      />
    </div>
  )
}
