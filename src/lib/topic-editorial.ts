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
  models: ["What AI and machine-learning models can do, how we can tell, and where their limits still matter.", "梳理 AI 模型能做什么、怎样验证这些能力，以及实际使用时仍值得留意的边界。"],
  agents: ["Experiments with AI agents, the workflows they fit into, and what happens when we give them a real task.", "记录智能体的小实验，看看它们能融入哪些工作流程，拿到实际任务时又会遇到什么。"],
  "open-source": ["Open projects worth exploring, from the tools they make possible to the people who keep them working.", "发现值得试用和了解的开源项目，也关注这些工具解决的问题，以及持续维护它们的人。"],
  "developer-tools": ["Practical tools and workflows for making things on a computer, with a closer look at what earns a place in the toolbox.", "试着理清开发工具和工作流程究竟省了哪一步，也看看什么东西值得留在自己的工具箱里。"],
  infrastructure: ["Hosting, deployment, and the quiet machinery that helps websites and services stay available.", "从网站托管到部署，看看那些平时不显眼、却让网站和服务持续可用的基础设施。"],
  research: ["Questions worth investigating and evidence worth reading, with care for what we do and do not know.", "顺着值得研究的问题找证据，把已经知道的、尚未证实的和仍不清楚的分开看。"],
  hardware: ["Physical tools and machines, and how their design shapes what we can make or do with them.", "看看实体设备和工具的设计，以及它们会怎样影响我们能做什么、怎么动手。"],
  security: ["Ways to protect everyday digital work, understand risks, and make informed choices without alarmism.", "聊聊怎样保护日常数字工作、读懂风险，在不被吓住的前提下做出有根据的选择。"],
  policy: ["Rules and public decisions, and how they affect the technologies and communities in ordinary life.", "关注规则和公共决策如何影响技术、社区，以及我们每天碰到的具体问题。"],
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
