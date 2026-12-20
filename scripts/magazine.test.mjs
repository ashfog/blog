import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { parseFrontmatter } from "astro/markdown";
import { interactions, interactionPlan } from "../src/lib/magazine.ts";
import { magazineLayout } from "../src/lib/magazine-layout.mjs";
import { project, angleFromPoint, shadowText } from "../src/components/magazine/light.mjs";

const desk = { id: "desk", type: "shadow", title: "Borrow a lamp", angle: 300, elevation: 28 };
const image = { src: "/images/articles/example/walk.webp", alt: "A short walk." };
const option = { label: "The first path", feedback: "Try again.", correct: false };
const quiz = { id: "turn", type: "quiz", title: "Which way?", options: [
  option, { label: "Left", feedback: "Exactly!", correct: true }
] };
const map = { id: "map", type: "hotspots", title: "Explore", image, points: [
  { x: 8, y: 95, title: "Start here", text: "By the railings." }
] };
const compare = { id: "bridge", type: "compare", title: "Then and now",
  before: { ...image, label: "Then" }, after: { ...image, src: "/images/articles/example/now.webp", label: "Now" } };
const step = { label: "First", title: "Set out", text: "Take a walk." };
const steps = { id: "walk", type: "steps", title: "Go for a walk", items: [step, { ...step, image }] };

test("all five block types round-trip, including steps with and without images", () => {
  const all = [desk, quiz, map, compare, steps];
  assert.deepEqual(interactions.parse(all), all);
});

test("magazine skill links resolve within the portable skill and its examples pass the real schema", async () => {
  const skill = new URL("../skills/ashfog-magazine/", import.meta.url);
  const pending = new Set([new URL("SKILL.md", skill).href]);
  const examples = [];
  for (const page of pending) {
    const body = await readFile(new URL(page), "utf8");
    if (!page.endsWith(".md")) continue;
    for (const [, link] of body.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
      if (link.startsWith("https://")) continue;
      const target = new URL(link, page);
      assert.ok(target.href.startsWith(skill.href), link);
      pending.add(target.href);
    }
    if (page.endsWith("/blocks.md")) {
      for (const [, yaml] of body.matchAll(/```yaml\r?\n([\s\S]*?)```/g)) {
        const data = yaml.startsWith("interactions:") ? yaml : "interactions:\n" + yaml;
        const { frontmatter } = parseFrontmatter("---\n" + data + "---\n");
        examples.push(...interactions.parse(frontmatter.interactions));
      }
    }
  }
  for (const block of [desk, quiz, map, compare, steps]) {
    assert.ok(examples.some(example => example.type === block.type), "Missing skill example for " + block.type);
  }
  assert.ok(examples.some(example => example.receipt), "Missing receipt example");
});

test("unknown types, duplicate IDs, bad bounds and stray fields fail the schema", () => {
  for (const value of [[], [quiz, quiz], [{ ...desk, id: "../bad" }], [{ ...desk, type: "iframe" }],
    [{ ...desk, elevation: 0 }], [{ ...desk, angle: 360 }], [{ ...desk, angle: 2.5 }],
    [{ ...desk, onLoad: "x" }], [{ ...steps, items: [step] }], [{ ...map, points: [{ ...map.points[0], x: 101 }] }],
    [{ ...quiz, options: [option, option] }], [{ ...quiz, options: [quiz.options[1], quiz.options[1]] }]]) {
    assert.equal(interactions.safeParse(value).success, false);
  }
});

test("every illustration slot requires a local WebP and meaningful alt text", () => {
  for (const bad of [{ ...image, src: "/images/articles/example/../file.webp" }, { ...image, alt: " " },
    { ...image, src: "/images/articles/example/file.svg" }, { ...image, src: "https://example.org/img.webp" }]) {
    for (const block of [{ ...map, image: bad }, { ...compare, after: { ...bad, label: "After" } },
      { ...steps, items: [step, { ...step, image: bad }] }]) assert.equal(interactions.safeParse([block]).success, false);
  }
});

test("translations can change language but not geometry, IDs, artwork or answers", () => {
  const plan = interactionPlan([desk, quiz, map]);
  assert.equal(plan, interactionPlan([{ ...desk, title: "试一试" }, quiz, { ...map, image: { ...image, alt: "一张散步路线图" } }]));
  for (const changed of [[{ ...desk, id: "other" }, quiz, map], [{ ...desk, angle: 15 }, quiz, map],
    [desk, { ...quiz, options: [...quiz.options].reverse() }, map], [desk, quiz, { ...map, image: compare.after }]]) {
    assert.notEqual(plan, interactionPlan(changed));
  }
});

test("only ordered, one-to-one Markdown markers produce slots", () => {
  const one = "<p>::play[desk]</p>", two = "<p>::play[turn]</p>";
  assert.deepEqual(magazineLayout("<p>Hi</p>"), ["<p>Hi</p>"]);
  assert.deepEqual(magazineLayout(one + "<p>A</p>" + two, [desk, quiz]), ["", "<p>A</p>", ""]);
  for (const bad of [one, two + one, one + two + one, one + "<p>See ::play[turn]</p>"]) {
    assert.throws(() => magazineLayout(bad, [desk, quiz], "sample"), /sample/);
  }
  assert.throws(() => magazineLayout(one));
});

test("receipt shelves validate localizable copy, time and non-overlapping product zones", () => {
  const receipt = { time: "00:17", prompt: "Pick one", ending: "All done" };
  const points = [51, 95].flatMap(y => [19, 49, 81].map(x => ({ ...map.points[0], x, y })));
  const shelf = { ...map, points, receipt };
  assert.deepEqual(interactions.parse([shelf]), [shelf]);
  assert.equal(interactionPlan([shelf]), interactionPlan([{ ...shelf, receipt: { ...receipt, prompt: "请挑一件", ending: "下班" } }]));
  assert.notEqual(interactionPlan([shelf]), interactionPlan([{ ...shelf, receipt: { ...receipt, time: "01:00" } }]));
  for (const bad of [{ receipt: { ...receipt, time: "25:00" } }, { points: [points[0], points[0]] },
    { points: [{ ...points[0], y: 20 }] }, { points: [{ ...points[0], x: 96 }] }]) {
    assert.equal(interactions.safeParse([{ ...shelf, ...bad }]).success, false);
  }
});

test("the 45 degree projection is one mug high and raising the light shortens it", () => {
  const p = project(300, 45);
  assert.ok(Math.abs(Math.hypot(p.dx, p.dy) - 138) < 1e-8);
  assert.match(shadowText(p, true), /右下.*1\.00/);
  assert.match(shadowText(p, false), /down right.*1\.00/);
  for (let i = 27; i < 75; i++) assert.ok(project(0, i).ratio > project(0, i + 1).ratio);
});

test("dragging around the whole ellipse inverts the lamp angle and preserves length", () => {
  for (let a = 0; a < 360; a++) {
    const { dx, dy, lampX, lampY } = project(a, 65);
    assert.equal(angleFromPoint(lampX, lampY), a);
    assert.ok(Math.abs(Math.hypot(dx, dy) - Math.hypot(project(300, 65).dx, project(300, 65).dy)) < 1e-8);
    assert.ok(dx * lampX + dy * lampY < 0);
  }
});
