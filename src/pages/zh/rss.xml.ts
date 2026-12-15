import rss from "@astrojs/rss";
import { getArticles, getArticleSlug } from "../../lib/articles";

export async function GET(context: { site: URL }) {
  const articles = (await getArticles(true)).filter((article) => article.data.translationOf);
  return rss({
    title: "ASHFOG 中文",
    description: "独立报道值得关注的技术、开源项目与智能体工作流。",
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
