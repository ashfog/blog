import taxonomy from "../../editorial/categories.json";

export const categoryIds = taxonomy.categories.map(({ id }) => id);
export const categoryLabels: Record<string, string> = Object.fromEntries(taxonomy.categories.map(({ id, label }) => [id, label]));
const categoryLabelsZh: Record<string, string> = Object.fromEntries(taxonomy.categories.map(({ id, labelZh }) => [id, labelZh]));

export function articleCategoryLabel(id: string, zh = false) {
  const labels = zh ? categoryLabelsZh : categoryLabels;
  return Object.hasOwn(labels, id) ? labels[id] : id;
}
