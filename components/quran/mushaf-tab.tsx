"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowRight, ChevronRight, Loader2 } from "lucide-react"
import { quranJuzList } from "@/lib/quran-juz"

const FIRST_CHUNK = 8
const CHUNK = 48
const MAX_PAGE = 604

/** Mockup ".th2" — a paper page thumbnail with ruled text lines. */
function PageThumb() {
  return (
    <div className="h-[88px] rounded-lg border-[1.5px] border-[#C8A04A] bg-[#FBF7EA] p-3 shadow-[0_0_0_3px_#FBF7EA_inset,0_0_0_4px_rgba(200,160,74,0.4)_inset]">
      <div className="space-y-[7px]">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="h-[3px] rounded-sm bg-[#CFC6A8]" />
        ))}
      </div>
    </div>
  )
}

/**
 * Mus'haf tab (mockup 10): jump to a mushaf page (1-604, resolved to its
 * exact ayah), pick one of the 30 juzu, or browse paper page thumbnails.
 */
export function MushafTab() {
  const router = useRouter()
  const [pageInput, setPageInput] = useState("")
  const [jumping, setJumping] = useState(false)
  const [jumpError, setJumpError] = useState<string | null>(null)
  const [juzExpanded, setJuzExpanded] = useState(false)
  const [pageCount, setPageCount] = useState(FIRST_CHUNK)
  const [openingPage, setOpeningPage] = useState<number | null>(null)

  const jumpToPage = async () => {
    const page = Number(pageInput.trim())
    if (jumping) return
    if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
      setJumpError("Andika namba kati ya 1 na 604")
      return
    }
    setJumping(true)
    setJumpError(null)
    try {
      const res = await fetch(`/api/quran/verses?page=${page}`)
      if (!res.ok) {
        setJumpError(res.status === 404 ? "Ukurasa huu haupatikani" : "Imeshindikana kupata ukurasa")
        return
      }
      const start = (await res.json()) as { surahId: number; verseNumber: number }
      router.push(`/quran/${start.surahId}?aya=${start.verseNumber}`)
    } catch {
      setJumpError("Hakuna muunganisho — jaribu tena")
    } finally {
      setJumping(false)
    }
  }

  const openPage = async (page: number) => {
    if (openingPage !== null) return
    setOpeningPage(page)
    try {
      const res = await fetch(`/api/quran/verses?page=${page}`)
      if (!res.ok) return
      const start = (await res.json()) as { surahId: number; verseNumber: number }
      router.push(`/quran/${start.surahId}?aya=${start.verseNumber}`)
    } catch {
      // Offline — ignore; the tap simply does nothing.
    } finally {
      setOpeningPage(null)
    }
  }

  const visibleJuz = juzExpanded ? quranJuzList : quranJuzList.slice(0, 12)
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1)

  return (
    <div className="max-lg:-mx-4 max-lg:px-4">
      {/* Nenda kwenye ukurasa */}
      <section className="mt-[18px]">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-fraunces text-[21px] font-bold">Nenda kwenye ukurasa</h2>
        </div>
        <div className="flex gap-2.5">
          <input
            type="text"
            inputMode="numeric"
            value={pageInput}
            onChange={(e) => {
              setPageInput(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))
              setJumpError(null)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") void jumpToPage()
            }}
            placeholder="Andika ukurasa 1 hadi 604"
            aria-label="Namba ya ukurasa"
            className="h-12 min-w-0 flex-1 rounded-[14px] border border-[var(--m-line)] bg-[var(--m-surface)] px-3.5 text-sm text-[var(--m-ink)] outline-none placeholder:text-[var(--m-ink-soft)] focus-visible:ring-2 focus-visible:ring-primary"
          />
          <button
            type="button"
            onClick={() => void jumpToPage()}
            disabled={jumping}
            className="grid h-12 shrink-0 place-items-center rounded-[14px] bg-primary px-[22px] text-sm font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-70"
          >
            {jumping ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : "Nenda"}
          </button>
        </div>
        {jumpError && (
          <p role="alert" className="mt-2 text-[12.5px] font-semibold text-destructive">
            {jumpError}
          </p>
        )}
      </section>

      {/* Chagua Juzu */}
      <section className="mt-[22px]">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-fraunces text-[21px] font-bold">Chagua Juzu</h2>
          <button
            type="button"
            onClick={() => setJuzExpanded((v) => !v)}
            className="flex items-center gap-0.5 text-[12.5px] font-bold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {juzExpanded ? "Punguza" : "Zote 30"}
            <ChevronRight
              className={`h-3.5 w-3.5 transition-transform ${juzExpanded ? "-rotate-90" : ""}`}
              aria-hidden
            />
          </button>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {visibleJuz.map((juz) => (
            <Link
              key={juz.number}
              href={`/quran/juz/${juz.number}`}
              className="grid h-11 place-items-center rounded-xl border border-[var(--m-line)] bg-[var(--m-surface)] text-sm font-bold text-primary outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary"
            >
              {juz.number}
            </Link>
          ))}
        </div>
      </section>

      {/* Kurasa za Mus'haf */}
      <section className="mt-[22px]">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-fraunces text-[21px] font-bold">Kurasa za Mus&apos;haf</h2>
          <button
            type="button"
            onClick={() => setPageCount((n) => Math.min(MAX_PAGE, n + CHUNK))}
            disabled={pageCount >= MAX_PAGE}
            className="flex items-center gap-0.5 text-[12.5px] font-bold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:text-[var(--m-ink-soft)] disabled:opacity-70"
          >
            Kurasa {MAX_PAGE}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2.5 md:grid-cols-6 lg:grid-cols-8">
          {pages.map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => void openPage(page)}
              disabled={openingPage !== null}
              aria-label={`Fungua ukurasa ${page}`}
              className="group rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-70"
            >
              <PageThumb />
              <div className="mt-1.5 text-center text-[11.5px] font-semibold text-[var(--m-ink-soft)]">
                {openingPage === page ? <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin" aria-hidden /> : page}
              </div>
            </button>
          ))}
        </div>
        {pageCount < MAX_PAGE && (
          <button
            type="button"
            onClick={() => setPageCount((n) => Math.min(MAX_PAGE, n + CHUNK))}
            className="mt-4 h-11 w-full rounded-[14px] border border-[var(--m-line)] bg-[var(--m-surface)] text-sm font-bold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Onyesha kurasa zaidi ({Math.min(MAX_PAGE, pageCount + CHUNK)})
          </button>
        )}
      </section>
    </div>
  )
}
