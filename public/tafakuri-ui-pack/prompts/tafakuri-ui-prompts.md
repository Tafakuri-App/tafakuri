# Tafakuri – Prompt Kit for AI UI Generators

Use **Prompt 0 (design system)** first in every generation, then add one page prompt.
Attach `tafakuri-nyumbani-mobile.png` as the visual reference for every page so the style stays consistent.

---

## Prompt 0 – Design system (paste before every page)

```
Design a Swahili Islamic knowledge PWA called "Tafakuri" (tagline: "Maarifa ya Kiislamu kwa Kiswahili").
All UI text is in Kiswahili. Mobile-first, then tablet and desktop.

COLORS
- Zumaridi (primary emerald): #0B5D4B
- Usiku (deep night green, headers and hero): #052E27
- Chokaa (page background, cool limestone): #F1F4EE
- Dhahabu (gold accent, borders, primary button on dark): #C8A04A
- Wino (text): #11302A, Ukungu (secondary text): #5E7A72, Mstari (borders): #DCE5DE
- White cards #FFFFFF. Category tints: mint #DDF0E7, sand #F7ECCF, sky #E3ECF6, clay #F6E4DC, lilac #E8E2F3, teal #DCEFEF.

TYPOGRAPHY
- Headings: Fraunces 700 (serif). Body/UI: Plus Jakarta Sans 400/500/600/700.
- Arabic (Qur'an, Hadith, Dua): Amiri, right-to-left, line-height 1.9–2.0, sizes 23–31px on mobile.
- Sentence case everywhere, no all-caps labels.

SHAPE LANGUAGE
- Signature element: a MIHRAB ARCH (top corners fully rounded, ~150px radius) with a 1.5px gold border and an inner 1px gold line at 40% opacity. Use it ONLY for the daily Aya card (and the main Arabic card on detail pages).
- Hero/header areas use #052E27 with a faint 8-point star (khatam) pattern in gold at 13% opacity.
- Cards: radius 18–20px, 1px #DCE5DE border, no heavy shadows. Hadith/quote cards get a 4px gold bar on the left edge.
- Pill chips radius 999px. Buttons height 46px, radius 14px.
- Icons: 2px outline icons, rounded caps, each inside a 44px tinted rounded square.

NAVIGATION
- Mobile: floating bottom bar, night green #052E27, radius 26px, 1px gold border at 35% opacity, 66px high, 5 items: Nyumbani, Dua, Qur'ani (center), Hadith, Zaidi. Inactive = muted green-grey #8FB1A6. Active item = gold icon, white label and a small gold tab on the top edge. The center Qur'ani item is a raised gold mihrab-arch button (58x68px, 4px limestone border like a cut-out) sitting ~34px above the bar, with a dark book icon and a gold label.
- Tablet (≥768px): left icon rail with labels (Vitabu, Adhkar and Makala live in the sidebar and under Zaidi). Desktop (≥1100px): fixed 260px left sidebar (Nyumbani, Qur'ani, Hadith, Dua, Adhkar, Vitabu, Makala, Alama/Profile) + top search bar; content max-width 1180px.

PRINCIPLES
- Calm, respectful, readable. Arabic text is the hero, translation is secondary. Gold is used sparingly.
- Touch targets ≥44px, visible focus states, support dark mode (night green #052E27 surfaces, gold accents), respects reduced motion.
- No photos of people. Decoration only through geometric Islamic patterns and arches.
```

---

## Prompt 1 – Nyumbani (Home) – MOBILE 390px

```
Using the Tafakuri design system, create the HOME screen ("Nyumbani"), mobile 390px wide, one long scrolling page:

1. Top bar on #052E27: the attached Tafakuri logo icon (crescent + mosque arch + open book, soft periwinkle-blue background) cropped to the icon only, in a 40px rounded square with a 1.5px gold border; title "Tafakuri" (Fraunces) with subtitle "Maarifa ya Kiislamu kwa Kiswahili"; on the right a prayer-time pill (no search icon): gold clock icon, small label "Adhuhuri" and bold gold time "12:30" in Fraunces, pill has a faint white fill and a 1px gold border at 45% opacity, radius 14px. The pill always shows the NEXT prayer (Alfajiri, Adhuhuri, Alasiri, Magharibi, Isha) and its time; tapping opens the full prayer-times screen.
2. Hero on #052E27 with faint star pattern: small greeting "Assalamu alaykum, Jmj" (use the logged-in user's name, no emoji), H1 "Karibu Tafakuri" (30px Fraunces), paragraph "Jifunze Qur'ani, Hadith, Dua na maarifa mengine ya Kiislamu kwa Kiswahili.", two outlined gold chips: "Jumapili, 15 Nov 2026" (calendar icon) and the Hijri date "Jumada II 1448" (moon icon). Two buttons side by side: gold filled "Soma Qur'ani" with book icon, and outlined white "Soma Adhkar".
3. "Aya ya Leo" card overlapping the hero by ~56px, shaped as a mihrab arch with gold double border: gold star + "Aya ya Leo", caption "Tafakuri ya Leo", Arabic "لِنُرِيَكَ مِنْ ءَايَٰتِنَا ٱلْكُبْرَى" (Amiri 31px, centered), translation "Ili tukuonyeshe baadhi ya ishara zetu kubwa.", mint reference pill "Ta-Ha (20:23)", dashed divider, three pill actions with icons: Hifadhi, Nakili, Shiriki, then link "Soma zaidi kwenye Sura ›".
4. "Hadith ya Leo" card: gold left bar, header row with star + "Hadith ya Leo" and sand pill "Akhlaq", Arabic "الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ" (Amiri 23px), translation "Muislamu ni yule ambaye Waislamu wengine wanasalimika kutoka kwa ulimi wake na mkono wake.", small grey "Msimuliaji: Abdullah bin Amr" and "Chanzo: Sahih Bukhari 10, Sahih Muslim 40", then Hifadhi / Nakili / Shiriki chips.
5. Section "Gundua" (Fraunces 21px): 4x2 grid of quick tiles (white, radius 16px, 1px border). Each tile = 46px tinted rounded icon (Lucide outline, 22px) + 11.5px label. Order and tones: Qur'ani (BookOpen, emerald), Hadith (Scroll, amber), Dua (HandHeart, rose), Adhkar (Sparkles, violet), Vitabu (Library, indigo), Sauti (Headphones, sky), Video (Video, red), Makala (FileText, teal). Routes: /quran /hadith /dua /adhkar /vitabu /sauti /video /articles.
6. "Makala za Hivi Karibuni" with link "Zote ›": horizontal scrolling article cards (250px wide) with a 112px emerald / gold / blue gradient thumbnail carrying a category pill (Imani, Ibada, Akhlaq), bold title and "Dakika 4 za kusoma".
7. Floating bottom nav (leave ~100px empty space at the bottom so it never covers content). No footer and no "Vifungu" section on this screen. Nav items: Nyumbani (active), Dua, Qur'ani (raised gold arch in center), Hadith, Zaidi.
Output a full-page PNG-style layout, pixel-clean, matching the attached reference image.
```

## Prompt 1b – Nyumbani – TABLET (820px) and DESKTOP (1440px)

```
Adapt the attached Tafakuri Nyumbani mobile design.

TABLET 820px: left icon rail (72px) replaces the bottom bar. Hero becomes two columns: greeting + CTAs on the left, mihrab-arch "Aya ya Leo" card on the right (no overlap needed). "Hadith ya Leo" full width under it. Article cards in a 2-column grid.

DESKTOP 1440px: fixed 260px #052E27 sidebar with logo and the 8 nav links (Nyumbani, Qur'ani, Hadith, Dua, Adhkar, Vitabu, Makala, Alama) and gold active indicator; top bar with wide search field, Hijri/Gregorian date chip and profile button. Main area max 1180px: row 1 = hero text (left, 5 cols) + arch Aya ya Leo (right, 7 cols); row 2 = Hadith ya Leo (left) + "Endelea kusoma" resume card (right); row 3 = latest articles in a 3-column grid. No footer, no Vifungu section. Keep the same colors, arch motif, and typography.
```

---

## Page prompts (use after Prompt 0 + reference image)


## Route map and tile tones (from the app code)

| Route | Tile | Lucide icon | Tone | Mockup file |
|---|---|---|---|---|
| / | Nyumbani | Home | n/a | 01-tafakuri-nyumbani-mobile.png |
| /quran | Qur'ani | BookOpen | emerald #DDF0E7 / #0B5D4B | 02-tafakuri-quran-mobile.png |
| /hadith | Hadith | Scroll | amber #F7ECCF / #9A7516 | 03-tafakuri-hadith-mobile.png |
| /dua | Dua | HandHeart | rose #F9E1E6 / #B83A5A | 04-tafakuri-dua-mobile.png |
| /adhkar | Adhkar | Sparkles | violet #E8E2F3 / #5C4A9C | 05-tafakuri-adhkar-mobile.png |
| /vitabu | Vitabu | Library | indigo #E0E5F7 / #3F4FA5 | 06-tafakuri-vitabu-mobile.png |
| /sauti | Sauti | Headphones | sky #E1EFFA / #2578B5 | 07-tafakuri-sauti-mobile.png |
| /video | Video | Video | red #FBE1DD / #C03A2B | 08-tafakuri-video-mobile.png |
| /articles | Makala | FileText | teal #DCEFEF / #1D7A7A | 09-tafakuri-makala-mobile.png |

Bottom nav (5 items): Nyumbani, Dua, Qur'ani (raised gold arch), Hadith, Zaidi. Adhkar, Vitabu, Sauti, Video and Makala are reached from the "Gundua" tiles and from Zaidi, so on those screens the Zaidi item is the active one.

Shared page pattern: night-green header with star pattern (title Fraunces 30px, subtitle, optional search field), then either an overlapping hero card (arch for Aya/Dua of the day, flat gold for resume, gradient for Adhkar and Sauti) or a chips row, then content cards. Always leave ~104px empty at the bottom for the floating nav.

---

## Page prompts (use after Prompt 0 + the matching PNG)

### Qur'ani (/quran)  (02-tafakuri-quran-mobile.png)
```
Using the Tafakuri design system and the attached reference, create the QUR'ANI list screen, mobile 390px. Standard top bar + header on #052E27: H1 "Qur'ani Tukufu", subtitle "Soma na jifunze Qur'ani kwa Kiswahili", search field "Tafuta sura au aya". Overlapping the header by 56px: a flat gold resume card (gradient #D8B25C to #B38A35, radius 22px) with small "Endelea kusoma", Fraunces 24px "Al-Kahf", "Aya 10 kati ya 110", thin progress bar, dark pill button "Endelea" with book icon, and a large faint Arabic watermark "الكهف" at the right. Below: segmented tabs "Sura | Juzuu | Alama" (active = white pill). Then surah rows (white cards, radius 16px): 42px 8-point-star outline badge with the sura number (emerald), bold Latin name, grey line "meaning · Makka/Madina · Aya N", Arabic sura name on the right (Amiri 24px). Rows: 1 Al-Fatiha (Ufunguzi, Makka, 7, الفاتحة), 2 Al-Baqara (Ng'ombe Jike, Madina, 286, البقرة), 3 Al-Imran (Familia ya Imran, Madina, 200, آل عمران), 4 An-Nisa (Wanawake, Madina, 176, النساء), 18 Al-Kahf (Pango, Makka, 110, الكهف), 20 Ta-Ha (Ta-Ha, Makka, 135, طه), 36 Ya-Sin (Makka, 83, يس), 67 Al-Mulk (Ufalme, Makka, 30, الملك). Bottom nav with the raised Qur'ani arch (label white).
Also design the READER: sticky bar (back, sura name, settings), each aya in a white card with Arabic Amiri 28px, translation, aya-number medallion, actions (Hifadhi, Nakili, Shiriki, Sikiliza); settings sheet with font-size slider, translation toggle, night mode.
```

### Hadith (/hadith)  (03-tafakuri-hadith-mobile.png)
```
Create the HADITH screen, mobile 390px. Header on #052E27: H1 "Hadith", subtitle "Mafundisho ya Mtume Muhammad (S.A.W)", search field "Tafuta hadith, msimuliaji au chanzo" (compact header, no overlap). Chips row: Zote (active, emerald fill), Akhlaq, Imani, Ibada, Familia, Elimu. Then hadith cards (white, radius 20px, 4px gold bar on the left edge): top row = star + "Hadith ya Leo" (first card) or the hadith title, and a sand category pill on the right; Arabic (Amiri 23px, right aligned); Kiswahili translation; grey "Msimuliaji: …" and "Chanzo: …"; chips Hifadhi / Nakili / Shiriki. Cards: Hadith ya Leo (Akhlaq, Abdullah bin Amr, Sahih Bukhari 10, Sahih Muslim 40); Nia (Imani, "إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ", "Hakika matendo hutegemea nia.", Umar bin Al-Khattab, Sahih Bukhari 1, Sahih Muslim 1907); Dini ni nasaha (Akhlaq, "الدِّينُ النَّصِيحَةُ", Tamim Ad-Dari, Sahih Muslim 55); Aseme jema (Akhlaq, Abu Hurayra, Sahih Bukhari 6018, Sahih Muslim 47). Nav with Hadith active.
Detail screen: large Arabic, narrator chain, "Maelezo", "Hadith zinazohusiana".
```

### Dua (/dua)  (matches tafakuri-dua-mobile.png)
```
Using the Tafakuri design system and the attached Dua reference image, create the DUA screen, mobile 390px, one long scrolling page. Same top bar as Nyumbani (logo icon, title, Adhuhuri 12:30 pill) and same floating bottom nav with "Dua" active (gold icon, white label, gold tab on top edge) and the raised gold Qur'ani arch in the center.

1. Header on #052E27 with faint star pattern: H1 "Dua" (Fraunces 30px), subtitle "Dua za kila siku kwa kila hali", then a search field (48px high, radius 14px, faint white fill, 1px gold border at 40%) with search icon and placeholder "Tafuta dua, mfano: kulala". Search lives here because the top bar has no search icon.
2. "Dua ya Leo" mihrab-arch card overlapping the header by ~56px (gold double border): gold star + "Dua ya Leo", caption "Dua ya kuomba mema ya dunia na Akhera", Arabic "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ" (Amiri 31px, centered), translation "Ewe Mola wetu! Tupe mema duniani na mema Akhera, na utulinde na adhabu ya Moto.", mint pill "Al-Baqara (2:201)", dashed divider, action row: emerald filled pill "Sikiliza" with play icon, then three 34px round icon buttons (Hifadhi, Nakili, Shiriki).
3. Section "Makundi ya Dua" (Fraunces 21px): 2-column grid of 8 compact tiles (white, radius 16px, 1px border). Each tile = 40px tinted icon square on the left + bold name + small grey "Dua 12" (count). Tiles: Asubuhi (sand, sun), Jioni (lilac, moon), Kula na Kunywa (clay, cutlery), Kusafiri (sky, car), Kulala (teal, bed), Msikitini (mint, dome), Ugonjwa (clay, plus), Mvua (sky, rain cloud).
4. Section "Dua Maarufu" with link "Zote ›": vertical list of cards with gold left bar. Each card: bold Kiswahili title, small mint category pill, Arabic line (Amiri 20px, right-aligned, RTL), bookmark icon top-right. Items: Kuamka usingizini (Asubuhi) "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا"; Kabla ya kula (Kula na Kunywa) "بِسْمِ اللَّهِ"; Kuingia msikitini (Msikitini) "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ"; Kabla ya kulala (Kulala) "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا".
5. Leave ~100px empty at the bottom for the floating nav. No footer.
```

**Dua detail screen**
```
Create the dua detail screen: sticky top bar (back arrow, dua title, bookmark). Large mihrab-arch card with the Arabic dua (Amiri 30px). Under it: transliteration in italic grey, Kiswahili meaning, source pill (e.g. "Sahih Bukhari" or the sura and aya). Audio player strip (play, progress, speed 1x). A "Rudia" counter: big circular tap target in emerald with a gold progress ring and count like 3/33. Actions: Hifadhi, Nakili, Shiriki. At the bottom: "Dua zinazohusiana" as horizontal cards. Same floating nav with Dua active.
```

### Adhkar (/adhkar)  (05-tafakuri-adhkar-mobile.png)
```
Create the ADHKAR screen, mobile 390px. Header on #052E27: H1 "Adhkar", subtitle "Adhkar za asubuhi, jioni na zaidi". Two large stacked cards overlapping the header: "Adhkar za Asubuhi" (sunrise gradient gold #D8B25C to #5E9A6B to #0B5D4B, sun icon, subtitle "Baada ya Alfajiri hadi jua lipande", progress ring "12/30") and "Adhkar za Jioni" (night gradient #0B3B5A to #052E27, moon icon, "Baada ya Alasiri hadi Magharibi", gold ring "0/30"). Section "Adhkar nyingine": list rows with tinted 42px icon, title, count, chevron: Baada ya Swala (Adhkar 9), Kabla ya Kulala (12), Kila Siku (20), Baada ya Wudhu (4). Section "Tasbih": white card with Arabic "سُبْحَانَ اللَّهِ" (Amiri 36px), "Ametakasika Allah", a 156px circular counter (gold conic progress ring, big Fraunces number 24 in emerald), hint "Gusa mduara kuhesabu · lengo 33", pills "Anza upya" and "Inayofuata ›". Nav with Zaidi active.
```

### Vitabu (/vitabu)  (06-tafakuri-vitabu-mobile.png)
```
Create the VITABU screen, mobile 390px. Compact header with H1 "Vitabu", subtitle "Soma na pakua vitabu vya Kiislamu", search "Tafuta kitabu au mwandishi". Chips: Zote, Fiqh, Tafsiri, Hadith, Historia, Watoto. Section "Vitabu vipya" with link "Vyote ›": 2-column grid of book cards (white, radius 18px). Cover 158px tall: gradient (emerald, gold, navy, wine, teal, purple) with a white 8-point-star pattern at 22% opacity, Fraunces 17px title bottom-left and small author. Below the cover: "Kurasa 120 · PDF 2.4 MB", emerald button "Soma" and a 34px download icon button. Books: Misingi ya Imani, Fiqh ya Swala, Tafsiri ya Juzuu Amma, Historia ya Mtume, Hadith Arobaini (Imam An-Nawawi), Hadithi za Manabii kwa Watoto. Nav with Zaidi active.
Detail: big cover, summary, details row (kurasa, lugha, ukubwa), gold "Soma sasa", secondary "Pakua".
```

### Sauti (/sauti)  (07-tafakuri-sauti-mobile.png)
```
Create the SAUTI (audio) screen, mobile 390px. Header on #052E27: H1 "Sauti", subtitle "Sikiliza Qur'ani, dua na mihadhara". Overlapping now-playing card (gradient #0B4A3D to #052E27, 1px gold border at 50%, radius 22px): small gold "Sikiliza sasa", Fraunces 22px "Surat Al-Mulk", "Qur'ani · Dakika 8", a waveform of ~46 thin vertical bars (played part gold, rest gold at 35%), times 03:12 / 08:05 and a 54px gold circular pause button. Tabs: Qur'ani (active) | Mihadhara | Dua | Adhkar. Track rows (white, radius 16px): 44px mint circle with emerald play triangle, bold title, grey "Qur'ani · Dakika 22", emerald duration, three-dot menu. Tracks: Surat Ya-Sin 22:10, Surat Ar-Rahman 14:20, Surat Al-Kahf 31:05, Adhkar za Asubuhi 09:12, Dua za Kila Siku 12:40. A mini player docked above the bottom nav: #052E27 card, gold round pause, "Surat Al-Mulk", "Inacheza · 03:12 / 08:05", thin gold progress line. Leave ~170px empty at the bottom. Nav with Zaidi active.
```

### Video (/video)  (08-tafakuri-video-mobile.png)
```
Create the VIDEO screen, mobile 390px. Header on #052E27: H1 "Video", subtitle "Video za mafundisho ya Kiislamu kwa Kiswahili". Overlapping featured video card (white, radius 20px): 190px 16:9 thumbnail (emerald gradient with star pattern), centered 46px white round play button, duration badge "18:40" bottom-right; below title "Jinsi ya kuswali Swala ya Alfajiri hatua kwa hatua" and grey "Elimu · Dakika 18 · Mara 12,400". Chips: Zote, Mihadhara, Elimu, Watoto, Hajj na Umra. Section "Video mpya" with "Zote ›": horizontal video rows (white card, radius 16px): 128x80px thumbnail with small play button and duration badge, 2-line bold title, grey "Category · Dakika N". Rows: Tafsiri ya Surat Al-Fatiha, Adabu za kula na kunywa, Hadithi za Manabii: Nabii Nuhu, Fadhila za siku ya Ijumaa, Mwongozo wa Hajj na Umra. Nav with Zaidi active.
Player screen: 16:9 player at the top (sticky), title, channel, Hifadhi/Shiriki/Pakua, "Video zinazohusiana".
```

### Makala (/articles)  (09-tafakuri-makala-mobile.png)
```
Create the MAKALA screen, mobile 390px. Header on #052E27: H1 "Makala", subtitle "Makala za Kiislamu kwa Kiswahili", search "Tafuta makala". Overlapping featured article card (white, radius 22px): 170px emerald gradient thumbnail with star pattern and a white category pill "Imani" bottom-left; Fraunces 20px title "Umuhimu wa kutafakari aya za Qur'ani kila siku", grey 2-line summary, "Dakika 4 za kusoma · 12 Nov 2026". Chips: Zote, Imani, Ibada, Akhlaq, Familia, Elimu. Section "Makala za hivi karibuni": rows (white, radius 16px) with 88px square gradient thumbnail + category pill, bold title, 2-line grey summary, "Dakika N · date". Nav with Zaidi active.
Article detail: hero, Fraunces 28px title, author row, body Jakarta 16px line-height 1.75, Arabic quotes in sand blockquotes (Amiri), sticky share/save bar, related articles.
```

### Zaidi / Alama (/profile)
```
Create "Zaidi" screen. Profile header on #052E27 with avatar initials, name, "Ingia / Jisajili" button when logged out. Quick cards: Alama zangu (saved), Historia ya kusoma, Mipangilio. Settings list rows with icons: Lugha, Hali ya usiku, Ukubwa wa maandishi, Arifa za kila siku, Sakinisha programu (PWA install banner in gold), Kuhusu Sisi, Wasiliana Nasi, Sera ya Faragha, Masharti, Maswali (FAQ). Footer with version and "Mradi huria kwa Umma wa Kiislamu".
```

### Tafuta (/search)
```
Create search screen: large search field at top with mic icon, recent searches chips, filter tabs (Zote, Qur'ani, Hadith, Dua, Makala, Vitabu), result rows with type icon, highlighted keyword, and source line. Empty state: arch illustration with text "Andika neno la kutafuta, mfano: subira".
```

---

## Tips for consistent results
1. Always attach the PNG reference and Prompt 0.
2. Ask generator: "Keep exact hex colors and fonts; do not use stock photos; keep Arabic RTL."
3. Generate one page at a time, then ask for tablet and desktop versions using Prompt 1b.
4. Note: the Hijri date in the mockup is a placeholder; compute it live in the app (Intl.DateTimeFormat with `islamic-umalqura` calendar).
