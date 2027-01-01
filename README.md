# ashfog · Playroom

[简体中文](README.zh-CN.md)

[ashfog.com](https://ashfog.com/) is a bilingual independent web magazine and a small playground. It publishes everyday discoveries, food, places, culture, ideas, and occasionally things found on the internet. The current Playroom design combines a dark paper-and-ink palette, original editorial art, and three playable cabinet toys: Story Roulette, a 15-second firefly challenge, and the nine-lamp Fog Lights puzzle.

## Read and play

| | English | 简体中文 |
| --- | --- | --- |
| Home | [Home](https://ashfog.com/) | [首页](https://ashfog.com/zh/) |
| Stories | [Stories](https://ashfog.com/articles/) | [故事](https://ashfog.com/zh/articles/) |
| Topics | [Topics](https://ashfog.com/topics/) | [专题](https://ashfog.com/zh/topics/) |
| Play | [Toy cabinet](https://ashfog.com/#pocket-cabinet) | [玩具柜](https://ashfog.com/zh/#pocket-cabinet) |
| About | [About](https://ashfog.com/about/) | [关于](https://ashfog.com/zh/about/) |
| RSS | [English feed](https://ashfog.com/rss.xml) | [中文 RSS](https://ashfog.com/zh/rss.xml) |

Paired stories link to each other without losing the selected story. Each homepage shows the eight latest stories. The full shelf accepts titles, descriptions, categories and bilingual tags. Pagefind searches the complete text in [English](https://ashfog.com/search/) and [Chinese](https://ashfog.com/zh/search/) after a production build. Each story suggests further reading in the same language. The games run without an account. The firefly high score stays in the browser.

## Develop locally

This is a static Astro site. It uses Pagefind for site search and deploys to Cloudflare Pages from GitHub. It does not need a CMS, database, or model API to serve the website.

Use Node.js **22.22.2 or newer** and pnpm **11.9.0** (also pinned in `package.json`).

```sh
git clone https://github.com/ashfog/blog.git
cd blog
pnpm install --frozen-lockfile
pnpm run dev
```

Run `pnpm run build` before publishing, and use `pnpm run preview` to inspect the production output. The build validates configuration and the publishing contract, checks Markdown safety and article storage, builds Astro and Pagefind, and verifies SEO, sitemap, and RSS. Output is written to `dist/`.

## Project map

| Path | Owns |
| --- | --- |
| [site.config.json](site.config.json) · [schema](schemas/site-config.schema.json) | Public identity, domain, language and navigation, publisher/contact, article author, theme, colors and links |
| [src/config/site.ts](src/config/site.ts) | Loads the validated site configuration |
| [src/themes/ashfog-playroom/](src/themes/ashfog-playroom/) | Playroom homepage, Stories and Topics views, About, and games |
| [src/themes/ashfog-playroom/theme.json](src/themes/ashfog-playroom/theme.json) | Playroom is the only theme. It supports light and dark modes. |
| [src/pages/](src/pages/) · [src/layouts/](src/layouts/) | Public routes and shared page structure, navigation, language links and metadata |
| [src/content/articles/](src/content/articles/) · [src/content.config.ts](src/content.config.ts) | Stories and strict frontmatter schema |
| [public/images/articles/](public/images/articles/) · [public/images/themes/playroom/](public/images/themes/playroom/) | Story-specific covers/figures and Playroom art |
| [editorial/](editorial/) · [SKILL.md](SKILL.md) | Bilingual taxonomy and image library, editorial policy and publishing instructions |
| [scripts/](scripts/) · [.github/workflows/](.github/workflows/) | Validation, safe single-file candidate CI and promotion |

Adjust supported settings in `site.config.json`, not across templates. The current `articleAuthor.name` is Milo, displayed on every story; the publisher stays ASHFOG. The top-level `navigation` defines the primary menu; `playroomChinese` can customize the Chinese navigation, header label, tagline, and description. `site.timezone` governs editorial dates and is set to `Asia/Shanghai` on ashfog. `site.url` drives canonical URLs, the sitemap and feeds. The JSON Schema provides editor completion, and the build checks values, public assets, and routes. Site settings are public: do not put credentials in them.

## Write and publish a story

For interactive features, use the [ASHFOG magazine skill](skills/ashfog-magazine/SKILL.md). [One Mug, Three Shadows](skills/ashfog-magazine/examples/one-mug.md) lets readers test a prediction. In [The Convenience Store That Never Was](skills/ashfog-magazine/examples/night-store.md), readers piece together a story in any order. Start with the reader's discovery, then [choose a block](skills/ashfog-magazine/references/blocks.md) or design a new interaction. Run `node --test scripts/magazine.test.mjs` before the production build and follow the [issue checks](skills/ashfog-magazine/references/publishing.md).

[SKILL.md](SKILL.md) is the complete authoring and release guide. Normal ashfog releases are an English and Simplified Chinese pair, published together. For a story with slug `example-story`:

- Save both Markdown editions under the **UTC** year and month of `publishedAt`: `src/content/articles/YYYY/MM/example-story.md` and `example-story-zh.md`.
- The Chinese edition adds `language: zh-CN` and `translationOf: example-story`. Match dates, category, tags, facts and source basis. Localize prose, title, description and image alt text.
- Put the matching original 3:2 cover files at `public/images/articles/example-story/cover.webp` (1536×1024) and `cover-768.webp` (768×512). Both editions reference `/images/articles/example-story/cover.webp` along with localized `heroImageAlt`. Add inline figures only if useful.
- The public URLs stay flat: `/articles/example-story/` and `/articles/example-story-zh/`. Moving a file between storage months does not by itself change the URL. Editorial/calendar days use Beijing time; repository storage uses UTC.

Preview requests do not publish. For an authorized live bilingual or illustrated release, validate the complete site, recheck current `main`, push only the authorized articles and their images together without force, and verify the production pages. The `publish/<slug>` workflow is a compatibility path for an explicitly single-file, single-language Markdown change only; it cannot publish pairs, images, scripts, workflows or configuration.

## Deploy and verify

Cloudflare Pages uses production branch `main`, the repository root, build command `pnpm run build`, and output directory `dist`. A fork should configure its own public domain, identity, assets and links in `site.config.json` and set a supported `NODE_VERSION` and `PNPM_VERSION` in Pages. GitHub writes require repository permissions; Cloudflare deploys valid `main` updates through Git integration.

Indexable HTML uses the same trailing-slash address in links, canonicals, language alternates, and the sitemap. Tag-only archives stay available to readers but are marked noindex and excluded from the sitemap; populated editorial categories stay indexable. The production build checks these invariants.

A GitHub commit is not confirmation of a live deploy. After the production build, check the affected public pages, both language links and artwork for paired releases, the relevant homepage or shelf and RSS feeds. Search indexing by third-party engines is separate; the site exposes [its sitemap index](https://ashfog.com/sitemap-index.xml).

For a fork or reuse, replace the original brand assets and check rights for the material you keep. Public visibility is not a general reuse license.

[Cloudflare analytics and article comments](docs/cloudflare-analytics-comments.md)
