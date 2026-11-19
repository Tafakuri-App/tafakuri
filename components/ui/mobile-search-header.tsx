"use client"

import { MobileSearchField } from "@/components/ui/mobile-search-field"

interface MobileSearchHeaderProps {
  title: string
  description: string
  /** Controlled value — used by client-filtered browsers. */
  value?: string
  onValueChange?: (value: string) => void
  /** Uncontrolled GET-form usage (e.g. /search server page): input name + initial value. */
  name?: string
  defaultValue?: string
  placeholder: string
  label: string
  /** Extend the band so the first feature card can overlap it (mockup: pb 74px + -mt 56px). */
  overlap?: boolean
}

/** Shared dark, patterned mobile page header with the Dua-style search field. */
export function MobileSearchHeader({
  title,
  description,
  value,
  onValueChange,
  name,
  defaultValue,
  placeholder,
  label,
  overlap = false,
}: MobileSearchHeaderProps) {
  return (
    <header className={`star-pattern -mx-4 bg-[#052E27] px-4 ${overlap ? "pb-[74px]" : "pb-5"} pt-3 text-white lg:hidden`}>
      <h1 className="font-fraunces text-[30px] font-bold leading-[1.15]">{title}</h1>
      <p className="mt-1 text-[13.5px] text-[#C9DDD6]">{description}</p>
      <MobileSearchField
        value={value}
        onValueChange={onValueChange}
        name={name}
        defaultValue={defaultValue}
        label={label}
        placeholder={placeholder}
        variant="night"
        className="mt-3"
      />
    </header>
  )
}
