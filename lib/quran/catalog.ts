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
  name: string
}

export const RECITERS: ReciterOption[] = [
  { id: 7, name: "Mishari Rashid al-Afasy" },
  { id: 2, name: "AbdulBaset AbdulSamad (Murattal)" },
  { id: 3, name: "Abdur-Rahman as-Sudais" },
  { id: 6, name: "Mahmoud Khalil Al-Husary" },
  { id: 9, name: "Mohamed Siddiq al-Minshawi" },
  { id: 4, name: "Abu Bakr al-Shatri" },
  { id: 10, name: "Sa'ud ash-Shuraym" },
]

export const DEFAULT_RECITER_ID = 7

export function translationById(id: number): TranslationOption | undefined {
  return TRANSLATIONS.find((t) => t.id === id)
}

export function reciterById(id: number): ReciterOption | undefined {
  return RECITERS.find((r) => r.id === id)
}
