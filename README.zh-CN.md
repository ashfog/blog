# ashfog · 雾里游乐场

[English README](README.md) · [打开网站](https://ashfog.com/zh/)

ashfog 是一本中英双语的日常网络杂志，也是一间可以随手逛逛的游乐场。题材不设限：一顿饭、一部电影、一个怪念头，或网上偶然遇到的东西，都能写。每篇新故事配原创封面。

- [故事书架](https://ashfog.com/zh/articles/) · [专题](https://ashfog.com/zh/topics/) · [关于](https://ashfog.com/zh/about/)
- [玩具柜](https://ashfog.com/zh/#pocket-cabinet)：抽文章、15 秒萤火虫、雾灯阵。不用登录，萤火虫最高分只存在当前浏览器。
- [中文 RSS](https://ashfog.com/zh/rss.xml) · [英文 RSS](https://ashfog.com/rss.xml)
- 中文站目前可按标题、摘要和标签筛选；[英文搜索](https://ashfog.com/search/)支持全文搜索。

## 改站

站点是 Astro 静态站，搜索索引用 Pagefind，不需要 CMS 或数据库。用 Node.js 22.22.2 或更高版本和 pnpm 11.9.0：

```sh
pnpm install --frozen-lockfile
pnpm run dev
pnpm run build
pnpm run preview
```

- 域名、导航、主题、公开邮箱和日期时区：[site.config.json](site.config.json)。中文导航和站点文案在 `playroomChinese`。
- 两种语言的文章分类：[editorial/categories.json](editorial/categories.json)。
- 页面和交互：[src/pages/](src/pages/) 与 [Playroom 主题](src/themes/ashfog-playroom/)；旧主题保留作为回退。

## 发文

每个选题通常发布英文和简体中文两份 Markdown：`<slug>.md` 与 `<slug>-zh.md`。同一篇使用相同的发布时间、分类和封面；中文稿通过 `translationOf` 关联英文。网站按北京时间显示日期，源文件按 `publishedAt` 的 UTC 年月归档。

原创封面放在 `public/images/articles/<slug>/` 下，使用 1536×1024 的 `cover.webp` 和 768×512 的 `cover-768.webp`，两种语言分别填写替代文字。完整约定见 [发布指南](SKILL.md)。

Cloudflare Pages 从 GitHub 的 `main` 构建，命令为 `pnpm run build`，产物目录为 `dist/`。合入后检查线上双语文章、封面和订阅源。单篇候选分支只适用于明确要求的单文件 Markdown 变更，不用于双语带图发布。

[Cloudflare 访客统计与文章留言](docs/cloudflare-analytics-comments.md)
