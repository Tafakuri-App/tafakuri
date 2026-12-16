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
import { PAGE_COLORS } from "@/lib/quran/page-palette"
import { RECITERS, TRANSLATIONS, reciterById, translationById } from "@/lib/quran/catalog"
import type { ReaderSettings } from "@/hooks/use-reader-settings"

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

/** Sample line rendered in the live preview (mockup ".pv"). */
const PREVIEW_ARABIC = "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ"
const PREVIEW_TRANSLATION = "Sifa njema zote ni za Mwenyezi Mungu, Mwenyezi wa ulimwengu wote."

/** Section heading with an optional right-aligned value chip (mockup ".lb2"). */
function SectionLabel({ label, value }: { label: string; value?: string }) {
  return (
    <div className="mb-[7px] flex items-center justify-between gap-2 text-[12.5px] font-bold text-[var(--m-ink-soft)]">
      <span>{label}</span>
      {value && (
        <span className="rounded-full bg-[#F7ECCF] px-2 py-1 text-center text-[12px] font-bold text-[#7A5C16]">
          {value}
        </span>
      )}
    </div>
  )
}

/** Shared label + row container for the sheet's chip groups (mockup ".set"). */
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

/** Mockup ".cpr" — the three-way reading-mode switch. */
function ModeChoice({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-10 flex-1 rounded-xl border px-1.5 py-2.5 text-[12.5px] font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${
        active
          ? "border-primary bg-primary text-white"
          : "border-[var(--m-line)] bg-[var(--m-surface)] text-[var(--m-ink)]"
      }`}
    >
      {children}
    </button>
  )
}

/** Font-size slider (mockup ".sl"): A … range … A with a px chip above. */
function SizeSlider({
  label,
  min,
  max,
  value,
  onChange,
  ariaLabel,
}: {
  label: string
  min: number
  max: number
  value: number
  onChange: (value: number) => void
  ariaLabel: string
}) {
  return (
    <div className="mt-3">
      <SectionLabel label={label} value={`${value} px`} />
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="arabic-text w-3 text-center text-[13px] font-bold text-[var(--m-ink-soft)]">
          A
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          aria-label={ariaLabel}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-6 min-w-0 flex-1 cursor-pointer accent-[#C8A04A] outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <span aria-hidden="true" className="arabic-text w-6 text-center text-[24px] font-bold leading-none text-[var(--m-ink)]">
          A
        </span>
      </div>
    </div>
  )
}

/** Toggle row (mockup ".tg2" + ".sw"). */
function ToggleRow({
  label,
  checked,
  onToggle,
}: {
  label: string
  checked: boolean
  onToggle: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-dashed border-[var(--m-line)] py-2.5 text-[14px] font-semibold text-[var(--m-ink)]">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className={`relative h-[26px] w-11 shrink-0 rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${
          checked ? "bg-primary" : "bg-[var(--m-line)]"
        }`}
      >
        <span
          className={`absolute top-[3px] h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? "right-[3px]" : "left-[3px]"
          }`}
        />
      </button>
    </div>
  )
}

/**
 * "Mipangilio ya Qur'ani" bottom sheet (mockup 16) — the mobile settings
 * hub shared by the card, Mus'haf and full-screen views: current qari row
 * (expandable to the 12-reciter list), the three-way mode switch, the
 * translation picker, a live preview, Arabic/translation font sliders, page
 * colour swatches, visibility toggles and the playback controls. Everything
 * applies immediately except the staged reciter, committed by "Imekamilika".
 *
 * The sheet unmounts on close, so the staged reciter re-initializes from
 * the saved setting each time it opens — no sync effect needed.
 */
export function QariSheet({ open, onOpenChange, settings, onChange }: QariSheetProps) {
  const [draft, setDraft] = useState(settings.reciterId)
  const [showAll, setShowAll] = useState(false)
  const [listOpen, setListOpen] = useState(false)

  const visibleReciters = showAll ? RECITERS : RECITERS.slice(0, 4)
  const staged = reciterById(draft)
  const translation = translationById(settings.translationId)

  const commit = () => {
    onChange({ reciterId: draft })
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="z-[70] max-h-[88vh] overflow-y-auto rounded-t-[28px] border-t border-[var(--m-line)] px-4 pb-6 pt-2.5 sm:max-w-full"
      >
        {/* Single wrapper keeps the built-in close button the only direct
            <button> child of the content. */}
        <div>
          <div
            aria-hidden="true"
            className="mx-auto mb-3.5 h-[5px] w-11 rounded-full bg-[var(--m-line)]"
          />

          <SheetHeader className="gap-0.5 p-0 pr-8">
            <SheetTitle className="font-fraunces text-[22px] font-bold text-[var(--m-ink)]">
              Mipangilio ya Qur&apos;ani
            </SheetTitle>
            <SheetDescription className="text-[12.5px] text-[var(--m-ink-soft)]">
              Inatumika kwenye Aya kwa Aya, Mus&apos;haf na Skrini nzima
            </SheetDescription>
          </SheetHeader>

          {/* Current qari (mockup ".mrow") — tap to expand the full list */}
          <div className="mt-3">
            <SectionLabel label="Msomaji (Qari)" />
            <button
              type="button"
              onClick={() => setListOpen((value) => !value)}
              aria-expanded={listOpen}
              className="flex w-full items-center gap-3 rounded-2xl border border-[var(--m-line)] bg-[var(--m-surface)] p-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[13px] font-bold text-[#052E27]"
                style={{ background: "linear-gradient(135deg, #E4C375, #B38A35)" }}
              >
                {staged?.initials ?? "M"}
              </span>
              <span className="min-w-0 flex-1">
                <small className="block text-[11px] text-[var(--m-ink-soft)]">Anayesoma sasa</small>
                <b className="block truncate text-[14.5px] font-bold">{staged?.name ?? "Msomaji"}</b>
              </span>
              <span className="shrink-0 text-[11.5px] font-semibold text-[var(--m-ink-soft)]">
                Kasi {settings.speed}x
              </span>
              <ChevronRight
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 text-[#5E7A72] transition-transform ${listOpen ? "rotate-90" : ""}`}
                strokeWidth={2.4}
              />
            </button>

            {listOpen && (
              <div className="mt-2">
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
                  onClick={() => setShowAll((value) => !value)}
                  className="mt-2 flex w-full items-center justify-center gap-0.5 rounded-2xl border border-[var(--m-line)] p-3 text-[13.5px] font-bold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {showAll ? "Punguza orodha" : `Ona wasomaji wote ${RECITERS.length}`}
                  <ChevronRight
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 transition-transform ${showAll ? "-rotate-90" : ""}`}
                  />
                </button>
              </div>
            )}
          </div>

          {/* Reading mode (mockup ".cpr") */}
          <div className="mt-3.5">
            <SectionLabel label="Hali ya kusoma" />
            <div className="flex gap-2">
              <ModeChoice active={settings.view === "card"} onClick={() => onChange({ view: "card" })}>
                Aya kwa Aya
              </ModeChoice>
              <ModeChoice active={settings.view === "mushaf"} onClick={() => onChange({ view: "mushaf" })}>
                Mus&apos;haf
              </ModeChoice>
              <ModeChoice active={settings.view === "focus"} onClick={() => onChange({ view: "focus" })}>
                Skrini nzima
              </ModeChoice>
            </div>
          </div>

          {/* Translation picker */}
          <div className="mt-3.5">
            <SectionLabel label="Tafsiri" />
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
              {/* z-[80] lifts the portaled list above the sheet (z-[70]) —
                  without it the drawer covers the options on small screens. */}
              <SelectContent className="z-[80] max-h-[260px]">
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

          {/* Live preview (mockup ".pv") — reacts to both sliders */}
          <div className="mt-3 rounded-2xl border-[1.5px] border-[#C8A04A]/60 bg-[#FBF7EA] px-3.5 py-2.5 text-center">
            <p
              dir="rtl"
              className="arabic-text leading-[1.9] text-[#10261F]"
              style={{ fontSize: `${settings.arabicFontSize}px` }}
            >
              {PREVIEW_ARABIC}
            </p>
            <p className="mt-0.5 leading-[1.5] text-[#3B4A44]" style={{ fontSize: `${settings.translationFontSize}px` }}>
              {PREVIEW_TRANSLATION}
            </p>
          </div>

          {/* Typography sliders */}
          <SizeSlider
            label="Ukubwa wa Kiarabu"
            min={20}
            max={44}
            value={settings.arabicFontSize}
            onChange={(arabicFontSize) => onChange({ arabicFontSize })}
            ariaLabel="Ukubwa wa herufi za Kiarabu"
          />
          <SizeSlider
            label="Ukubwa wa tafsiri (Kiswahili)"
            min={11}
            max={20}
            value={settings.translationFontSize}
            onChange={(translationFontSize) => onChange({ translationFontSize })}
            ariaLabel="Ukubwa wa herufi za tafsiri"
          />

          {/* Page paper colour (mockup ".sg") */}
          <div className="mt-3.5">
            <SectionLabel label="Rangi ya ukurasa" />
            <div className="flex gap-2">
              {PAGE_COLORS.map((color) => {
                const active = settings.pageColor === color.value
                return (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => onChange({ pageColor: color.value })}
                    aria-pressed={active}
                    className={`flex-1 rounded-xl pb-2 pt-1.5 text-center text-[11.5px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary ${
                      active ? "text-primary" : "text-[var(--m-ink-soft)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mx-auto mb-1.5 block h-11 w-11 rounded-full border-2 ${
                        active ? "border-primary shadow-[inset_0_0_0_3px_#fff]" : "border-[var(--m-line)]"
                      }`}
                      style={{ background: color.swatch }}
                    />
                    {color.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Visibility toggles */}
          <div className="mt-3.5">
            <ToggleRow
              label="Onyesha tafsiri chini ya aya"
              checked={settings.showTranslation}
              onToggle={() => onChange({ showTranslation: !settings.showTranslation })}
            />
            <ToggleRow
              label="Skrini isizime wakati wa kusoma"
              checked={settings.keepAwake}
              onToggle={() => onChange({ keepAwake: !settings.keepAwake })}
            />
            <ToggleRow
              label="Nenda aya inayofuata kiotomatiki"
              checked={settings.autoNext}
              onToggle={() => onChange({ autoNext: !settings.autoNext })}
            />
          </div>

          {/* Playback controls */}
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

          {/* Commit the staged reciter (mockup ".bt") */}
          <button
            type="button"
            onClick={commit}
            className="mt-3 grid h-12 w-full place-items-center rounded-2xl bg-[#C8A04A] text-[15px] font-bold text-[#052E27] outline-none transition-transform duration-150 touch-manipulation active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Imekamilika
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
