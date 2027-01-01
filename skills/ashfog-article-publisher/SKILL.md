---
name: ashfog-article-publisher
description: Research, write, preview, and publish bilingual everyday stories with original editorial artwork for ashfog.
---

# ashfog article publisher

Start with the root `SKILL.md`, the complete portable publishing contract. Read `site.config.json`, `editorial/article-policy.md`, `src/content.config.ts`, `editorial/image-library.json`, and `README.md` when accessible. Use the current branch state and live site settings, not remembered values. Use Preview mode unless the user authorized live publication for this request or through an applicable standing instruction.

## Working sequence

For ashfog, every existing and new story is credited to **Milo** (English **By Milo**, Chinese **作者：Milo**). Use the shared `site.config.json` `articleAuthor.name`; never add a conflicting byline or author frontmatter. ASHFOG remains the publisher. Verify each edition displays the configured author.

1. Fetch current `main`, compare recent topics using the configured editorial timezone, and check the intended stable slug and both public routes. Choose a focused perspective rather than an interchangeable news recap.
2. Research factual and current claims with primary sources where available. Don't invent a firsthand account or stretch an observation into a claim you cannot support.
3. Write the English and Simplified Chinese versions as a pair; use idiomatic phrasing, localized text and image alt, matching source basis, UTC `publishedAt`, category, tags, and cover. The same UTC-month directory holds `<slug>.md` and `<slug>-zh.md`; only the Chinese edition carries `language: zh-CN` and `translationOf: <slug>`.
4. Read the [AshFog illustration style guide](../../editorial/illustration-style.md), then generate and inspect the original cover. Both sizes, `cover.webp` and `cover-768.webp`, come from the same composition in `public/images/articles/<slug>/`; cite the main one through `heroImageUrl` and supply `heroImageAlt` in each language. Keep figures optional and scoped. A fallback library image or hosted art is an explicit exception, not an invisible replacement for the original-cover commitment.
5. Run `pnpm run build` and inspect the scope. In Preview mode, return what was prepared with no GitHub write. With live authorization, recheck `main`, then commit both articles and scoped artwork atomically without force or unrelated changes.
6. Verify production pages, reciprocal language links, artwork, homepage/shelf and feeds. Report real URLs only when live; if Cloudflare is still building, describe the release as pending.

The `publish/<slug>` candidate workflow allows one explicitly authorized single-language Markdown file only. It never admits a normal bilingual release, images, code or config. If a full local build is unavailable for a pair, stop at preview and explain the blocker; do not downgrade the release.
