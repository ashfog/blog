// Split only Astro's already-rendered Markdown, never frontmatter or raw source.
// Article validation separately rejects raw HTML and nested markers.
export function magazineLayout(html, blocks = [], slug) {
  const parts = (html ?? "").split(/<p>::play\[([a-z][a-z0-9-]*)\]<\/p>/g);
  if (parts.length !== 2 * blocks.length + 1 ||
    parts.some((part, i) => i % 2 ? part !== blocks[(i - 1) / 2].id : part.includes("::play["))) {
    throw new Error(`${slug}: write each ::play[id] on its own paragraph, once, in interactions order`);
  }
  return parts.filter((_, i) => i % 2 === 0);
}
