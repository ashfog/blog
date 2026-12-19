import assert from "node:assert/strict";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { getHtmlAttribute, getArticleProseHtml, transformExternalArticleLinks } from "./lib/external-article-links.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const articlesDirectory = path.join(root, "dist", "articles");
const siteConfig = JSON.parse(await readFile(path.join(root, "site.config.json"), "utf8"));
const articleDirectories = (await readdir(articlesDirectory, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory());

let articlePageCount = 0;
let externalLinkCount = 0;
const dimensions = new Map();

for (const directory of articleDirectories) {
  const articlePath = path.join(articlesDirectory, directory.name, "index.html");
  const source = await readFile(articlePath, "utf8");
  // Both editions share their illustrations. Read each local file once, never fetch remote media.
  const prose = getArticleProseHtml(source) ?? "";
  for (const [tag] of prose.matchAll(/<img\b[^>]*>/giu)) {
    const src = getHtmlAttribute(tag, "src");
    if (!/^\/images\/articles\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(src) || dimensions.has(src)) continue;
    const { width, height } = await sharp(path.join(root, "dist", src)).metadata();
    assert.ok(width && height, `Missing image dimensions: ${src}`);
    dimensions.set(src, { width, height });
  }
  const transformed = transformExternalArticleLinks(source, siteConfig.site.url, dimensions);
  assert.ok(transformed.articleProseFound, `${directory.name}: missing article prose`);

  articlePageCount += 1;
  externalLinkCount += transformed.externalLinkCount;
  if (transformed.html !== source) await writeFile(articlePath, transformed.html, "utf8");
}

assert.ok(articlePageCount > 0, "missing generated article pages");
assert.ok(externalLinkCount > 0, "missing external article-body link regression coverage");

console.log(`Article-link postprocessing passed: ${externalLinkCount} external links across ${articlePageCount} article pages.`);
