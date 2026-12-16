---
title: "Cloudflare Has a New CLI. Does Your Pages Site Need to Move?"
description: "Cloudflare's cf 1.0 release and its recommendation to start new sites on Workers answer different questions. Here's what each means for a static site already on Pages."
publishedAt: 2026-12-16T01:03:03Z
category: infrastructure
tags:
  - cloudflare
  - static-sites
  - deployment
heroImageUrl: "/images/articles/cloudflare-cf-cli-pages-migration/cover.webp"
heroImageAlt: "A charcoal terminal above two paths, one to a solid platform and one to an outlined platform"
featured: false
sources:
  - title: "Cloudflare CLI 1.0 general availability"
    url: "https://developers.cloudflare.com/changelog/post/2026-12-08-general-availability/"
  - title: "Cloudflare Pages setup guidance"
    url: "https://developers.cloudflare.com/pages/get-started/"
  - title: "Cloudflare Pages Git integration"
    url: "https://developers.cloudflare.com/pages/configuration/git-integration/"
  - title: "Cloudflare's Pages-to-Workers migration guide"
    url: "https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/"
---

If your Astro blog builds on every push and the custom domain works, Cloudflare's new CLI is not a reason to move the site. On December 8, Cloudflare made [`cf` 1.0 generally available](https://developers.cloudflare.com/changelog/post/2026-12-08-general-availability/) and named it the recommended default CLI. Separately, the [Pages setup guide](https://developers.cloudflare.com/pages/get-started/) directs people starting new static sites to Workers. Both are useful signals. Neither is, by itself, a migration deadline for the site you already run.

The decision gets easier when you separate the local tool, the deployment workflow, and the service answering requests at your domain. Moving one does not automatically move the others.

## The new CLI changes how you work, not where your site lives

The most immediate benefit of `cf` for a developer or coding agent is discovery. Its launch notes show how to look up a command in plain language and inspect its request schema from the terminal. There is also a typed TypeScript configuration for supported workflows. Those features can make Cloudflare easier to work with without becoming a reason to touch a production domain.

The release notes use the word *migrate* for a specific case: `cf migrate` converts an existing Wrangler configuration into `cloudflare.config.ts`. The notes describe preserving Worker identifiers and settings such as bindings and routes, and offer a dry run to preview the changes. That is a tool and configuration migration. It is not an instruction to move a Git-connected Pages site, and it does not replace Cloudflare's separate [Pages-to-Workers guide](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/).

## A working Pages site can stay put

Cloudflare still documents [Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/): a connected repository supplies the code, pushes to the production branch can trigger deployment, and other branches can produce previews. If that pipeline already gives you what you need, the least disruptive choice is to keep it. Installing a new CLI on your laptop is a separate experiment. You don't have to change the build command or the production branch to learn it.

For a **new** static project, I'd start with Workers Static Assets. It's the route Cloudflare now recommends, with support for static assets and Git-connected builds. Starting there avoids building a Pages deployment that you already expect to replace. But that is a choice about a new project, not a claim that a working Pages site has suddenly become a liability.

## Migrate for a concrete reason, and prove the replacement first

A move can make sense if the project needs a Worker alongside its static assets, or if you want fewer deployment paths to maintain across several projects. Name that benefit before you touch production. Then compare one known-good Pages build with a Workers preview using the same commit. Otherwise you risk debugging an app change and a hosting change at the same time.

For a small publication, my preview checklist would be: the homepage, an old article URL, the custom 404, a redirect you rely on, the feed and sitemap, and any image or download that must still resolve. For a multilingual publication, add a translated article and its return link. Compare responses as well as screenshots; a pretty page with the wrong status code is not equivalent. Cloudflare's guide specifically warns that some fallback behavior is configured differently on Workers.

Only then plan the custom-domain move. Cloudflare recommends verifying the replacement on its own preview URL first and recording the current DNS and Pages settings so you can roll back. Keep the Pages project until the new deployment is serving the traffic and URLs you expect. This is a proposed verification sequence, not a claim that we ran a migration for this article.

**The short version:** keep a healthy Pages site, try Workers first for a new site, and move an existing site when you can say what the move buys you. A new CLI is a good excuse to learn a tool, not to schedule a cutover.
