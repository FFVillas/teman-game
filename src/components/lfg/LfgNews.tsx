import Link from "next/link";
import NewsCard from "./NewsCard";
import type { NewsArticle } from "@/data/lfg-news";
import { getDictionary } from "@/i18n/server";

export default async function LfgNews({ articles }: { articles: NewsArticle[] }) {
  const featured = articles.slice(0, 3);

  if (featured.length === 0) return null;
  const t = await getDictionary();

  return (
    <div className="flex flex-col gap-10 pt-6">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-lg font-bold text-white sm:text-xl">
          {t.lfg.latestNews}
        </h2>
        <Link
          href="/lfg/valorant/news"
          className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-brand transition-opacity hover:opacity-80 sm:text-sm"
        >
          {t.lfg.viewAllNews}
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
          <img src="/icons/lfg-news-arrow.svg" alt="" className="h-2.5 w-3" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
        {featured.map((article) => (
          <NewsCard key={article.id} article={article} from="lfg" />
        ))}
      </div>
    </div>
  );
}
