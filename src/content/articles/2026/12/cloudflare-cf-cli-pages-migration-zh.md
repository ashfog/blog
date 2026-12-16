---
title: "Cloudflare 新 CLI 上线，现有 Pages 网站要迁移吗？"
description: "Cloudflare 发布了 cf 1.0，也推荐新静态站从 Workers 起步。但这是两件事：一件关乎怎么操作，另一件关乎网站部署在哪里。"
publishedAt: 2026-12-16T01:03:03Z
language: zh-CN
translationOf: cloudflare-cf-cli-pages-migration
category: infrastructure
tags:
  - cloudflare
  - static-sites
  - deployment
heroImageUrl: "/images/articles/cloudflare-cf-cli-pages-migration/cover.webp"
heroImageAlt: "深灰色终端下分出两条路线，一条通往实心平台，另一条通往虚线平台"
featured: false
sources:
  - title: "Cloudflare CLI 1.0 正式发布"
    url: "https://developers.cloudflare.com/changelog/post/2026-12-08-general-availability/"
  - title: "Cloudflare Pages 入门指南"
    url: "https://developers.cloudflare.com/pages/get-started/"
  - title: "Cloudflare Pages Git 集成"
    url: "https://developers.cloudflare.com/pages/configuration/git-integration/"
  - title: "Cloudflare 从 Pages 迁移到 Workers 的指南"
    url: "https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/"
---

如果你的 Astro 博客每次推送都能构建，自定义域名也能正常访问，Cloudflare 的新 CLI 不是搬站的理由。12 月 8 日，Cloudflare [正式发布了 `cf` 1.0](https://developers.cloudflare.com/changelog/post/2026-12-08-general-availability/)，并将它列为推荐的默认命令行工具。另一边，[Pages 入门文档](https://developers.cloudflare.com/pages/get-started/)把新建静态站的读者引向 Workers。这两个信号都值得看，但都不能单独当成现有站点的迁移期限。

不妨把它拆成三层：你本地用什么工具、代码怎么部署，以及读者打开域名时由谁响应。换了第一层，不代表后两层也得换。

## `cf` 更新的是操作方式，不是网站的托管位置

对开发者和编程智能体来说，新 CLI 最直接的变化是命令更容易找。按照发布说明，可以用自然语言搜索命令，还能在终端查看对应 API 需要的参数和请求结构。适用的项目也可以使用带类型的 TypeScript 配置。这些好处可以先在本地体验，不必动生产域名。

发布说明里确实有“迁移”，但说的是一个具体操作：`cf migrate` 把现有 Wrangler 配置转换成 `cloudflare.config.ts`。说明称它会保留 Worker 的标识和绑定、路由等设置，并提供预览改动的试运行模式。这是**工具和配置迁移**，并不是把 Git 集成的 Pages 网站搬到 Workers。搬站该看的是另一份[从 Pages 迁移到 Workers 的指南](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)。

## 老站能正常发版，就先留在 Pages

Cloudflare 仍然提供 [Pages 的 Git 集成文档](https://developers.cloudflare.com/pages/configuration/git-integration/)：连接仓库后，推送生产分支可以触发部署，其他分支也可以生成预览。如果现在的构建、预览和发布都够用，保留这套流程最省事。想试新 CLI，可以单独在本地试，不用为了学一个工具就改构建命令或生产分支。

如果是**从零建一个静态站**，我会优先试 Workers Static Assets。它已经是 Cloudflare 推荐的新项目起点，支持静态资源和 Git 构建。如果本来就打算用 Workers，就没必要先搭一套日后会替换的 Pages 流程。这个建议针对新站，并不等于老站现在突然成了负担。

## 真要迁移，先说清收益，再做一份预览

如果项目需要把静态资源和 Worker 放在一起，或者你维护了好几套部署流程、想把它们统一，迁移可能有实际收益。动生产前，把这个收益写清楚。然后用同一次提交分别对照 Pages 的已知正常版本和 Workers 预览。否则一旦出错，很难判断是应用代码变了，还是托管行为变了。

对小型刊物，我会先查首页、一篇旧文章的网址、自定义 404、一条依赖的重定向、RSS 和站点地图，以及必要的图片和下载。双语网站再加一项：译文能不能打开，能不能切回原文。别只看截图，也要比对响应状态码。页面看起来正常，不代表返回的行为一样。Cloudflare 的迁移文档就提醒，某些回退行为在 Workers 上要单独配置。

最后才动自定义域名。官方建议先在独立预览地址验证新站，并记录原来的 DNS 记录和 Pages 设置，以便回滚。确认新部署能接住实际流量、旧链接仍可访问，再考虑下线原 Pages 项目。这里是建议的验证顺序，不是这篇文章实测过的迁移记录。

**一句话：老站稳定就留，新站优先试 Workers，老站要搬先说清能换来什么。** 新 CLI 值得学，但不值得为它单独安排一次域名切换。
