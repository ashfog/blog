import type { ArticleEntry } from "./articles";
import { articleCategoryLabel, categoryIds, categoryLabels } from "./categories";

const zhTags: Record<string, string> = {
  architecture: "建筑",
  "at-home": "在家",
  attention: "留意",
  aviation: "航空",
  clothes: "衣物",
  design: "设计",
  documentary: "纪录片",
  everyday: "生活碎片",
  fiction: "短篇小说",
  film: "电影",
  "hong-kong": "香港",
  horror: "恐怖",
  "interactive-web": "互动网页",
  kitchen: "厨房",
  light: "光影",
  making: "动手做",
  repair: "修补",
  seasons: "四季",
  "simple-recipes": "简单食谱",
  "small-experiments": "小实验",
  "video-games": "电子游戏",
  zines: "手工小刊"
};
const notes: Record<string,[string,string]> = {
  life:["Small rituals, familiar streets, and things we nearly missed.","小习惯、熟悉的街道，以及那些差点错过的事。"],
  places:["Places to get lost in, or look at a second time.","值得绕路去看看，或者再看一眼的地方。"],
  food:["Good things to make, eat, and share.","好做、好吃，也值得和别人分享的东西。"],
  ideas:["Loose threads, thought experiments, and what-ifs.","没想完的念头、小实验，还有一点异想天开。"],
  culture:["Things to watch, read, hear, and come back to.","值得看看、听听、读读，再想一想的东西。"],
  web:["Curious corners of the internet.","网上那些好玩、古怪又难忘的角落。"]
};
export const topicsArt = "/images/themes/playroom/topics-crossroads-1536.webp";
export const topicLabel = (slug: string, zh: boolean) =>
  Object.hasOwn(categoryLabels, slug) ? articleCategoryLabel(slug, zh) :
    ((zh ? (Object.hasOwn(zhTags, slug) ? zhTags[slug] : undefined) : slug === "everyday" ? "Daily bits" : undefined) ?? slug.split("-").map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" "));
export const topicNote = (slug:string, zh:boolean) => notes[slug]?.[zh?1:0];
export const topicPath = (slug: string, zh: boolean) => `${zh ? "/zh" : ""}/topics/${slug}`;
export const topicCount = (n:number,zh:boolean) => zh ? `${n} 篇` : `${n} ${n===1?"story":"stories"}`;

// Derive both pickers from the whole edition, even when the homepage shows a subset.
export function storyCategories(articles: ArticleEntry[]) {
  const active = new Set(articles.map(({ data }) => data.category));
  return categoryIds.filter((id) => active.has(id));
}

export function storyKeywords({ data }: ArticleEntry) {
  const labels = [data.category, ...data.tags].flatMap((slug) => [
    slug, topicLabel(slug, false).toLowerCase(), topicLabel(slug, true)
  ]);
  if (data.interactions) labels.push("interactive", "互动特写");
  return [...new Set(labels)].join(" ");
}
