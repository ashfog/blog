// Run from a built ASHFOG checkout. No network traffic unless --live is explicit.
import assert from "node:assert/strict";
import { glob, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, resolve } from "node:path";

// Resolve dependencies from the project even when running an installed skill copy.
const project = createRequire(resolve("package.json"));
const { parseFrontmatter } = project("astro/markdown");
const { interactions, interactionPlan } = project("./src/lib/magazine.ts");
const { getArticleProseHtml, getHtmlAttribute: attr } = project("./scripts/lib/external-article-links.mjs");
const { validateLocalImage } = project("./scripts/lib/article-images.mjs");
const sharp = project("sharp");

async function source(slug) {
  const paths = await Array.fromAsync(glob(`src/content/articles/*/*/${slug}.md`));
  assert.equal(paths.length, 1, slug + ": expected exactly one Markdown source");
  const { frontmatter } = parseFrontmatter(await readFile(paths[0], "utf8"));
  assert.ok(frontmatter.interactions, slug + ": no interactions. Use the regular article checks.");
  return { ...frontmatter, blocks: interactions.parse(frontmatter.interactions), route: "/articles/" + slug + "/" };
}

function imageSources(node) {
  if (!node || typeof node !== "object") return [];
  return typeof node.src === "string" && node.src.startsWith("/images/articles/")
    ? [node.src] : Object.values(node).flatMap(imageSources);
}

// Read the current checkout, including work in progress. No dist or network needed.
async function listIssues() {
  const issues = [];
  const translations = new Map();
  for await (const path of glob("src/content/articles/*/*/*.md")) {
    const { frontmatter: data } = parseFrontmatter(await readFile(path, "utf8"));
    const source = path.replaceAll("\\", "/");
    if (data.translationOf) {
      translations.set(data.translationOf, { title: data.title, source });
      continue;
    }
    if (!data.interactions) continue;
    const slug = basename(path, ".md");
    const blocks = interactions.parse(data.interactions);
    issues.push({
      slug, publishedAt: data.publishedAt, title: data.title, source,
      actions: blocks.map(b => ({ type: b.type, id: b.id, title: b.title, ...(b.receipt && { receipt: true }) })),
      art: [data.heroImageUrl, ...imageSources(blocks)].filter(Boolean)
    });
  }
  for (const issue of issues) issue.zh = translations.get(issue.slug) ?? null;
  issues.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || a.slug.localeCompare(b.slug));
  console.log(JSON.stringify(issues, null, 2));
}

function inspect(html, edition, sibling, origin, label) {
  const { route, blocks, language = "en" } = edition;
  const other = sibling.language ?? "en";
  const article = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/)?.[0];
  const prose = getArticleProseHtml(html);
  assert.ok(article && prose && !prose.includes("::play["), label + ": missing article or unresolved marker");
  const graph = html.match(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  const headline = graph && JSON.parse(graph)["@graph"].find(t => t["@type"] === "Article")?.headline;
  assert.equal(headline, edition.title, label + ": headline differs from Markdown");
  assert.equal(attr(html.match(/<html\b[^>]*>/)?.[0] ?? "", "lang"), language, label + ": lang");
  const links = html.match(/<link\b[^>]*>/g) ?? [];
  const anchors = article.match(/<a\b[^>]*>/g) ?? [];
  assert.ok(links.some(t => attr(t, "rel") === "canonical" && attr(t, "href") === origin + route), label + ": canonical");
  assert.ok(links.some(t => attr(t, "rel") === "alternate" && attr(t, "hreflang") === other &&
    attr(t, "href") === origin + sibling.route), label + ": alternate");
  assert.ok(anchors.some(t => attr(t, "hreflang") === other && attr(t, "href") === sibling.route), label + ": language switch");
  const active = prose.match(/<[^>]+\sdata-interaction=[^>]*>/g) ?? [];
  assert.deepEqual(active.map(t => [attr(t, "id"), attr(t, "data-interaction")]),
    blocks.map(b => ["play-" + b.id, b.type]), label + ": block IDs, types or order");
  const ids = (article.match(/<[^>]+\sid=[^>]*>/g) ?? []).map(t => attr(t, "id"));
  for (const block of blocks) {
    assert.equal(ids.filter(id => id === "play-" + block.id).length, 1, label + ": ambiguous anchor " + block.id);
  }
  assert.ok(anchors.some(t => attr(t, "href") === "#play-" + blocks[0].id), label + ": jump to first block");

  const cover = article.match(/<figure class="article-cover"[^>]*>\s*(<img\b[^>]*>)/)?.[1];
  const large = edition.heroImageUrl;
  const small = large.replace(/cover\.webp$/, "cover-768.webp");
  assert.ok(cover && attr(cover, "src") === small && attr(cover, "alt")?.trim() &&
    attr(cover, "srcset") === small + " 768w, " + large + " 1536w", label + ": cover variants or alt");
  const inline = prose.match(/<img\b[^>]*>/g) ?? [];
  for (const tag of inline) assert.ok(attr(tag, "alt")?.trim() && attr(tag, "src"), label + ": missing inline image src/alt");
  const paths = inline.map(tag => attr(tag, "src")).filter(url => url.startsWith("/images/articles/"));
  for (const url of imageSources(blocks)) assert.ok(paths.includes(url), label + ": missing interaction image " + url);
  // Ignore generated Astro scope IDs, platform-specific script hashes and indentation.
  const text = article.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
  return { text, images: [small, large, ...paths] };
}

async function online(url) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, url + ": HTTP " + response.status);
  return response;
}

async function check([slug, flag, ...rest]) {
  if (slug === "--list" && flag === undefined) return listIssues();
  const live = flag === "--live";
  assert.ok(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug ?? "") && (live || flag === undefined) && !rest.length,
    "Usage: node skills/ashfog-magazine/scripts/check-issue.mjs --list | <english-slug> [--live]");
  const { site } = JSON.parse(await readFile("site.config.json", "utf8"));
  const { origin, protocol } = new URL(site.url);
  if (live) assert.equal(protocol, "https:", "Live checks require an HTTPS site");
  const [en, zh] = await Promise.all([source(slug), source(slug + "-zh")]);
  assert.equal(zh.translationOf, slug, "translationOf");
  assert.equal(zh.language, "zh-CN", "Chinese edition language");
  assert.equal(en.language ?? site.language, "en", "English edition language");
  assert.ok(interactionPlan(en.blocks) === interactionPlan(zh.blocks), "Bilingual interaction plans differ");
  assert.equal(en.heroImageUrl, "/images/articles/" + slug + "/cover.webp", "This check requires a standard local cover");
  assert.equal(zh.heroImageUrl, en.heroImageUrl, "Bilingual covers differ");

  const images = new Set();
  for (const [edition, sibling] of [[en, zh], [zh, en]]) {
    const { route } = edition;
    const html = await readFile("dist" + route + "index.html", "utf8");
    const local = inspect(html, edition, sibling, origin, "dist" + route);
    for (const path of local.images) images.add(path);
    if (live) {
      const url = origin + route;
      const remote = inspect(await (await online(url)).text(), edition, sibling, origin, url);
      assert.ok(remote.text === local.text, url + ": article text differs from dist");
      assert.deepEqual(remote.images, local.images, url + ": image references differ from dist");
    }
  }

  await Promise.all([...images].map(async path => {
    await validateLocalImage(path, slug);
    const data = await readFile("dist" + path);
    assert.ok(data.equals(await readFile("public" + path)), path + ": dist differs from public");
    const { width, height } = await sharp(data).metadata();
    if (path.endsWith("/cover.webp")) assert.deepEqual([width, height], [1536, 1024], path);
    if (path.endsWith("/cover-768.webp")) assert.deepEqual([width, height], [768, 512], path);
    if (live) {
      const response = await online(origin + path);
      assert.ok(data.equals(Buffer.from(await response.arrayBuffer())), path + ": live image differs from dist");
    }
  }));
  console.log("PASS", live ? "dist + " + origin : "dist only", slug, "en/zh-CN", en.blocks.map(b => b.type + "#" + b.id).join(", "),
    images.size, "WebPs. Static checks only. Test the interactions in a browser.");
}

check(process.argv.slice(2)).catch(error => {
  console.error("FAIL", error.message, error.cause?.message ?? "");
  process.exitCode = 1;
});
