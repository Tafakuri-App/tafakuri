export function BismillahCard() {
  return (
    <div className="mb-2 flex flex-col items-center gap-2 rounded-xl border border-primary/15 bg-gradient-to-br from-primary/8 to-primary/3 px-4 py-6 max-lg:rounded-[20px] max-lg:border-[#C8A04A]/35 max-lg:bg-[var(--m-surface)] max-lg:px-4 max-lg:py-5 max-lg:shadow-[0_10px_24px_rgba(5,46,39,0.10)]">
      <p className="arabic-text text-center text-3xl leading-loose text-foreground max-lg:text-[27px] max-lg:leading-[1.9] max-lg:text-[var(--m-ink)]">
        بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
      </p>
      <p className="text-center text-sm text-muted-foreground max-lg:text-[13px]">
        Kwa jina la Mwenyezi Mungu, Mwingi wa rehema, Mwenye kurehemu
      </p>
    </div>
  )
}
