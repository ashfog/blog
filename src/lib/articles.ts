import { getCollection, type CollectionEntry } from "astro:content";
import { siteConfig } from "../config/site";
import { categoryLabels } from "./categories";

export type ArticleEntry = CollectionEntry<"articles">;

export interface ActiveArticleCategory {
  slug: string;
  label: string;
  count: number;
  latestAt: Date;
}

export async function getArticles(includeTranslations = false) {
  const articles = await getCollection("articles");
  return articles.filter((article) => includeTranslations || !article.data.translationOf).sort(
    (a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime()
  );
}

export function getArticleSlug(article: ArticleEntry) {
  const normalizedId = article.id.replaceAll("\\", "/");
  return normalizedId.split("/").filter(Boolean).at(-1) ?? normalizedId;
}

export function formatArticleDate(date: Date, locale = siteConfig.site.locale) {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: siteConfig.site.timezone
  }).format(date);
}

export function articleReadingMinutes(article: ArticleEntry) {
  const cjkCharacters = article.body.match(/[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/gu)?.length ?? 0;
  const nonCjkWords = article.body
    .replace(/[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/gu, " ")
    .trim()
    .split(/\s+/u)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(cjkCharacters / 500 + nonCjkWords / 220));
}

export function getActiveArticleCategories(
  articles: ArticleEntry[],
  limit = 6
): ActiveArticleCategory[] {
  const categories = new Map<string, { count: number; latestAt: Date }>();

  for (const article of articles) {
    const current = categories.get(article.data.category);
    categories.set(article.data.category, {
      count: (current?.count ?? 0) + 1,
      latestAt: current?.latestAt ?? article.data.publishedAt
    });
  }

  return [...categories.entries()]
    .map(([slug, value]) => ({
      slug,
      label: categoryLabels[slug] ?? slug,
      count: value.count,
      latestAt: value.latestAt
    }))
    .sort(
      (a, b) =>
        b.count - a.count || b.latestAt.getTime() - a.latestAt.getTime()
    )
    .slice(0, limit);
}

export function getAllArticleTopics(articles: ArticleEntry[]) {
  return [...new Set(articles.flatMap((article) => [article.data.category, ...article.data.tags]))]
    .sort((a, b) => a.localeCompare(b));
}

export function getArticlesByTopic(articles: ArticleEntry[], topic: string) {
  return articles.filter(
    (article) => article.data.category === topic || article.data.tags.includes(topic)
  );
}
