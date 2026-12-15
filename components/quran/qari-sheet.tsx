"use client"

import { useState } from "react"
import { Check, ChevronRight } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RECITERS, TRANSLATIONS, translationById } from "@/lib/quran/catalog"
import type { ReaderSettings, ReaderView } from "@/hooks/use-reader-settings"

interface QariSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  settings: ReaderSettings
  onChange: (patch: Partial<ReaderSettings>) => void
}

const SPEEDS = [0.75, 1, 1.25, 1.5]
const REPEATS: { value: number; label: string }[] = [
  { value: 1, label: "Mara 1" },
  { value: 3, label: "Mara 3" },
  { value: 5, label: "Mara 5" },
  { value: 0, label: "Bila kikomo" },
]

/** Shared label + row container for the sheet's settings groups (mockup ".set"). */
function SetGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-3.5">
      <div className="mb-2 text-[12.5px] font-bold text-[var(--m-ink-soft)]">{label}</div>
      <div className="flex gap-2">{children}</div>
    </div>
  )
}

function Choice({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-10 flex-1 rounded-xl border px-2 py-2.5 text-[13px] font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${
        active
          ? "border-primary bg-primary text-white"
          : "border-[var(--m-line)] bg-[var(--m-surface)] text-[var(--m-ink)]"
      }`}
    >
      {children}
    </button>
  )
}

/**
 * "Chagua Msomaji (Qari)" bottom sheet (mockup 13) — the mobile settings
 * hub: view switch, translation, the 12-reciter list (staged selection
 * committed by "Tumia Msomaji"), speed, repeat and auto-advance. Everything
 * except the reciter applies immediately.
 *
 * The sheet unmounts on close, so the staged reciter re-initializes from
 * the saved setting each time it opens — no sync effect needed.
 */
export function QariSheet({ open, onOpenChange, settings, onChange }: QariSheetProps) {
  const [draft, setDraft] = useState(settings.reciterId)
  const [showAll, setShowAll] = useState(false)

  const visibleReciters = showAll ? RECITERS : RECITERS.slice(0, 4)
  const translation = translationById(settings.translationId)

  const commit = () => {
    onChange({ reciterId: draft })
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="z-[70] max-h-[86vh] overflow-y-auto rounded-t-[28px] border-t border-[var(--m-line)] px-4 pb-6 pt-2.5 sm:max-w-full [&>button:last-child]:hidden"
      >
        {/* Single wrapper keeps the built-in close button the only direct
            <button> child so it can be hidden (mockup has a grabber only). */}
        <div>
          <div
            aria-hidden="true"
            className="mx-auto mb-3.5 h-[5px] w-11 rounded-full bg-[var(--m-line)]"
          />

          <SheetHeader className="gap-0.5 p-0">
            <SheetTitle className="font-fraunces text-[22px] font-bold text-[var(--m-ink)]">
              Chagua Msomaji (Qari)
            </SheetTitle>
            <SheetDescription className="text-[12.5px] text-[var(--m-ink-soft)]">
              Sauti ya kila aya, inachezwa aya kwa aya
            </SheetDescription>
          </SheetHeader>

          {/* View switch (extension of the mockup so the sheet is the one hub) */}
          <SetGroup label="Mtazamo wa kusoma">
            <Choice active={settings.view === "card"} onClick={() => onChange({ view: "card" })}>
              Aya kwa Aya
            </Choice>
            <Choice
              active={settings.view === "mushaf"}
              onClick={() => onChange({ view: "mushaf" as ReaderView })}
            >
              Mus&apos;haf
            </Choice>
          </SetGroup>

          {/* Translation picker */}
          <div className="mt-3.5">
            <div className="mb-2 text-[12.5px] font-bold text-[var(--m-ink-soft)]">Tafsiri</div>
            <Select
              value={String(settings.translationId)}
              onValueChange={(value) => onChange({ translationId: Number(value) })}
            >
              <SelectTrigger
                className="h-11 w-full rounded-xl border-[var(--m-line)] bg-[var(--m-surface)] text-[13px] font-semibold"
                aria-label="Chagua tafsiri"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-[260px]">
                {TRANSLATIONS.map((option) => (
                  <SelectItem key={option.id} value={String(option.id)}>
                    <span className="truncate">{option.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {translation && (
              <p className="mt-1.5 text-[11px] text-[var(--m-ink-soft)]">{translation.author}</p>
            )}
          </div>

          {/* Reciter list — staged; committed by the gold button below */}
          <div className="mt-4">
            <div className="mb-2 text-[12.5px] font-bold text-[var(--m-ink-soft)]">Msomaji</div>
            {visibleReciters.map((reciter) => {
              const selected = draft === reciter.id
              return (
                <button
                  key={reciter.id}
                  type="button"
                  onClick={() => setDraft(reciter.id)}
                  aria-pressed={selected}
                  className={`mt-2 flex w-full items-center gap-3 rounded-2xl p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    selected
                      ? "border-2 border-[#C8A04A] bg-[#FFFBEF] text-[#10261F]"
                      : "border border-[var(--m-line)] bg-[var(--m-surface)] text-[var(--m-ink)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[15px] font-bold text-[#052E27]"
                    style={{ background: "linear-gradient(135deg, #E4C375, #B38A35)" }}
                  >
                    {reciter.initials}
                  </span>

                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[13.5px] font-bold leading-tight">
                      {reciter.name}
                    </b>
                    {reciter.style && (
                      <span
                        className={`block text-[11.5px] ${selected ? "text-[#5E7A72]" : "text-[var(--m-ink-soft)]"}`}
                      >
                        {reciter.style}
                      </span>
                    )}
                  </span>

                  {reciter.arabicName && (
                    <span
                      dir="rtl"
                      aria-hidden="true"
                      className="arabic-text shrink-0 text-[17px] leading-none"
                    >
                      {reciter.arabicName}
                    </span>
                  )}

                  <span
                    aria-hidden="true"
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
                      selected
                        ? "border-primary bg-primary text-white"
                        : "border-[var(--m-line)] text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3.2} />
                  </span>
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="mt-2 flex w-full items-center justify-center gap-0.5 rounded-2xl border border-[var(--m-line)] p-3 text-[13.5px] font-bold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {showAll ? "Punguza orodha" : `Ona wasomaji wote ${RECITERS.length}`}
              <ChevronRight
                aria-hidden="true"
                className={`h-3.5 w-3.5 transition-transform ${showAll ? "-rotate-90" : ""}`}
              />
            </button>
          </div>

          {/* Speed */}
          <SetGroup label="Kasi ya kusoma">
            {SPEEDS.map((speed) => (
              <Choice
                key={speed}
                active={settings.speed === speed}
                onClick={() => onChange({ speed })}
              >
                {speed}x
              </Choice>
            ))}
          </SetGroup>

          {/* Repeat */}
          <SetGroup label="Rudia kila aya">
            {REPEATS.map((repeat) => (
              <Choice
                key={repeat.value}
                active={settings.repeat === repeat.value}
                onClick={() => onChange({ repeat: repeat.value })}
              >
                {repeat.label}
              </Choice>
            ))}
          </SetGroup>

          {/* Auto-advance switch (mockup ".tg2" + ".sw") */}
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-[var(--m-line)] pt-3">
            <span className="text-[14px] font-semibold text-[var(--m-ink)]">
              Nenda aya inayofuata kiotomatiki
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoNext}
              aria-label="Nenda aya inayofuata kiotomatiki"
              onClick={() => onChange({ autoNext: !settings.autoNext })}
              className={`relative h-[26px] w-11 shrink-0 rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${
                settings.autoNext ? "bg-primary" : "bg-[var(--m-line)]"
              }`}
            >
              <span
                className={`absolute top-[3px] h-5 w-5 rounded-full bg-white shadow transition-all ${
                  settings.autoNext ? "right-[3px]" : "left-[3px]"
                }`}
              />
            </button>
          </div>

          {/* Commit the staged reciter */}
          <button
            type="button"
            onClick={commit}
            className="mt-3 grid h-[50px] w-full place-items-center rounded-2xl bg-[#C8A04A] text-[15px] font-bold text-[#052E27] outline-none transition-transform duration-150 touch-manipulation active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Tumia Msomaji
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
