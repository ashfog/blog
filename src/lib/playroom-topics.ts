import { categoryLabels } from "./articles";

const zhLabels: Record<string,string> = {
  life:"日常", places:"地方", food:"吃喝", ideas:"想法", everyday:"生活碎片", attention:"留意",
  culture:"文化", community:"社区", models:"模型", agents:"智能体", "open-source":"开源",
  "developer-tools":"开发工具", infrastructure:"基础设施", research:"研究", hardware:"硬件",
  security:"安全", policy:"政策", web:"网络", media:"媒体"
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
  (zh ? zhLabels[slug] : slug === "everyday" ? "Daily bits" : categoryLabels[slug]) ?? categoryLabels[slug] ?? slug.split("-").map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" ");
export const topicNote = (slug:string, zh:boolean) => notes[slug]?.[zh?1:0];
export const topicPath = (slug: string, zh: boolean) => `${zh ? "/zh" : ""}/topics/${slug}`;
export const topicCount = (n:number,zh:boolean) => zh ? `${n} 篇` : `${n} ${n===1?"story":"stories"}`;
