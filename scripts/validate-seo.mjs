import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { getArticleProseHtml, getHtmlAttribute, isExternalHttpHref } from "./lib/external-article-links.mjs";

import { findMeta, htmlRoute, normalizePageAnchors } from "./lib/production-seo.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const siteConfig = JSON.parse(await readFile(path.join(root, "site.config.json"), "utf8"));
const siteOrigin = siteConfig.site.url;
const sitePattern = siteOrigin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const rtlLanguages = new Set(["ar", "arc", "ckb", "dv", "fa", "he", "ku", "nqo", "ps", "sd", "ug", "ur", "yi"]);
const rtlScripts = new Set(["Adlm", "Arab", "Hebr", "Mand", "Nkoo", "Rohg", "Syrc", "Thaa"]);
let externalArticleBodyLinkCount = 0;

function directionForLanguage(language) {
  try {
    const locale = new Intl.Locale(language);
    const detected = locale.getTextInfo?.().direction;
    if (detected === "rtl" || detected === "ltr") return detected;
    const script = locale.script ?? locale.maximize().script;
    if (script) return rtlScripts.has(script) ? "rtl" : "ltr";
    return rtlLanguages.has(locale.language) ? "rtl" : "ltr";
  } catch {
    return rtlLanguages.has(language.toLowerCase().split("-")[0]) ? "rtl" : "ltr";
  }
}

async function read(relativePath) {
  return readFile(path.join(dist, relativePath), "utf8");
}

for (const prefix of ["", "zh/"]) {
  const destination = `/${prefix}articles/#search`;
  const pages = await Promise.all([read(`${prefix}index.html`), read(`${prefix}articles/index.html`)]);
  for (const html of pages) {
    for (const landmark of ["header", "footer"]) {
      const area = html.match(new RegExp(`<${landmark}\\b[^>]*class="site-${landmark}[^"]*"[\\s\\S]*?</${landmark}>`))?.[0] ?? "";
      assert.ok(area.includes(`href="${destination}"`), `${landmark} search must link to ${destination}`);
    }
  }
  assert.match(pages[1], /<div\b[^>]*\bid="search"[^>]*\bdata-shelf-controls(?=[\s>])/, `${destination}: missing story search controls`);
  assert.match(pages[1], /<input\b[^>]*\bdata-shelf-query(?=[\s>])/, `${destination}: missing story search input`);
  const searchPath = `/${prefix}search/`;
  const searchPage = await read(`${prefix}search/index.html`);
  assert.match(searchPage, /<meta name="robots" content="noindex,follow"/, `${searchPath}: noindex`);
  assert.ok(searchPage.includes("/pagefind/pagefind-ui.js"), `${searchPath}: Pagefind UI`);
  for (const page of pages) {
    assert.ok(page.includes(`href="${searchPath}"`), `${searchPath}: missing full-text search link`);
  }
  const [home, archive] = pages.map(html =>
    [...html.matchAll(/<article\b[^>]*\bdata-(?:play-card|shelf-post)=[^>]*>[\s\S]*?<\/article>/gu)].map(([card]) => {
      const href = getHtmlAttribute(card.match(/<a\b[^>]*>/u)?.[0] ?? "", "href");
      assert.ok(href, `${prefix}story card needs a link`);
      return href;
    })
  );
  assert.deepEqual(home, archive.slice(0, 8), `${prefix}homepage must match the latest eight stories in archive order`);
}

async function listHtml(directory = dist) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map((entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? listHtml(entryPath) : entry.name.endsWith(".html") ? [entryPath] : [];
  }));
  return files.flat();
}

function getJsonLd(html, label) {
  const match = html.match(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
  assert.ok(match, `${label}: missing JSON-LD`);
  return JSON.parse(match[1]);
}

function validateExternalArticleBodyLinks(html, label) {
  const prose = getArticleProseHtml(html);
  assert.ok(prose, `${label}: missing article prose`);

  for (const match of prose.matchAll(/<a\b[^>]*>/giu)) {
    const tag = match[0];
    const href = getHtmlAttribute(tag, "href");
    if (!href) continue;
    if (!isExternalHttpHref(href, siteOrigin)) continue;

    externalArticleBodyLinkCount += 1;
    assert.equal(getHtmlAttribute(tag, "target"), "_blank", `${label}: external article-body link must open in a new tab: ${href}`);
    const rel = new Set((getHtmlAttribute(tag, "rel") ?? "").split(/\s+/u).filter(Boolean));
    assert.ok(rel.has("noopener") && rel.has("noreferrer"), `${label}: external article-body link needs noopener noreferrer: ${href}`);
  }
}

const articleDirectories = (await readdir(path.join(dist, "articles"), { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

assert.ok(articleDirectories.length > 0, "missing generated article");
const articleSlug = articleDirectories[0];

const [robots, sitemapIndex, sitemap, home, article, rss] = await Promise.all([
  read("robots.txt"),
  read("sitemap-index.xml"),
  read("sitemap-0.xml"),
  read("index.html"),
  read(path.join("articles", articleSlug, "index.html")),
  read("rss.xml")
]);

assert.match(robots, /^User-agent: \*\r?\nAllow: \//);
assert.match(robots, new RegExp(`Sitemap: ${sitePattern}/sitemap-index\\.xml`));
assert.match(sitemapIndex, new RegExp(`${sitePattern}/sitemap-0\\.xml`));
assert.match(sitemap, new RegExp(`${sitePattern}/articles/${articleSlug}`));
assert.doesNotMatch(sitemap, new RegExp(`${sitePattern}/search`));
assert.doesNotMatch(sitemap, new RegExp(`${sitePattern}/daily`));
assert.doesNotMatch(sitemap, new RegExp(`${sitePattern}/404`));
assert.match(rss, new RegExp(`${sitePattern}/articles/${articleSlug}`));

const htmlFiles = await listHtml();
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  const label = path.relative(dist, file);
  const languageMatch = html.match(/<html lang="([^"]+)"/);
  if (!languageMatch) {
    assert.match(html, /<meta http-equiv="refresh"/, `${label}: expected redirect document`);
    assert.match(html, /<meta name="robots" content="noindex"/, `${label}: redirect must be noindex`);
    continue;
  }
  const documentLanguage = languageMatch[1];
  assert.match(documentLanguage, /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/, `${label}: valid language declaration`);
  assert.match(html, new RegExp(`<html lang="${documentLanguage}" dir="${directionForLanguage(documentLanguage)}"`), `${label}: language direction`);
  const normalizedLabel = label.replaceAll("\\", "/");
  if (normalizedLabel.startsWith("zh/")) {
    assert.equal(documentLanguage, "zh-CN", `${label}: Chinese edition language declaration`);
  } else if (!normalizedLabel.startsWith("articles/")) {
    assert.equal(documentLanguage, siteConfig.site.language, `${label}: site-default language declaration`);
  }
  assert.match(html, /<meta name="description" content="[^"]+"/, `${label}: description`);
  assert.match(html, new RegExp(`<link rel="canonical" href="${sitePattern}`), `${label}: canonical`);
  assert.match(html, /<meta name="robots" content="[^"]+"/, `${label}: robots`);
  assert.match(html, /<link rel="sitemap" href="\/sitemap-index\.xml"/, `${label}: sitemap link`);
  const graph = getJsonLd(html, label)["@graph"];
  assert.ok(graph.some((item) => item["@type"] === "WebSite" && item.inLanguage === siteConfig.site.language), `${label}: WebSite default language`);
  assert.ok(graph.some((item) => ["WebPage", "CollectionPage", "AboutPage"].includes(item["@type"]) && item.inLanguage === documentLanguage), `${label}: page structured-data language`);
  const structuredArticle = graph.find((item) => item["@type"] === "Article");
  if (structuredArticle) {
    assert.equal(structuredArticle.inLanguage, documentLanguage, `${label}: article structured-data language`);
    const author = graph.find((item) => item["@id"] === structuredArticle.author?.["@id"]);
    const publisher = graph.find((item) => item["@id"] === structuredArticle.publisher?.["@id"]);
    assert.equal(author?.["@type"], "Person", `${label}: article author must be a person`);
    assert.equal(author?.name, siteConfig.articleAuthor.name, `${label}: article author name`);
    assert.equal(publisher?.name, siteConfig.publisher.name, `${label}: publication identity remains separate`);
    assert.notEqual(structuredArticle.author?.["@id"], structuredArticle.publisher?.["@id"], `${label}: separate author and publisher`);
    const byline = html.match(/<span\b[^>]*\bdata-article-author(?:="[^"]*")?[^>]*>([^<]+)<\/span>/u)?.[1];
    const escapedName = siteConfig.articleAuthor.name.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    assert.equal(byline, (documentLanguage.startsWith("zh") ? "作者：" : "By ") + escapedName, `${label}: visible author byline`);
    validateExternalArticleBodyLinks(html, label);
    const videoFrames = [...getArticleProseHtml(html).matchAll(/<iframe\b[^>]*>/giu)].map(([tag]) => tag);
    assert.ok(videoFrames.length <= 1, `${label}: a story has at most one embedded Short`);
    for (const tag of videoFrames) {
      const src = getHtmlAttribute(tag, "src") ?? "";
      assert.match(src, /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}$/, `${label}: fixed YouTube embed origin and validated ID`);
      assert.equal(getHtmlAttribute(tag, "loading"), "lazy", `${label}: lazy player`);
      assert.equal(getHtmlAttribute(tag, "referrerpolicy"), "strict-origin-when-cross-origin", `${label}: embedded player referrer`);
      assert.ok(getHtmlAttribute(tag, "title"), `${label}: accessible player title`);
      assert.ok(html.includes(`https://youtube.com/shorts/${src.split("/").at(-1)}`), `${label}: original YouTube fallback link`);
    }
    for (const [tag] of getArticleProseHtml(html).matchAll(/<img\b[^>]*>/giu)) {
      assert.equal(getHtmlAttribute(tag, "loading"), "lazy", `${label}: lazy inline images`);
      assert.equal(getHtmlAttribute(tag, "decoding"), "async", `${label}: async inline images`);
      if (getHtmlAttribute(tag, "src")?.startsWith("/images/articles/")) {
        assert.ok(Number(getHtmlAttribute(tag, "width")) > 0 && Number(getHtmlAttribute(tag, "height")) > 0,
          `${label}: inline image dimensions`);
      }
    }
    const pairs = [...html.matchAll(/<link rel="alternate" hreflang="(en|zh-CN)" href="([^"]+)"/gu)];
    if (pairs.length) {
      assert.deepEqual(pairs.map((p) => p[1]).sort(), ["en", "zh-CN"], `${label}: paired language alternatives`);
      const here = pairs.find((p) => p[1] === documentLanguage);
      const other = pairs.find((p) => p[1] !== documentLanguage);
      assert.ok(here && other, `${label}: paired language matches page metadata`);
      const otherUrl = new URL(other[2]);
      assert.equal(otherUrl.origin, siteOrigin, `${label}: language counterpart stays on site`);
      assert.ok(/^\/articles\/[a-z0-9-]+\/?$/u.test(otherUrl.pathname), `${label}: language counterpart path`);
      const counterpart = await read(path.join(otherUrl.pathname.slice(1), "index.html"));
      assert.ok(counterpart.includes(`hreflang="${documentLanguage}" href="${here[2]}"`), `${label}: reciprocal language counterpart`);
    }
  }
}

assert.ok(externalArticleBodyLinkCount > 0, "missing external article-body link regression coverage");

const homeGraph = getJsonLd(home, "home")["@graph"];
const expectedPublisherType = siteConfig.publisher.type === "person" ? "Person" : "Organization";
assert.ok(homeGraph.some((item) => item["@type"] === expectedPublisherType));
assert.ok(homeGraph.some((item) => item["@type"] === "WebSite"));
assert.ok(homeGraph.some((item) => item["@type"] === "WebPage"));

const articleGraph = getJsonLd(article, "article")["@graph"];
const articleSchema = articleGraph.find((item) => item["@type"] === "Article");
assert.ok(articleSchema, "article: missing Article structured data");
assert.ok(articleSchema.headline.length > 0, "article: missing headline");
assert.match(articleSchema.datePublished, /^\d{4}-\d{2}-\d{2}T/);
assert.equal(articleSchema.inLanguage, article.match(/<html lang="([^"]+)"/)[1], "article: language metadata mismatch");
assert.ok(articleGraph.some((item) => item["@type"] === "BreadcrumbList"));

const [zhHome, zhRss] = await Promise.all([
  read(path.join("zh", "index.html")),
  read(path.join("zh", "rss.xml"))
]);
assert.match(zhRss, /<language>zh-CN<\/language>/);
for (const [language, page] of [["en", home], ["zh-CN", zhHome]]) {
  for (const widget of ["data-spin", "data-firefly", "data-lamps"]) {
    assert.ok(page.includes(widget), `${language} Playroom: missing ${widget}`);
  }
}
for (const route of ["articles", "topics", "about"]) {
  await read(path.join(route, "index.html"));
  await read(path.join("zh", route, "index.html"));
}
const itemLinks = (payload) => [...payload.matchAll(/<item>.*?<link>([^<]+)<\/link>/gsu)].map((match) => match[1]);
const englishLinks = itemLinks(rss);
const chineseLinks = itemLinks(zhRss);
assert.ok(englishLinks.length > 0 && chineseLinks.length > 0, "Playroom: both feeds need articles");
for (const link of chineseLinks) {
  const story = new URL(link);
  assert.equal(story.origin, siteOrigin, "Chinese feed: same-site link");
  assert.match(story.pathname, /^\/articles\/[a-z0-9-]+-zh\/?$/u, "Chinese feed: translated article path");
  const original = story.pathname.replace(/-zh(\/?)$/u, "$1");
  assert.ok(englishLinks.some((url) => new URL(url).pathname === original), "Chinese feed: English counterpart in RSS");
}

// The sitemap must enumerate exactly the live indexable HTML routes, not redirects,
// helper pages or thin archives kept only for readers.
const indexablePages = new Map();
const shareImages = new Set();
const internalRoutes = new Set(htmlFiles.map((file) => htmlRoute(dist, file)).filter(Boolean));
const canonicalLinks = (html, rel) => [...html.matchAll(/<link\b[^>]*>/giu)]
  .map(([tag]) => tag).filter((tag) => getHtmlAttribute(tag, "rel") === rel);
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  const route = htmlRoute(dist, file);
  assert.equal(normalizePageAnchors(html, internalRoutes, siteOrigin), html, `${file}: off-canonical internal page link`);
  if (!route) continue;
  const robotsTag = findMeta(html, "name", "robots");
  const robots = robotsTag && getHtmlAttribute(robotsTag, "content");
  if (!robots?.split(",").map((value) => value.trim()).includes("index")) continue;
  const expected = new URL(route, siteOrigin).href;
  const canonical = canonicalLinks(html, "canonical");
  assert.equal(canonical.length, 1, `${route}: one canonical URL`);
  assert.equal(getHtmlAttribute(canonical[0], "href"), expected, `${route}: canonical is the directory URL`);
  assert.equal(getHtmlAttribute(findMeta(html, "property", "og:url") ?? "", "content"), expected, `${route}: share URL agrees`);
  const title = html.match(/<title>([^<]+)<\/title>/iu)?.[1];
  assert.ok(title, `${route}: non-empty title`);
  const socialImage = getHtmlAttribute(findMeta(html, "property", "og:image") ?? "", "content");
  assert.ok(socialImage && new URL(socialImage).protocol === "https:", `${route}: HTTPS social image`);
  if (/^\/articles\/[a-z0-9-]+\/$/u.test(route)) {
    const meta = (name, key = "property") => getHtmlAttribute(findMeta(html, key, name) ?? "", "content");
    const image = new URL(meta("og:image"));
    assert.equal(image.origin, siteOrigin, `${route}: self-hosted share card`);
    assert.match(image.pathname, /^\/share-cards\/[a-z0-9-]+-[a-f0-9]{12}\.jpg$/u);
    assert.ok(!shareImages.has(image.href), `${route}: every edition has its own share image`);
    shareImages.add(image.href);
    assert.equal(meta("twitter:card", "name"), "summary_large_image");
    assert.equal(meta("twitter:image", "name"), image.href);
    assert.ok(meta("og:image:alt"), `${route}: card alt text`);
    assert.equal(meta("og:image:type"), "image/jpeg");
    const card = await readFile(path.join(dist, image.pathname.slice(1)));
    const { format, width, height } = await sharp(card).metadata();
    assert.deepEqual([format, width, height], ["jpeg", 1200, 600]);
    assert.ok(card.byteLength < 500_000, `${route}: share card must stay below 500 KB`);
    assert.ok(html.includes(`data-preview="${image.pathname}"`), `${route}: sharing panel matches metadata`);
  }
  const alts = new Map(canonicalLinks(html, "alternate").filter((tag) => getHtmlAttribute(tag, "hreflang"))
    .map((tag) => [getHtmlAttribute(tag, "hreflang"), getHtmlAttribute(tag, "href")]));
  const lang = html.match(/<html lang="([^"]+)"/u)?.[1];
  indexablePages.set(expected, { alts, lang, title });
}
const sitemapFiles = (await readdir(dist)).filter((file) => /^sitemap-\d+\.xml$/u.test(file));
const sitemapRows = (await Promise.all(sitemapFiles.map((file) => read(file)))).join("");
const sitemapUrls = [...sitemapRows.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((match) => match[1]);
assert.deepEqual(sitemapUrls.sort(), [...indexablePages.keys()].sort(), "sitemap and indexable HTML routes must match exactly");
const titles = [...indexablePages.values()].map(({ title }) => title);
assert.equal(new Set(titles).size, titles.length, "distinct titles for indexable Playroom pages");

for (const [url, { alts, lang }] of indexablePages) {
  if (!alts.size) continue;
  assert.equal(alts.get(lang), url, `${url}: localized page points to itself`);
  for (const [language, alternate] of alts) {
    const other = indexablePages.get(alternate);
    assert.ok(other, `${url}: indexable language alternate ${alternate}`);
    if (language !== "x-default") {
      assert.equal(other.lang, language, `${url}: language of alternate`);
      assert.equal(other.alts.get(lang), url, `${url}: alternate links back`);
    }
  }
}
assert.match(sitemapRows, /<lastmod>\d{4}-\d{2}-\d{2}/u, "sitemap includes actual article modification dates");
console.log(`Canonical URLs validated: ${indexablePages.size} indexable pages, sitemap, and reciprocal language URLs.`);

console.log(`Article sharing validated: ${shareImages.size} unique large JPEG cards and matched previews.`);
console.log(`SEO validation passed: ${htmlFiles.length} HTML pages, article schema, RSS, robots, and sitemap.`);
