"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AlarmClock, ArrowRight, BedDouble, ChevronDown, ChevronRight, Landmark, Moon, MoonStar, Plane, Pointer, Repeat, RotateCcw, Sparkles, Sun } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { ADHKAR_PROGRESS_EVENT, ADHKAR_PROGRESS_STORAGE_KEY, readAdhkarProgress } from "@/lib/utils/adhkar-progress"
import { TasbihOption } from "@/components/adhkar/tasbih-option"

interface AdhkarCategory {
  name: string
  description: string
  count: number
}

interface AdhkarMobileLandingProps {
  categories: AdhkarCategory[]
  progressItems: Array<{ id: string; slot: "asubuhi" | "jioni"; count: number }>
}

const otherIcons: Record<string, { icon: LucideIcon; tint: string; color: string }> = {
  Sala: { icon: Landmark, tint: "#DDF0E7", color: "#0B5D4B" },
  "Baada ya Sala": { icon: Repeat, tint: "#DCEFEF", color: "#1D7A7A" },
  Tahajjud: { icon: MoonStar, tint: "#E8E2F3", color: "#5C4A9C" },
  "Kabla ya Kulala": { icon: BedDouble, tint: "#E3ECF6", color: "#2F5D8C" },
  Kuamka: { icon: AlarmClock, tint: "#F7ECCF", color: "#9A7516" },
  Safari: { icon: Plane, tint: "#E3ECF6", color: "#2F5D8C" },
}

function AdhkarFeature({ evening, completed, total }: { evening: boolean; completed: number; total: number }) {
  const title = evening ? "Adhkar za Jioni" : "Adhkar za Asubuhi"
  const href = `/adhkar/${evening ? "Jioni" : "Asubuhi"}`
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0
  return (
    <Link
      href={href}
      className="relative mb-3 flex min-h-[132px] items-center gap-4 overflow-hidden rounded-[22px] p-[18px] text-white shadow-[0_10px_24px_rgba(5,46,39,0.18)] outline-none transition-transform active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#C8A04A]"
      style={{ background: evening ? "linear-gradient(135deg,#0B3B5A,#052E27)" : "linear-gradient(125deg,#D8B25C,#5E9A6B 58%,#0B5D4B)" }}
    >
      <span aria-hidden="true" className="absolute -right-8 -top-10 h-36 w-36 rounded-full border border-white/10" />
      <span aria-hidden="true" className="absolute -right-2 -top-4 h-24 w-24 rounded-full border border-white/10" />
      <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15">
        {evening ? <Moon className="h-6 w-6 text-[#F3E7C6]" /> : <Sun className="h-6 w-6 text-[#FFF2C9]" />}
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="font-fraunces block text-[21px] font-bold leading-tight">{title}</span>
        <span className="mt-1 block text-[12px] text-white/85">{evening ? "Baada ya Alasiri hadi Magharibi" : "Baada ya Alfajiri hadi jua lipande"}</span>
        <span className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-white/95">Adhkar {total} <ArrowRight className="h-3.5 w-3.5" /></span>
      </span>
      <span aria-label={`${completed} kati ya ${total} adhkar zimekamilika`} className="relative grid h-[64px] w-[64px] shrink-0 place-items-center rounded-full p-[3px] text-center" style={{ background: `conic-gradient(#fff ${percent}%,rgba(255,255,255,0.28) ${percent}% 100%)` }}>
        <span className="grid h-full w-full place-items-center rounded-full bg-[#052E27]/25 font-fraunces text-[13px] font-bold leading-none">{completed}/{total}</span>
      </span>
    </Link>
  )
}

interface TasbihDhikr {
  id: string
  arabic: string
  transliteration: string
  meaning: string
}

// Tap-circle dhikr presets — each keeps its own saved count/target so
// switching and coming back resumes where the user left off.
const TASBIH_DHKR: TasbihDhikr[] = [
  { id: "subhanallah", arabic: "سُبْحَانَ اللَّهِ", transliteration: "SubhanAllah", meaning: "Ametakasika Allah" },
  { id: "alhamdulillah", arabic: "الْحَمْدُ لِلَّهِ", transliteration: "Alhamdulillah", meaning: "Sifa zote ni za Allah" },
  { id: "allahuakbar", arabic: "اللَّهُ أَكْبَرُ", transliteration: "Allahu Akbar", meaning: "Allah ni Mkuu kuliko vyote" },
  { id: "lailaha", arabic: "لَا إِلَٰهَ إِلَّا اللَّهِ", transliteration: "La ilaha illallah", meaning: "Hakuuna mungu ila Allah pekee" },
  { id: "astaghfirullah", arabic: "أَسْتَغْفِرُ اللَّهَ", transliteration: "Astaghfirullah", meaning: "Naomba msamaha kwa Allah" },
]

// "Baada ya Sala" sequence: the classical post-prayer dhikr 33 + 33 + 34,
// auto-advancing through the steps as each target is reached.
const SALA_STEPS = [
  { dhikrId: "subhanallah", target: 33 },
  { dhikrId: "alhamdulillah", target: 33 },
  { dhikrId: "allahuakbar", target: 34 },
] as const

const TASBIH_STORAGE_KEY = "tafakuri-tasbih-state-v2"
const LEGACY_TASBIH_STORAGE_KEY = "tafakuri-tasbih-state"

interface StoredTasbih {
  mode: "single" | "sala"
  dhikrId: string
  step: number
  counts: Record<string, number>
  targets: Record<string, number>
}

export function AdhkarMobileLanding({ categories, progressItems }: AdhkarMobileLandingProps) {
  const [mode, setMode] = useState<"single" | "sala">("single")
  const [dhikrId, setDhikrId] = useState("subhanallah")
  const [salaStep, setSalaStep] = useState(0)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [targets, setTargets] = useState<Record<string, number>>({})
  const [celebrationOpen, setCelebrationOpen] = useState(false)
  const [selectorOpen, setSelectorOpen] = useState(false)
  const selectorRef = useRef<HTMLDivElement>(null)
  const selectorTriggerRef = useRef<HTMLButtonElement>(null)
  const [progress, setProgress] = useState<Record<string, number>>({})
  const [tasbihReady, setTasbihReady] = useState(false)
  const morningItems = progressItems.filter((item) => item.slot === "asubuhi")
  const eveningItems = progressItems.filter((item) => item.slot === "jioni")
  const completedItems = (items: typeof progressItems) => items.filter((item) => (progress[item.id] ?? 0) >= item.count).length
  const morningCompleted = completedItems(morningItems)
  const eveningCompleted = completedItems(eveningItems)
  const other = categories.filter((category) => !["Asubuhi", "Jioni"].includes(category.name))

  const activeSession = mode === "sala" ? `sala-${salaStep}` : dhikrId
  const activeDhikr = TASBIH_DHKR.find((d) => d.id === (mode === "sala" ? SALA_STEPS[salaStep].dhikrId : dhikrId)) ?? TASBIH_DHKR[0]
  const activeTarget = mode === "sala" ? SALA_STEPS[salaStep].target : (targets[dhikrId] ?? 33)
  const activeCount = Math.min(activeTarget, counts[activeSession] ?? 0)

  useEffect(() => {
    const refresh = () => setProgress(readAdhkarProgress())
    const syncStorage = (event: StorageEvent) => {
      if (event.key === ADHKAR_PROGRESS_STORAGE_KEY) refresh()
    }
    refresh()
    window.addEventListener(ADHKAR_PROGRESS_EVENT, refresh)
    window.addEventListener("storage", syncStorage)
    return () => {
      window.removeEventListener(ADHKAR_PROGRESS_EVENT, refresh)
      window.removeEventListener("storage", syncStorage)
    }
  }, [])

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(TASBIH_STORAGE_KEY)
      if (raw) {
        const stored = JSON.parse(raw) as Partial<StoredTasbih>
        const validCounts: Record<string, number> = {}
        for (const [key, value] of Object.entries(stored.counts ?? {})) {
          if (typeof value === "number" && Number.isFinite(value) && value >= 0) validCounts[key] = Math.floor(value)
        }
        const validTargets: Record<string, number> = {}
        for (const [key, value] of Object.entries(stored.targets ?? {})) {
          if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 10000) validTargets[key] = value
        }
        setCounts(validCounts)
        setTargets(validTargets)
        if (stored.mode === "sala") setMode("sala")
        if (typeof stored.dhikrId === "string" && TASBIH_DHKR.some((d) => d.id === stored.dhikrId)) setDhikrId(stored.dhikrId)
        if (typeof stored.step === "number" && stored.step >= 0 && stored.step < SALA_STEPS.length) setSalaStep(stored.step)
      } else {
        // Migrate the legacy single-dhikr state into the per-dhikr shape.
        const legacyRaw = window.localStorage.getItem(LEGACY_TASBIH_STORAGE_KEY)
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw) as { count?: unknown; target?: unknown }
          if (typeof legacy.count === "number" && Number.isFinite(legacy.count)) {
            setCounts({ subhanallah: Math.max(0, Math.floor(legacy.count)) })
          }
          if (typeof legacy.target === "number" && Number.isInteger(legacy.target) && legacy.target >= 1 && legacy.target <= 10000) {
            setTargets({ subhanallah: legacy.target })
          }
          window.localStorage.removeItem(LEGACY_TASBIH_STORAGE_KEY)
        }
      }
    } catch {
      // Keep the defaults when browser storage is unavailable.
    } finally {
      setTasbihReady(true)
    }
  }, [])

  useEffect(() => {
    if (!tasbihReady) return
    try {
      window.localStorage.setItem(TASBIH_STORAGE_KEY, JSON.stringify({ mode, dhikrId, step: salaStep, counts, targets } satisfies StoredTasbih))
    } catch {
      // Tasbih remains usable even when browser storage is unavailable.
    }
  }, [mode, dhikrId, salaStep, counts, targets, tasbihReady])

  // Close the dhikr picker when tapping away or pressing Escape.
  useEffect(() => {
    if (!selectorOpen) return
    const handlePointerDown = (event: Event) => {
      if (selectorRef.current && !selectorRef.current.contains(event.target as Node)) setSelectorOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectorOpen(false)
        // Focus was inside the menu — return it to the trigger.
        selectorTriggerRef.current?.focus()
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [selectorOpen])

  const handleTasbihTap = () => {
    if (!tasbihReady || activeCount >= activeTarget) return
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(8)
    const next = activeCount + 1
    if (mode === "sala" && next === activeTarget && salaStep < SALA_STEPS.length - 1) {
      // Completed this step: advance with a fresh counter for the next one.
      setCounts((prev) => ({ ...prev, [activeSession]: next, [`sala-${salaStep + 1}`]: 0 }))
      setSalaStep(salaStep + 1)
      return
    }
    setCounts((prev) => ({ ...prev, [activeSession]: next }))
    if (next === activeTarget) setCelebrationOpen(true)
  }

  const handleDhikrChange = (id: string) => {
    setMode("single")
    setDhikrId(id)
    setCelebrationOpen(false)
  }

  const handleSalaMode = () => {
    // Re-selecting the already-active option must not wipe a sequence in
    // progress — only entering sala mode (or re-entering after another
    // mode) restarts it.
    if (mode === "sala") return
    setMode("sala")
    setSalaStep(0)
    // The step counter rewinds to 0, so the saved per-step counts must rewind
    // with it — otherwise a previously finished step 0 (33/33) would block taps.
    setCounts((prev) => {
      const next = { ...prev }
      for (let i = 0; i < SALA_STEPS.length; i++) next[`sala-${i}`] = 0
      return next
    })
    setCelebrationOpen(false)
  }

  const handleTargetChange = (value: number) => {
    setTargets((prev) => ({ ...prev, [dhikrId]: value }))
    setCounts((prev) => ({ ...prev, [dhikrId]: 0 }))
    setCelebrationOpen(false)
  }

  const handleReset = () => {
    setCounts((prev) => ({ ...prev, [activeSession]: 0 }))
    setCelebrationOpen(false)
  }

  return (
    <div className="lg:hidden">
      <div className="relative z-10 -mt-[56px]">
        <AdhkarFeature evening={false} completed={morningCompleted} total={morningItems.length} />
        <AdhkarFeature evening completed={eveningCompleted} total={eveningItems.length} />
      </div>

      <section className="mt-6">
        <h2 className="font-fraunces text-[21px] font-bold">Adhkar nyingine</h2>
        <div className="mt-3 space-y-2">
          {other.map((category) => {
            const visual = otherIcons[category.name] ?? { icon: Sparkles, tint: "#E8E2F3", color: "#5C4A9C" }
            const Icon = visual.icon
            return (
              <Link key={category.name} href={`/adhkar/${encodeURIComponent(category.name)}`} className="flex min-h-[64px] items-center gap-3 rounded-2xl border border-border bg-[var(--m-surface)] px-3 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[13px]" style={{ backgroundColor: visual.tint }}><Icon aria-hidden="true" className="h-5 w-5" style={{ color: visual.color }} /></span>
                <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-bold">{category.name}</span><span className="text-xs text-muted-foreground">Adhkar {category.count}</span></span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
              </Link>
            )
          })}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="font-fraunces text-[21px] font-bold">Tasbih</h2>
        <div className="mt-3 rounded-[24px] border border-border bg-[var(--m-surface)] p-5">
          <div ref={selectorRef} className="relative mb-4">
            <button
              type="button"
              ref={selectorTriggerRef}
              onClick={() => setSelectorOpen((open) => !open)}
              aria-expanded={selectorOpen}
              aria-controls={selectorOpen ? "tasbih-dhikr-menu" : undefined}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[14px] bg-[var(--m-greygreen)] px-4 py-2.5 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold text-[var(--m-ink-soft)]">Dhikri</span>
                <span className="block truncate text-sm font-bold text-[var(--m-ink)]">
                  {mode === "sala" ? "Baada ya Sala" : activeDhikr.transliteration}
                </span>
              </span>
              <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-[var(--m-ink-soft)] transition-transform ${selectorOpen ? "rotate-180" : ""}`} />
            </button>
            {selectorOpen && (
              <div id="tasbih-dhikr-menu" role="group" aria-label="Chagua dhikri" className="relative z-[60] mt-2 max-h-[264px] space-y-1.5 overflow-y-auto rounded-[16px] border border-border bg-[var(--m-surface)] p-2 shadow-[0_14px_30px_rgba(5,46,39,0.14)]">
                <TasbihOption
                  selected={mode === "sala"}
                  title="Baada ya Sala"
                  hint="33 + 33 + 34 kwa hatua"
                  onSelect={() => { handleSalaMode(); setSelectorOpen(false); selectorTriggerRef.current?.focus() }}
                />
                {TASBIH_DHKR.map((dhikr) => (
                  <TasbihOption
                    key={dhikr.id}
                    selected={mode === "single" && dhikrId === dhikr.id}
                    title={dhikr.transliteration}
                    hint={dhikr.meaning}
                    onSelect={() => { handleDhikrChange(dhikr.id); setSelectorOpen(false); selectorTriggerRef.current?.focus() }}
                  />
                ))}
              </div>
            )}
          </div>
          <p className="arabic-text text-center text-[34px] leading-[1.7] text-[var(--m-ink)]" dir="rtl">{activeDhikr.arabic}</p>
          <p className="text-center text-sm text-muted-foreground">{activeDhikr.meaning}</p>
          {mode === "sala" && (
            <p className="mt-2 flex items-center justify-center gap-2 text-center text-xs font-semibold text-primary">
              <span className="inline-flex gap-1" aria-hidden="true">
                {SALA_STEPS.map((step, index) => (
                  <span key={step.dhikrId} className={`h-1.5 w-1.5 rounded-full ${index < salaStep ? "bg-[#C8A04A]" : index === salaStep ? "bg-[#C8A04A]/55" : "bg-border"}`} />
                ))}
              </span>
              Hatua {salaStep + 1} kati ya {SALA_STEPS.length} · {activeDhikr.transliteration} {activeTarget}
            </p>
          )}
          <button
            type="button"
            onClick={handleTasbihTap}
            aria-label={`Tasbih ${activeDhikr.transliteration}: ${activeCount} kati ya ${activeTarget}. Gusa duara kuongeza hesabu`}
            aria-live="polite"
            disabled={!tasbihReady || activeCount >= activeTarget}
            className="mx-auto my-4 grid h-[156px] w-[156px] select-none place-items-center rounded-full p-[8px] shadow-[0_0_0_3px_rgba(255,255,255,1),0_0_0_5px_rgba(200,160,74,0.6),0_16px_32px_rgba(5,46,39,0.3)] transition-transform duration-150 ease-out touch-manipulation hover:scale-[1.02] active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:opacity-90"
            style={{ background: `conic-gradient(#C8A04A ${Math.min(100, (activeCount / activeTarget) * 100)}%, var(--m-greygreen) 0)` }}
          >
            <span className={`grid h-full w-full place-items-center rounded-full bg-[var(--m-surface)] font-fraunces font-bold leading-none text-primary shadow-[inset_0_2px_10px_rgba(5,46,39,0.12)] ${activeTarget >= 100 ? "text-[28px]" : "text-[36px]"}`}>{activeCount}/{activeTarget}</span>
          </button>
          <p className="mx-auto inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--m-chokaa)] px-3 py-2 text-center text-xs font-semibold text-primary">
            <Pointer aria-hidden="true" className="h-3.5 w-3.5" />
            Gusa duara kuhesabu · lengo {activeTarget}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-dashed border-border pt-3">
            <Button type="button" variant="secondary" onClick={handleReset} className="min-h-11 rounded-full px-4">
              <RotateCcw className="mr-1.5 h-4 w-4" /> Anza upya
            </Button>
            {mode === "sala" ? (
              <span className="flex min-h-11 items-center rounded-full bg-[var(--m-chokaa)] px-3 text-xs font-semibold text-primary">
                Lengo {activeTarget} · limepangwa
              </span>
            ) : (
              <label className="flex min-h-11 items-center gap-2 rounded-full bg-[var(--m-chokaa)] px-3 text-xs font-semibold text-primary">
                Lengo
                <select aria-label="Chagua lengo la tasbih" value={activeTarget} onChange={(event) => handleTargetChange(Number(event.target.value))} className="min-h-9 rounded-full border-0 bg-[var(--m-surface)] px-2 text-xs font-bold text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  {[33, 100, 1000].map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>
            )}
          </div>
        </div>
      </section>

      <Dialog open={celebrationOpen} onOpenChange={setCelebrationOpen}>
        <DialogContent className="max-w-sm rounded-[24px] border-[var(--m-line)] p-6">
          <div aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--m-sand)] text-[var(--m-amber)]">
            <Sparkles className="h-7 w-7" />
          </div>
          <div className="text-center">
            <DialogTitle className="font-fraunces text-2xl text-[var(--m-wino)]">
              {mode === "sala" ? "Alhamdulillah! Tasbih ya Baada ya Sala Umekamilika" : "Alhamdulillah! Hongera!"}
            </DialogTitle>
            <DialogDescription className="mt-3 text-sm leading-relaxed text-[var(--m-ink-soft)]">
              {mode === "sala"
                ? "Umekamilisha 33 + 33 + 34. Mwenyezi Mungu akubali dhikri yako, akupe utulivu moyoni na akuongezee kheri. Aamiin."
                : `Umefikisha lengo lako la tasbih la ${activeTarget}. Mwenyezi Mungu akubali dhikri yako, akupe utulivu moyoni na akuongezee kheri. Aamiin.`}
            </DialogDescription>
          </div>
          <Button type="button" onClick={() => setCelebrationOpen(false)} className="min-h-11 w-full rounded-full">Aamiin</Button>
        </DialogContent>
      </Dialog>
    </div>
  )
}
