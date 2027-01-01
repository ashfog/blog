import { z } from "astro/zod";
import { channelFlow } from "../components/magazine/handwork.mjs";

const line = (max: number) => z.string().trim().min(1).max(max);
const identifier = z.string().max(48).regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
const base = {
  id: identifier,
  title: line(120)
};
const image = z.object({
  src: z.string().regex(/^\/images\/articles\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*\.webp$/),
  alt: z.string().trim().min(5).max(180)
}).strict();
const side = image.extend({ label: line(40) });
const coordinate = z.number().min(0).max(100);
const point = z.object({ x: coordinate, y: coordinate, title: line(60), text: line(360) }).strict();
const scene = z.object({
  id: identifier, title: line(80), text: line(600),
  choices: z.array(z.object({ label: line(80), to: identifier }).strict()).min(1).max(4).optional()
}).strict();

// Paths can merge, but a reader must always reach an ending.
function branchError(scenes: z.infer<typeof scene>[]) {
  const byId = new Map(scenes.map(s => [s.id, s]));
  if (byId.size !== scenes.length) return "Duplicate scene ID";
  const active = new Set<string>(), done = new Set<string>();
  function walk(id: string): string | undefined {
    if (active.has(id)) return `Circular path at ${id}`;
    if (done.has(id)) return;
    const current = byId.get(id);
    if (!current) return `Missing scene ${id}`;
    const options = current.choices ?? [];
    if (new Set(options.map(c => c.to)).size !== options.length) return `Repeated destination at ${id}`;
    active.add(id);
    for (const option of options) {
      const error = walk(option.to);
      if (error) return error;
    }
    active.delete(id);
    done.add(id);
  }
  const error = walk(scenes[0].id);
  if (error) return error;
  if (done.size !== scenes.length) return "Unreachable scene";
  if (!scenes.some(s => (s.choices?.length ?? 0) > 1)) return "Include at least one fork";
}


const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const index = z.number().int().min(0).max(3);
const packIcons = ["sandwich", "mandarin", "thermos", "cups", "cloth", "nuts", "cookie", "container", "spoon"] as const;

const interaction = z.discriminatedUnion("type", [
  z.object({
    ...base, type: z.literal("shadow"),
    angle: z.number().int().min(0).max(359),
    elevation: z.number().int().min(27).max(75)
  }).strict(),
  z.object({
    ...base, type: z.literal("hotspots"), image,
    receipt: z.object({
      time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      prompt: line(160), ending: line(240)
    }).strict().optional(),
    points: z.array(point).min(1).max(8)
  }).strict(),
  z.object({
    ...base, type: z.literal("fold"), label: line(60), opening: line(300),
    inside: z.array(line(300)).min(1).max(6), closing: line(300)
  }).strict(),
  z.object({
    ...base, type: z.literal("lens"), image, reveal: image.optional(),
    zoom: z.number().min(1).max(4), points: z.array(point).min(1).max(6)
  }).strict(),
  z.object({
    ...base, type: z.literal("branch"), scenes: z.array(scene).min(3).max(16)
  }).strict(),
  z.object({
    ...base, type: z.literal("music"), text: line(300),
    tempo: z.number().int().min(55).max(160), notes: z.array(z.number().int().min(0).max(5)).min(8).max(12)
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
  }).strict(),
  z.object({
    ...base, type: z.literal("weave"), text: line(300),
    warp: z.array(hex).min(3).max(5),
    weft: z.array(hex).min(3).max(5),
    pattern: z.array(z.string().regex(/^[01]{3,5}$/)).min(3).max(5)
  }).strict(),
  z.object({
    ...base, type: z.literal("pack"), text: line(300),
    capacity: z.number().int().min(3).max(12),
    items: z.array(z.object({
      id: identifier, label: line(40), text: line(300),
      size: z.number().int().min(1).max(6), icon: z.enum(packIcons)
    }).strict()).min(2).max(9),
    pairs: z.array(z.object({
      requires: z.array(identifier).min(2).max(5),
      title: line(80), text: line(360)
    }).strict()).min(1).max(5)
  }).strict(),
  z.object({
    ...base, type: z.literal("channels"), text: line(300),
    inlet: index,
    grid: z.array(z.array(z.string().regex(/^(?:#|x|[slt][0-3])$/)).min(2).max(4)).min(2).max(4),
    outlets: z.array(z.object({row:index, label:line(40), text:line(300)}).strict()).min(1).max(3),
    ending: line(300)
  }).strict(),
]);


export type Interaction = z.infer<typeof interaction>;
export const interactions = z.array(interaction.superRefine((block, ctx) => {
  const issue = (path: (string | number)[], message: string) => ctx.addIssue({code:"custom",path,message});
  if (block.type === "weave") {
    if (block.pattern.length !== block.weft.length || block.pattern.some(row => row.length !== block.warp.length)) {
      issue(["pattern"], "Weave pattern must match the horizontal and vertical strips");
    }
  }
  if (block.type === "pack") {
    const items = new Map(block.items.map(item => [item.id,item]));
    if (items.size !== block.items.length) issue(["items"], "Duplicate packing item ID");
    if (block.items.some(item => item.size > block.capacity)) issue(["items"], "Every item must fit in the empty basket");
    for (const [i,pair] of block.pairs.entries()) {
      if (new Set(pair.requires).size !== pair.requires.length || pair.requires.some(id => !items.has(id))) {
        issue(["pairs",i,"requires"], "A combination needs distinct, existing items");
      } else if (pair.requires.reduce((n,id)=>n+(items.get(id)?.size ?? 0),0) > block.capacity) {
        issue(["pairs",i,"requires"], "Combination exceeds basket capacity");
      }
    }
  }
  if (block.type === "channels") {
    const cols=block.grid[0].length;
    if (block.grid.some(row=>row.length!==cols)) issue(["grid"], "Channel grid must be rectangular");
    if (block.inlet >= block.grid.length) issue(["inlet"], "Inlet row is outside the grid");
    if (new Set(block.outlets.map(o=>o.row)).size !== block.outlets.length || block.outlets.some(o=>o.row>=block.grid.length)) {
      issue(["outlets"], "Outlets need distinct rows within the grid");
    }
    if (channelFlow(block.grid,block.inlet,block.outlets).complete) {
      issue(["grid"], "Start with at least one outlet disconnected");
    }
  }

  if (block.type === "branch" && block.scenes.length >= 3 && block.scenes.length <= 16) {
    const message = branchError(block.scenes);
    if (message) ctx.addIssue({ code: "custom", path: ["scenes"], message });
  }
  if (block.type === "lens" && block.zoom === 1 && (!block.reveal || block.reveal.src === block.image.src)) {
    ctx.addIssue({ code: "custom", path: ["reveal"], message: "A 1× lens needs a different reveal image" });
  }
  if (block.type === "music" && block.notes.every(n => n === 0)) {
    ctx.addIssue({ code: "custom", path: ["notes"], message: "Include at least one audible note" });
  }
  if (block.type !== "hotspots" || !block.receipt) return;
  // Receipt pins sit on the shelf lip and extend upward over the item itself.
  const valid = block.points.every(({ x, y }, i, all) =>
    x >= 15 && x <= 85 && y >= 44 && y <= 96 &&
    all.slice(0, i).every(p => Math.abs(x - p.x) >= 30 || Math.abs(y - p.y) >= 44));
  if (!valid) ctx.addIssue({ code: "custom", path: ["points"], message: "Shelf hit areas must fit the image without overlap" });
})).min(1).max(12).refine(
  blocks => new Set(blocks.map(b => b.id)).size === blocks.length, "Duplicate interaction ID"
);

// Strip only localizable strings when checking the two editions.
export function interactionPlan(blocks: Interaction[] = []) {
  return JSON.stringify(blocks, (key, value) => {
    if (key === "inside") return value.length;
    return ["title", "text", "alt", "label", "feedback", "prompt", "ending", "opening", "closing"].includes(key) ? undefined : value;
  });
}
