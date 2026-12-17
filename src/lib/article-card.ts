// Build-time only. Font outlines are rendered locally, independent of browser/system fonts.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import sharp from "sharp";
import { articleCategoryLabel } from "./categories";
import { getArticleSlug, type ArticleEntry } from "./articles";
import { getArticleHeroImage } from "./images";
import { siteConfig } from "../config/site";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 600;
// Bump when changing the visual design so old card URLs aren't reused by social caches.
const STYLE_REV = "playroom-ticket-02";
const DEFAULT_COVER = "/images/library/pages/page-analysis-1536.webp";
const require = createRequire(import.meta.url);
type Glyph = { id: number; advanceWidth: number; path: { toSVG(): string } };
type OutlineFont = { unitsPerEm: number; glyphForCodePoint(codepoint: number): Glyph };
const fontkit = require("fontkit") as { create(bytes: Buffer): OutlineFont };

function readCover(cover?: string) {
  // Never fetch third-party covers during build. All regular editorial covers are local.
  const safe = cover && /^\/images\/(?:articles|library)\/[a-z0-9/_.-]+$/i.test(cover)
    && !cover.split("/").includes("..") ? cover : DEFAULT_COVER;
  return readFileSync(resolve(process.cwd(), "public", safe.slice(1)));
}

export function describeArticleCard(article: ArticleEntry) {
  const slug = getArticleSlug(article);
  const isZh = /^zh(?:-|$)/i.test(article.data.language ?? siteConfig.site.language);
  const title = article.data.title;
  const category = articleCategoryLabel(article.data.category, isZh);
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: siteConfig.site.timezone }).format(article.data.publishedAt);
  const cover = readCover(getArticleHeroImage(article)?.largeSrc);
  const key = createHash("sha256").update(JSON.stringify([STYLE_REV, title, category, date, isZh])).update(cover).digest("hex").slice(0, 12);
  const filename = `${slug}-${key}`;
  return { title, category, date, cover, isZh, filename, url: `/share-cards/${filename}.jpg` };
}

const fontCss = require.resolve("@fontsource/noto-serif-sc/700.css");
const fontFiles = [...readFileSync(fontCss, "utf8").matchAll(/url\(\.\/(files\/[^)]+\.woff2)\)[^;]*;\s*unicode-range:\s*([^;]+);/g)]
  .map((match) => ({
    file: resolve(dirname(fontCss), match[1]),
    ranges: match[2].split(",").map((item) => {
      const [lo, hi = lo] = item.trim().slice(2).split("-");
      return [parseInt(lo.replaceAll("?", "0"), 16), parseInt(hi.replaceAll("?", "f"), 16)];
    })
  }));
const fonts = new Map<string, OutlineFont>();
const glyphs = new Map<string, { glyph: Glyph; font: OutlineFont }>();

function lookup(char: string) {
  const cached = glyphs.get(char);
  if (cached) return cached;
  const codepoint = char.codePointAt(0) ?? 32;
  for (const subset of fontFiles) {
    if (!subset.ranges.some(([lo, hi]) => codepoint >= lo && codepoint <= hi)) continue;
    let font = fonts.get(subset.file);
    if (!font) {
      font = fontkit.create(readFileSync(subset.file));
      fonts.set(subset.file, font);
    }
    const glyph = font.glyphForCodePoint(codepoint);
    if (glyph.id !== 0) {
      const result = { font, glyph };
      glyphs.set(char, result);
      return result;
    }
  }
  if (char !== "?") return lookup("?");
  throw new Error("Noto Serif SC share-card fonts not available");
}
function advance(char: string, size: number) {
  const { glyph, font } = lookup(char);
  return (glyph.advanceWidth ?? font.unitsPerEm) / font.unitsPerEm * size;
}
function width(text: string, size: number) {
  return [...text].reduce((sum, char) => sum + advance(char, size), 0);
}
function outline(text: string, x: number, y: number, size: number, ink: string, track = 0) {
  let cursor = x;
  const paths = [...text].map((char) => {
    const { glyph, font } = lookup(char);
    const d = glyph.path.toSVG();
    const at = cursor.toFixed(2);
    const scale = size / font.unitsPerEm;
    cursor += advance(char, size) + track;
    return d && `<path d="${d}" transform="translate(${at} ${y}) scale(${scale} ${-scale})"/>`;
  }).join("");
  return `<g fill="${ink}">${paths}</g>`;
}

function wrap(title: string, size: number, maxWidth: number, isZh: boolean) {
  const tokens = isZh ? [...new Intl.Segmenter("zh", { granularity: "word" }).segment(title)].map(({ segment }) => segment) : title.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[，。！？）》：、；」』]|[^\s\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}，。！？）》：、；」』]+|\s+/gu) ?? [];
  const lines: string[] = [];
  let line = "";
  for (const token of tokens) {
    if (width(line + token, size) <= maxWidth || !line || /^[，。！？）》：、；」』]/u.test(token)) line += token;
    else { lines.push(line.trim()); line = token.trimStart(); }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function titleLayout(title: string, isZh: boolean) {
  const clean = title.normalize("NFC").replace(/\s+/gu, " ").trim();
  for (let size = isZh ? 59 : 73; size >= 38; size -= 1) {
    const lines = wrap(clean, size, 530, isZh);
    if (!isZh && size > 55 && lines.length > 2 && lines.some((line) => line.length < 10)) continue;
    if (lines.length <= 4 && lines.every((line) => width(line, size) <= 544) && (lines.length + .1) * size * 1.12 <= 300) return { size, lines };
  }
  const size = 38;
  const lines = wrap(clean, size, 515, isZh).slice(0, 4);
  return { size, lines: lines.map((line, index) => {
    const truncated = index === 3 && lines.join("").replace(/\s/g, "") !== clean.replace(/\s/g, "");
    let text = line;
    if (truncated || width(text, size) > 530) {
      while (text && width(text + "…", size) > 530) text = [...text].slice(0, -1).join("");
      return text.trimEnd() + "…";
    }
    return text;
  }) };
}

type Card = ReturnType<typeof describeArticleCard>;
export async function renderArticleCard(card: Card) {
  const { title, category, isZh, date, cover } = card;
  const { lines, size } = titleLayout(title, isZh);
  const leading = size * 1.13;
  const firstBaseline = 318 - (lines.length - 1) * leading / 2 + size * .3;
  const coverBytes = await sharp(cover).resize(688, 566, { fit: "cover", position: "centre" }).jpeg({ quality: 93 }).toBuffer();
  const x = 59;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="600" viewBox="0 0 1200 600">
  <defs>
    <linearGradient id="paper" x2="1" y2="1"><stop stop-color="#21132e"/><stop offset="1" stop-color="#0d0914"/></linearGradient>
    <linearGradient id="inkFade" x2="1" y2="0"><stop stop-color="#191024"/><stop offset=".30" stop-color="#191024" stop-opacity=".68"/><stop offset="1" stop-color="#1a1124" stop-opacity="0"/></linearGradient>
    <linearGradient id="floor" x2="0" y2="1"><stop stop-color="#170f22" stop-opacity="0"/><stop offset="1" stop-color="#130c1d" stop-opacity=".74"/></linearGradient>
    <pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".68" fill="#eed4f4" opacity=".16"/></pattern>
    <clipPath id="frame"><path d="M623 17H1158L1183 42V558L1158 583H476Z"/></clipPath>
  </defs>
  <rect width="1200" height="600" fill="url(#paper)"/>
  <path d="M0 450Q144 380 413 582H0Z" fill="#583044" opacity=".32"/>
  <rect x="20" y="20" width="1160" height="560" fill="url(#dots)" opacity=".48"/>
  <g clip-path="url(#frame)">
    <image x="496" y="17" width="688" height="566" xlink:href="data:image/jpeg;base64,${coverBytes.toString("base64")}"/>
    <rect x="475" y="15" width="445" height="568" fill="url(#inkFade)"/>
    <rect x="470" y="401" width="720" height="185" fill="url(#floor)"/>
  </g>
  <path d="M622 17H1158L1183 42V558L1158 583H42L17 558V42L42 17H591" fill="none" stroke="#b183ac" stroke-opacity=".42"/>
  <path d="M623 17l-23 90M476 583l13-52M17 57V42l25-25H95m1010 566h53l25-25v-30" fill="none" stroke="#e6a873" stroke-width="2" stroke-opacity=".83"/>
  <g transform="translate(53 48) scale(.61)" fill="#f5c797">
    <path d="M8 42 26.7 9.5c2.3-4 7.6-4.1 10.2-.2L56 38c-9.2-6.1-15.4-7.1-23.6-4.9C23.5 35.5 16.1 42 8 42Z"/>
    <path d="M6.4 49c9.6 1 17.1-4.7 27.9-8.2 8.7-2.8 16-1.2 23.4 5.2l3 6.3c1.1 2.1-.5 4.7-2.9 4.7H6.3c-2.7 0-4-2.6-2.7-4.9L6.4 49Z"/>
  </g>
  ${outline("ASHFOG", 102, 78, 29, "#f9eddf", 2.8)}
  ${outline("PLAYROOM JOURNAL", 60, 114, 13, "#c1a3ba", 2.6)}
  <path d="M60 150H113" stroke="#f0b379" stroke-width="2"/><circle cx="121" cy="150" r="3" fill="#d5ef88"/>
  ${outline(category.toUpperCase(), 137, 156, 17, "#d5ef88", isZh ? 2 : 1.7)}
  ${lines.map((line, i) => outline(line, x, firstBaseline + i * leading, size, "#fcf1e5")).join("")}
  <path d="M60 500H427M60 504H110" stroke="#b98cab" stroke-opacity=".56"/>
  ${outline("ASHFOG.COM", 60, 548, 20, "#f0bb8c", 2.2)}
  ${outline(date.replaceAll("-", " / "), 274, 548, 16, "#dbc5d6", .5)}
  <path d="M1085 81h41m-20-21v42" stroke="#f6e5ed" stroke-opacity=".62"/>
  <circle cx="1105.5" cy="81" r="15" fill="none" stroke="#f6e5ed" stroke-opacity=".55"/>
  <path d="M1109 508h31v31m-31 0 31-31" fill="none" stroke="#d8ee92" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M536 547h13m-6.5-6.5v13m14 5h22m-11-11v22" fill="none" stroke="#8f708e" stroke-opacity=".48"/>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: "4:4:4" }).toBuffer();
}
