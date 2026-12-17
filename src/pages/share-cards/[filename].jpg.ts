import type { APIRoute } from "astro";
import { getArticles } from "../../lib/articles";
import { describeArticleCard, renderArticleCard } from "../../lib/article-card";

export async function getStaticPaths() {
  const articles = await getArticles(true);
  return articles.map((article) => {
    const card = describeArticleCard(article);
    return { params: { filename: card.filename }, props: { card } };
  });
}

export const GET: APIRoute = async ({ props }) => {
  const data = await renderArticleCard(props.card);
  return new Response(new Uint8Array(data), { headers: { "Content-Type": "image/jpeg" } });
};
