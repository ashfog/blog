import rss from "@astrojs/rss";
import { siteConfig } from "../../config/site";
import { getArticles, getArticleSlug } from "../../lib/articles";

export async function GET(context: { site: URL }) {
  const articles = (await getArticles(true)).filter((article) => article.data.translationOf);
  return rss({
    title: `${siteConfig.site.shortName} 中文`,
    description: siteConfig.theme.id === "ashfog-playroom" ? siteConfig.playroomChinese?.description ?? siteConfig.site.description : siteConfig.site.description,
    site: context.site,
    items: articles.map((article) => ({
      title: article.data.title,
      description: article.data.description,
      pubDate: article.data.publishedAt,
      link: `/articles/${getArticleSlug(article)}`,
      categories: [article.data.category, ...article.data.tags]
    })),
    customData: "<language>zh-CN</language>"
  });
}
