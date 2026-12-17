import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getHtmlAttribute } from "./external-article-links.mjs";

export async function htmlDocuments(directory) {
  return (await Promise.all((await readdir(directory, { withFileTypes: true })).map((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? htmlDocuments(file) : entry.name.endsWith(".html") ? [file] : [];
  }))).flat();
}

export function htmlRoute(directory, file) {
  const relative = path.relative(directory, file).split(path.sep).join("/");
  if (relative === "index.html") return "/";
  if (relative.endsWith("/index.html")) return "/" + relative.slice(0, -"index.html".length);
  return null;
}

export function findMeta(html, attribute, key) {
  return [...html.matchAll(/<meta\b[^>]*>/giu)]
    .map(([tag]) => tag)
    .find((tag) => getHtmlAttribute(tag, attribute) === key);
}

// Rewrite only hyperlinks to known HTML routes, keeping query strings, hashes,
// external sources, feeds, downloads and missing paths unchanged.
export function normalizePageAnchors(html, routes, site) {
  const origin = new URL(site).origin;
  return html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<a\b[^>]*>/giu, (tag) => {
    if (!/^<a\b/iu.test(tag)) return tag;
    return tag.replace(/(\shref\s*=\s*)(["'])(.*?)\2/iu, (attr, prefix, quote, href) => {
      const match = /^(https?:\/\/[^/?#]+)?(\/(?!\/)[^?#]*)([?#][\s\S]*)?$/iu.exec(href);
      if (!match || (match[1] && match[1] !== origin) || match[2].endsWith("/")) return attr;
      const target = match[2] + "/";
      if (!routes.has(target)) return attr;
      return prefix + quote + (match[1] ?? "") + target + (match[3] ?? "") + quote;
    });
  });
}

export function productionSeo(site) {
  const indexable = new Map();
  return {
    filter: (page) => indexable.has(new URL(page).pathname),
    serialize: (item) => {
      const date = indexable.get(new URL(item.url).pathname);
      return date ? { ...item, lastmod: date } : item;
    },
    integration: {
      name: "ashfog-production-seo",
      hooks: {
        "astro:build:done": async ({ dir, logger }) => {
          const directory = fileURLToPath(dir);
          const files = await htmlDocuments(directory);
          const routes = new Set(files.map((file) => htmlRoute(directory, file)).filter(Boolean));
          indexable.clear();
          await Promise.all(files.map(async (file) => {
            const html = await readFile(file, "utf8");
            const route = htmlRoute(directory, file);
            const robotsTag = findMeta(html, "name", "robots");
            const robots = robotsTag && getHtmlAttribute(robotsTag, "content");
            if (route && robots?.split(",").map((value) => value.trim()).includes("index")) {
              const modifiedTag = findMeta(html, "property", "article:modified_time");
              const date = modifiedTag && getHtmlAttribute(modifiedTag, "content");
              indexable.set(route, date);
            }
            const normalized = normalizePageAnchors(html, routes, site);
            if (normalized !== html) await writeFile(file, normalized);
          }));
          logger.info(`Prepared ${indexable.size} indexable URLs and normalized internal page links.`);
        }
      }
    }
  };
}
