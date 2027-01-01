import { categoryIds } from "./categories";
import { getArticleHeroImage } from "./images";
import { topicLabel, topicsArt } from "./playroom-topics";
import type { ArticleEntry } from "./articles";

const intros: Record<string, readonly [string, string]> = {
  life: ["A closer look at ordinary days: small habits, familiar streets, and the things we miss when we're in a hurry.", "从一条常走的路到一个不起眼的小习惯，留意那些在匆忙中容易错过的日常。"],
  places: ["Walks, detours, and places that reward a second look, whether they're down the street or farther afield.", "从家门口的岔路到远方的街角，收集那些值得绕路去看、也值得回头再看一眼的地方。"],
  food: ["Things to make, eat, and pass around, with room for the small rituals that make a meal memorable.", "记录好做、好吃、值得分享的东西，也留意让一顿饭变得难忘的小习惯。"],
  culture: ["Books, films, music, games, and the corners of culture that stay with us after we put them down.", "书、电影、音乐、游戏，以及读完、看完、玩过之后还会想起的文化碎片。"],
  ideas: ["Try out a loose thought, follow an odd question, or see where a small experiment leads.", "还没想完的念头、出乎意料的问题和小实验。先跟着好奇心走一段，再决定答案。"],
  web: ["Strange corners of the internet, playful personal sites, and ways the web makes room for curiosity.", "逛逛互联网有趣的角落：好玩的个人网站、小小的网页实验，以及让人想多点一次的设计。"],
  media: ["Stories about the ways we record, package, and pass things on, from the written page to the moving image.", "从文字到影像，看看我们怎样记录、讲述和分享，也看看媒介如何改变故事的样子。"],
  community: ["Places where people gather around shared interests, make things together, and invent their own customs.", "关注人们如何因为共同的兴趣聚到一起、互相帮忙，并慢慢形成自己的小传统。"],
};

export function getTopicEditorial(topic: string, articles: ArticleEntry[], zh: boolean) {
  const label = topicLabel(topic, zh);
  const category = categoryIds.includes(topic);
  const indexable = category && articles.some(({ data }) => data.category === topic);
  const intro = Object.hasOwn(intros, topic) ? intros[topic][zh ? 1 : 0] : (zh
    ? `用「${label}」串起的文章，有的是日常记录，有的是顺着好奇心找到的发现。`
    : `Follow the thread of ${label}: everyday stories, small discoveries, and things worth a closer look.`);
  const coverArticle = articles.find(({ data }) => data.category === topic) ?? articles[0];
  const cover = coverArticle && getArticleHeroImage(coverArticle);
  return { label, indexable, intro, image: cover?.largeSrc ?? topicsArt, assetImage: cover };
}
