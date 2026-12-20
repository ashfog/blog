import { z } from "astro/zod";

const line = (max: number) => z.string().trim().min(1).max(max);
const base = {
  id: z.string().max(48).regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/),
  title: line(120)
};
const image = z.object({
  src: z.string().regex(/^\/images\/articles\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*\.webp$/),
  alt: z.string().trim().min(5).max(180)
}).strict();
const side = image.extend({ label: line(40) });
const coordinate = z.number().min(0).max(100);

const interaction = z.discriminatedUnion("type", [
  z.object({
    ...base, type: z.literal("shadow"),
    angle: z.number().int().min(0).max(359),
    elevation: z.number().int().min(27).max(75)
  }).strict(),
  z.object({
    ...base, type: z.literal("hotspots"), image,
    points: z.array(z.object({
      x: coordinate, y: coordinate, title: line(60), text: line(360)
    }).strict()).min(1).max(8)
  }).strict(),
  z.object({
    ...base, type: z.literal("quiz"),
    options: z.array(z.object({
      label: line(100), feedback: line(360), correct: z.boolean()
    }).strict()).min(2).max(5).refine(
      options => options.filter(o => o.correct).length === 1, "Choose exactly one correct answer"
    )
  }).strict(),
  z.object({ ...base, type: z.literal("compare"), before: side, after: side }).strict(),
  z.object({
    ...base, type: z.literal("steps"),
    items: z.array(z.object({
      label: line(40), title: line(90), text: line(480), image: image.optional()
    }).strict()).min(2).max(12)
  }).strict()
]);

export type Interaction = z.infer<typeof interaction>;
export const interactions = z.array(interaction).min(1).max(12).refine(
  blocks => new Set(blocks.map(b => b.id)).size === blocks.length, "Duplicate interaction ID"
);

// Strip only localizable strings when checking the two editions.
export function interactionPlan(blocks: Interaction[] = []) {
  return JSON.stringify(blocks, (key, value) => ["title", "text", "alt", "label", "feedback"].includes(key) ? undefined : value);
}
