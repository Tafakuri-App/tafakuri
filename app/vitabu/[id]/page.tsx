import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { mapBook } from "@/lib/mappers"
import { BookActions } from "@/components/vitabu/book-actions"
import { PdfReader } from "@/components/vitabu/pdf-reader"
import { Badge } from "@/components/ui/badge"
import { CategoryBadges } from "@/components/ui/category-badges"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { BookOpen, Calendar, ChevronLeft, User } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

interface Props {
  params: Promise<{ id: string }>
}

export default async function BookReaderPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: bookRow } = await supabase.from("media_items").select("*").eq("id", id).eq("type", "book").maybeSingle()
  if (!bookRow) notFound()

  const book = mapBook(bookRow)

  return (
    <div className="container mx-auto max-w-5xl px-4 py-6 max-lg:pb-10 max-lg:pt-0">
      {/* Mobile book header: dark patterned band, followed by an overlapping cover/details card. */}
      <header className="star-pattern -mx-4 bg-[#052E27] px-4 pb-[74px] pt-3 text-white lg:hidden">
        <Link href="/vitabu" className="tap inline-flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-[#A9C9BF]">
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          Vitabu
        </Link>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#C8A04A]">Maktaba ya Kiislamu</p>
        <h1 className="font-fraunces mt-1 line-clamp-2 text-[25px] font-bold leading-[1.2]">{book.title}</h1>
        {book.categories.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {book.categories.slice(0, 3).map((category) => (
              <span key={category} className="rounded-full border border-[#C8A04A]/35 bg-white/[0.08] px-2.5 py-1 text-[10.5px] font-semibold text-[#F3E7C6]">{category}</span>
            ))}
          </div>
        )}
      </header>

      <Card className="relative z-10 mb-6 overflow-hidden border-primary/15 max-lg:-mt-[56px] max-lg:rounded-[22px] max-lg:border-[var(--m-line)] max-lg:shadow-[0_12px_28px_rgba(5,46,39,0.14)]">
        {/* Compact mobile cover and metadata card */}
        <CardContent className="hidden p-3 max-lg:block">
          <div className="flex items-start gap-3">
            <div className="relative h-[154px] w-[108px] flex-none overflow-hidden rounded-[14px] bg-[var(--m-chokaa)] shadow-sm">
              {book.coverUrl ? (
                <Image src={book.coverUrl} alt={`Jalada la ${book.title}`} fill sizes="108px" className="object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-primary/40"><BookOpen aria-hidden="true" className="h-10 w-10" /></div>
              )}
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <p className="flex items-start gap-1.5 text-[12px] font-semibold leading-snug text-[#34564C]">
                <User aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 flex-none" />
                <span className="line-clamp-2">{book.author}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {book.publishedYear && <span className="inline-flex items-center gap-1 rounded-full bg-[var(--m-chokaa)] px-2 py-1 text-[10.5px] font-semibold text-[var(--m-ink-soft)]"><Calendar aria-hidden="true" className="h-3 w-3" />{book.publishedYear}</span>}
                {book.totalPages && <span className="inline-flex items-center gap-1 rounded-full bg-[var(--m-chokaa)] px-2 py-1 text-[10.5px] font-semibold text-[var(--m-ink-soft)]"><BookOpen aria-hidden="true" className="h-3 w-3" />{book.totalPages} kurasa</span>}
              </div>
              <p className="mt-2.5 line-clamp-4 text-[11.5px] leading-[1.55] text-muted-foreground">{book.description}</p>
            </div>
          </div>
          <Separator className="my-3" />
          <BookActions book={book} />
        </CardContent>

        {/* Desktop keeps the existing cover and metadata layout. */}
        <CardContent className="hidden p-0 lg:block">
          <div className="flex flex-col gap-0 sm:flex-row">
            <div className="relative h-48 w-full flex-shrink-0 bg-muted sm:h-auto sm:w-44">
              {book.coverUrl ? (
                <Image src={book.coverUrl} alt={book.title} fill className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <BookOpen className="h-16 w-16 text-muted-foreground/30" />
                </div>
              )}
            </div>
            <div className="flex-1 space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CategoryBadges categories={book.categories} className="mb-2" />
                  <h1 className="text-xl font-bold leading-tight md:text-2xl">{book.title}</h1>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><User className="h-3.5 w-3.5" />{book.author}</span>
                {book.publishedYear && <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{book.publishedYear}</span>}
                {book.totalPages && <span className="flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5" />{book.totalPages} kurasa</span>}
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{book.description}</p>
              <Separator />
              <BookActions book={book} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reader */}
      <Card className="border-border/50 max-lg:overflow-hidden max-lg:rounded-[20px] max-lg:border-[var(--m-line)]">
        <CardHeader className="border-b pb-3 max-lg:bg-[var(--m-surface)] max-lg:px-4 max-lg:py-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold max-lg:font-fraunces max-lg:text-[18px] max-lg:font-bold">Kisomaji cha Kitabu</h2>
            <Badge variant="outline" className="text-xs max-lg:border-[#C8A04A]/40 max-lg:text-[#765913]">{book.language}</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6 max-lg:p-3">
          {book.fileUrl ? (
            <PdfReader fileUrl={book.fileUrl} bookId={book.id} />
          ) : (
            <div className="text-center py-16 text-muted-foreground">
              <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Faili la kitabu hiki halipo bado.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
