// Curated Quran.com resource catalogs (api.quran.com/api/v4).
// Ids are verified against /resources/translations and /resources/recitations;
// keeping them static means the reader never spends a round-trip discovering
// resources before it can render.

export interface TranslationOption {
  /** Quran.com resource id (used in ?translations=). */
  id: number
  /** Short display label for the picker. */
  label: string
  /** Translator/author shown under the verse text. */
  author: string
  language: "sw" | "en" | "tr"
}

export const TRANSLATIONS: TranslationOption[] = [
  { id: 49, label: "Kiswahili — Barwani", author: "Ali Muhsin Al-Barwani", language: "sw" },
  {
    id: 231,
    label: "Kiswahili — Abu Bakr & Khamis",
    author: "Dr. Abdullah Muhammad Abu Bakr & Sheikh Nasir Khamis",
    language: "sw",
  },
  { id: 20, label: "Kiingereza — Saheeh Intl", author: "Saheeh International", language: "en" },
  { id: 22, label: "Kiingereza — Yusuf Ali", author: "Abdullah Yusuf Ali", language: "en" },
  { id: 19, label: "Kiingereza — Pickthall", author: "Marmaduke Pickthall", language: "en" },
  { id: 85, label: "Kiingereza — Abdel Haleem", author: "M.A.S. Abdel Haleem", language: "en" },
  { id: 57, label: "Transliteration", author: "Latin transliteration", language: "tr" },
]

export const DEFAULT_TRANSLATION_ID = 49

export interface ReciterOption {
  /** Quran.com recitation id (used in ?audio=). */
  id: number
  /** Full display name (pickers, settings rows). */
  name: string
  /** Compact name for pills and mini-player labels. */
  short: string
  /** Two-letter avatar initials (mockup ".av"). */
  initials: string
  /** Recitation style label (Murattal / Mujawwad / Muallim), when it has one. */
  style?: string
  /** Arabic name shown in the qari rows (mockup ".ar"). */
  arabicName?: string
}

// All 12 Quran.com recitations (verified against /resources/recitations),
// ordered by popularity: the mockup's featured four first, then the rest.
export const RECITERS: ReciterOption[] = [
  { id: 7, name: "Mishary Alafasy", short: "Alafasy", initials: "MA", style: "Murattal", arabicName: "مشاري العفاسي" },
  { id: 2, name: "AbdulBaset AbdulSamad", short: "AbdulBaset", initials: "AB", style: "Murattal", arabicName: "عبد الباسط عبد الصمد" },
  { id: 1, name: "AbdulBaset AbdulSamad", short: "AbdulBaset", initials: "AB", style: "Mujawwad", arabicName: "عبد الباسط عبد الصمد" },
  { id: 3, name: "Abdur-Rahman as-Sudais", short: "as-Sudais", initials: "AS", arabicName: "عبد الرحمن السديس" },
  { id: 10, name: "Sa'ud ash-Shuraym", short: "ash-Shuraym", initials: "SS", arabicName: "سعود الشريم" },
  { id: 6, name: "Mahmoud Khalil Al-Husary", short: "Al-Husary", initials: "MH", arabicName: "محمود خليل الحصري" },
  { id: 12, name: "Mahmoud Khalil Al-Husary", short: "Al-Husary", initials: "MH", style: "Muallim", arabicName: "محمود خليل الحصري" },
  { id: 9, name: "Mohamed Siddiq al-Minshawi", short: "al-Minshawi", initials: "MM", style: "Murattal", arabicName: "محمد صديق المنشاوي" },
  { id: 8, name: "Mohamed Siddiq al-Minshawi", short: "al-Minshawi", initials: "MM", style: "Mujawwad", arabicName: "محمد صديق المنشاوي" },
  { id: 4, name: "Abu Bakr al-Shatri", short: "al-Shatri", initials: "Sh", arabicName: "أبو بكر الشاطري" },
  { id: 11, name: "Mohamed al-Tablawi", short: "al-Tablawi", initials: "MT", arabicName: "محمد الطبلاوي" },
  { id: 5, name: "Hani ar-Rifai", short: "ar-Rifai", initials: "HR", arabicName: "هاني الرفاعي" },
]

export const DEFAULT_RECITER_ID = 7

export function translationById(id: number): TranslationOption | undefined {
  return TRANSLATIONS.find((t) => t.id === id)
}

export function reciterById(id: number): ReciterOption | undefined {
  return RECITERS.find((r) => r.id === id)
}
