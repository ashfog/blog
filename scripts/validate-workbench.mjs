import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const requiredFiles = [
  "SKILL.md",
  "AGENTS.md",
  "CLAUDE.md",
  ".github/workflows/publish-article.yml",
  ".github/workflows/promote-article.yml",
  "site.config.json",
  "schemas/site-config.schema.json",
  "scripts/validate-site-config.mjs",
  "scripts/validate-articles.mjs",
  "package.json",
  "src/config/site.ts",
  "src/components/SiteMark.astro",
  "src/themes/ashfog-playroom/theme.json",
  "src/themes/ashfog-playroom/theme.css",
  "src/themes/ashfog-playroom/PlayroomHome.astro",
  "src/themes/ashfog-playroom/PocketCabinet.astro",
  "src/pages/zh/index.astro",
  "src/pages/zh/articles/index.astro",
  "src/pages/zh/topics/index.astro",
  "src/pages/zh/about.astro",
  "src/pages/rss.xml.ts",
  "src/pages/zh/rss.xml.ts",
  "src/themes/ashfog-playroom/StoriesShelf.astro",
  "src/themes/ashfog-playroom/FullSearch.astro",
  "src/pages/search.astro",
  "src/pages/zh/search.astro",
  "src/styles/global.css",
  "src/layouts/BaseLayout.astro",
  "src/pages/articles/[...slug].astro",
  "skills/ashfog-article-publisher/SKILL.md",
  "skills/ashfog-article-publisher/agents/openai.yaml",
  "skills/ashfog-magazine/SKILL.md",
  "skills/ashfog-magazine/agents/openai.yaml",
  "skills/ashfog-magazine/references/blocks.md",
  "skills/ashfog-magazine/references/publishing.md",
  "skills/ashfog-magazine/scripts/check-issue.mjs",
  "scripts/package-magazine.py",
  "scripts/magazine.test.mjs",
  "src/lib/magazine.ts",
  "src/components/magazine/MagazineBlock.astro",
  "editorial/article-policy.md",
  "editorial/categories.json",
  "editorial/image-library.json",
  "src/content.config.ts",
  "README.md"
];

async function read(relativePath) {
  try {
    return await readFile(new URL(relativePath, root), "utf8");
  } catch (error) {
    throw new Error(`Missing workbench file: ${relativePath}`, { cause: error });
  }
}

function validateSkillFrontmatter(contents, expectedName, relativePath) {
  const match = contents.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) throw new Error(`${relativePath} has no YAML frontmatter`);

  const keys = [...match[1].matchAll(/^([a-z][a-z0-9-]*):/gm)].map((entry) => entry[1]);
  if (keys.join(",") !== "name,description") {
    throw new Error(`${relativePath} frontmatter must contain only name and description`);
  }
  if (!match[1].includes(`name: ${expectedName}`)) {
    throw new Error(`${relativePath} must declare name: ${expectedName}`);
  }
}

const files = Object.fromEntries(
  await Promise.all(requiredFiles.map(async (path) => [path, await read(path)]))
);

validateSkillFrontmatter(files["SKILL.md"], "ashfog-publishing-workbench", "SKILL.md");
validateSkillFrontmatter(files["skills/ashfog-magazine/SKILL.md"], "ashfog-magazine", "skills/ashfog-magazine/SKILL.md");
validateSkillFrontmatter(
  files["skills/ashfog-article-publisher/SKILL.md"],
  "ashfog-article-publisher",
  "skills/ashfog-article-publisher/SKILL.md"
);

for (const adapter of ["AGENTS.md", "CLAUDE.md"]) {
  if (!files[adapter].includes("root `SKILL.md`")) {
    throw new Error(`${adapter} must delegate article work to the root SKILL.md`);
  }
}

const rootSkill = files["SKILL.md"];
const publisherSkill = files["skills/ashfog-article-publisher/SKILL.md"];
const magazinePath = "skills/ashfog-magazine/SKILL.md";
if (!rootSkill.includes(magazinePath) ||
    !files["skills/ashfog-magazine/agents/openai.yaml"].includes("$ashfog-magazine")) {
  throw new Error("The publishing contract and skill prompt must lead to ashfog-magazine");
}
const contentSchema = files["src/content.config.ts"];
if (!rootSkill.includes("site.config.json")) {
  throw new Error("The root skill must load site.config.json");
}

for (const requiredText of [
  "src/content/articles/YYYY/MM/<slug>.md",
  "publishedAt:",
  "language: zh-CN",
  "translationOf",
  "heroImageUrl",
  "heroImageAlt",
  "cover-768.webp",
  "sources:",
  "publish/<slug>",
  "pnpm run build"
]) {
  if (!rootSkill.includes(requiredText)) {
    throw new Error(`The bilingual publishing contract must contain ${requiredText}`);
  }
}

if (!contentSchema.includes("language: z.string()")) {
  throw new Error("The article schema must support an optional article language override");
}
if (!contentSchema.includes("}).strict().superRefine")) {
  throw new Error("The article schema must reject unknown or misspelled Frontmatter fields");
}
if (!contentSchema.includes('pattern: "**/*.md"')) {
  throw new Error("The article loader must expose the same Markdown-only contract as publishing workflows");
}
if (
  !contentSchema.includes("Article tags must be unique lowercase hyphenated slugs")
  || !contentSchema.includes("heroImageId must reference editorial/image-library.json")
  || !contentSchema.includes("External image URLs must use HTTPS")
  || !contentSchema.includes("heroImageUrl and heroImageAlt must be provided together")
  || !contentSchema.includes("Use either heroImageId or heroImageUrl, not both")
) {
  throw new Error("The article schema must validate topic slugs, image-library overrides, and external hero images");
}
if (
  !contentSchema.includes('url.startsWith("https://")')
  || !files["scripts/validate-articles.mjs"].includes("raw HTML is not allowed")
  || !files["scripts/validate-articles.mjs"].includes("article images must use a direct HTTPS URL")
  || !files["scripts/validate-articles.mjs"].includes("article images require meaningful alt text")
) {
  throw new Error("Article validation must reject unsafe source protocols and active Markdown HTML");
}

const baseLayout = files["src/layouts/BaseLayout.astro"];
if (!baseLayout.includes("lang={language}") || !baseLayout.includes("inLanguage: language")) {
  throw new Error("BaseLayout must apply the resolved page language to HTML and structured data");
}

const articlePage = files["src/pages/articles/[...slug].astro"];
if (!articlePage.includes("const articleLanguage = article.data.language ?? siteConfig.site.language") || !articlePage.includes("language={articleLanguage}")) {
  throw new Error("Article pages must fall back from the article language to site.language");
}

const validationWorkflow = files[".github/workflows/publish-article.yml"];
for (const requiredText of [
  '"publish/**"',
  "contents: read",
  "src/content/articles/",
  "pnpm run build",
  "--name-status --no-renames",
  '"100644"',
  "actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803",
  "pnpm/action-setup@f520eceda224fe1a4aed5a2a27a194379a409996",
  "actions/setup-node@820762786026740c76f36085b0efc47a31fe5020"
]) {
  if (!validationWorkflow.includes(requiredText)) {
    throw new Error(`The article validation workflow must contain ${requiredText}`);
  }
}

const promotionWorkflow = files[".github/workflows/promote-article.yml"];
for (const requiredText of [
  "workflow_run:",
  '"Validate article candidate"',
  "contents: write",
  "src/content/articles/",
  "refs/heads/main",
  "--name-status --no-renames",
  '"100644"',
  "actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803"
]) {
  if (!promotionWorkflow.includes(requiredText)) {
    throw new Error(`The article promotion workflow must contain ${requiredText}`);
  }
}

if (!files["package.json"].includes('"build:articles": "node scripts/validate-articles.mjs"')) {
  throw new Error("The complete build must execute article safety and storage validation");
}

for (const contractFile of [
  "site.config.json",
  "editorial/article-policy.md",
  "src/content.config.ts",
  "editorial/image-library.json",
  "README.md"
]) {
  if (!publisherSkill.includes(contractFile)) {
    throw new Error(`The article publisher skill must load ${contractFile}`);
  }
}


const openAiYaml = files["skills/ashfog-article-publisher/agents/openai.yaml"];
if (!openAiYaml.includes("$ashfog-article-publisher")) {
  throw new Error("The OpenAI skill prompt must invoke $ashfog-article-publisher");
}

console.log(`Repository contract validation passed: ${requiredFiles.length} required files and delegation contracts.`);
