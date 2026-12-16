"use client"

import { Languages, Headphones, Check, Loader2, Maximize2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { RECITERS, TRANSLATIONS, reciterById, translationById } from "@/lib/quran/catalog"
import type { ReaderSettings, ReaderView } from "@/hooks/use-reader-settings"

interface ReaderSettingsBarProps {
  settings: ReaderSettings
  onChange: (patch: Partial<ReaderSettings>) => void
  /** True while a translation/reciter switch is fetching. */
  loading?: boolean
}

/**
 * Reader controls: card vs mushaf view, translation picker and reciter
 * (narrator) picker. Mobile-first single row; persists via useReaderSettings.
 */
export function ReaderSettingsBar({ settings, onChange, loading = false }: ReaderSettingsBarProps) {
  const translation = translationById(settings.translationId)
  const reciter = reciterById(settings.reciterId)

  const setView = (view: ReaderView) => onChange({ view })

  return (
    <div className="mb-3 flex items-center gap-2">
      {/* View switch: Kadi (cards) | Mushaf (flowing reading) */}
      <div
        role="group"
        aria-label="Mtazamo wa kusoma"
        className="flex shrink-0 rounded-full bg-[var(--m-greygreen)] p-1"
      >
        <button
          type="button"
          onClick={() => setView("card")}
          aria-pressed={settings.view === "card"}
          className={`min-h-9 rounded-full px-3.5 text-[12.5px] font-bold transition-colors ${
            settings.view === "card"
              ? "bg-white text-[var(--m-pill-ink)] shadow-[0_2px_6px_rgba(5,46,39,0.1)]"
              : "text-[var(--m-pill-ink)]/70"
          }`}
        >
          Aya kwa Aya
        </button>
        <button
          type="button"
          onClick={() => setView("mushaf")}
          aria-pressed={settings.view === "mushaf"}
          className={`min-h-9 rounded-full px-3.5 text-[12.5px] font-bold transition-colors ${
            settings.view === "mushaf"
              ? "bg-white text-[var(--m-pill-ink)] shadow-[0_2px_6px_rgba(5,46,39,0.1)]"
              : "text-[var(--m-pill-ink)]/70"
          }`}
        >
          Mus&apos;haf
        </button>
        <button
          type="button"
          onClick={() => setView("focus")}
          aria-pressed={settings.view === "focus"}
          aria-label="Skrini nzima"
          className={`grid min-h-9 w-9 place-items-center rounded-full transition-colors ${
            settings.view === "focus"
              ? "bg-white text-[var(--m-pill-ink)] shadow-[0_2px_6px_rgba(5,46,39,0.1)]"
              : "text-[var(--m-pill-ink)]/70"
          }`}
        >
          <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </div>

      {loading && (
        <Loader2 aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin text-primary" />
      )}

      <div className="ml-auto flex items-center gap-2">
        {/* Translation picker */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-9 max-w-[150px] gap-1.5 rounded-full bg-white px-3 text-[12px] font-semibold max-lg:border-[var(--m-line)] max-lg:bg-[var(--m-surface)]"
              aria-label="Chagua tafsiri"
            >
              <Languages aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{translation?.label ?? "Tafsiri"}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-[320px] w-[260px] overflow-y-auto">
            <DropdownMenuLabel className="text-xs text-muted-foreground">Tafsiri</DropdownMenuLabel>
            {TRANSLATIONS.map((option) => (
              <DropdownMenuItem
                key={option.id}
                onSelect={() => onChange({ translationId: option.id })}
                className="flex flex-col items-start gap-0.5 py-2"
              >
                <span className="flex w-full items-center gap-2 text-[13px] font-semibold">
                  <span className="truncate">{option.label}</span>
                  {settings.translationId === option.id && (
                    <Check aria-hidden="true" className="ml-auto h-3.5 w-3.5 shrink-0 text-primary" />
                  )}
                </span>
                <span className="truncate text-[11px] text-muted-foreground">{option.author}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Reciter (narrator) picker */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-9 max-w-[130px] gap-1.5 rounded-full bg-white px-3 text-[12px] font-semibold max-lg:border-[var(--m-line)] max-lg:bg-[var(--m-surface)]"
              aria-label="Chagua msomaji"
            >
              <Headphones aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{reciter?.name ?? "Msomaji"}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-[320px] w-[260px] overflow-y-auto">
            <DropdownMenuLabel className="text-xs text-muted-foreground">Msomaji (mhubiri)</DropdownMenuLabel>
            {RECITERS.map((option) => (
              <DropdownMenuItem
                key={option.id}
                onSelect={() => onChange({ reciterId: option.id })}
                className="flex w-full items-center gap-2 text-[13px] font-semibold"
              >
                <span className="truncate">{option.name}</span>
                {settings.reciterId === option.id && (
                  <Check aria-hidden="true" className="ml-auto h-3.5 w-3.5 shrink-0 text-primary" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
