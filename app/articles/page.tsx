import { ArticleCard } from "@/components/articles/article-card"
import { ArticlesMobileBrowser } from "@/components/articles/articles-mobile-browser"
import { PageHeaderCard } from "@/components/ui/page-header-card"
import { createClient } from "@/lib/supabase/server"
import { mapArticle } from "@/lib/mappers"
import { FileText } from "lucide-react"

export default async function ArticlesPage() {
  const supabase = await createClient()
  const { data: articleRows } = await supabase
    .from("articles")
    .select("*")
    // Most recently ADDED first, so the header featured card reflects new additions
    // (published_date is manual and can stay stale).
    .order("created_at", { ascending: false })
    .order("published_date", { ascending: false })
  const articles = (articleRows ?? []).map(mapArticle)

  return (
    <div className="container mx-auto py-6 px-4 max-lg:pt-0">
      <div className="hidden lg:block">
        <PageHeaderCard
          icon={FileText}
          title="Makala"
          description="Makala za Kiislamu kwa Kiswahili"
          desktopTitle="Makala za Kiislamu"
          desktopDescription="Soma makala mbalimbali kuhusu Uislamu na maisha ya kila siku"
        />
      </div>

      <ArticlesMobileBrowser articles={articles} />

      <div className="hidden lg:block">
        {articles.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">Hakuna makala zilizopatikana kwa sasa.</p>
        )}
      </div>
    </div>
  )
}
