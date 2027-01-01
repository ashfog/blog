import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { parseFrontmatter } from "astro/markdown";
import { interactions, interactionPlan } from "../src/lib/magazine.ts";
import { magazineLayout } from "../src/lib/magazine-layout.mjs";
import { project, angleFromPoint, shadowText } from "../src/components/magazine/light.mjs";
import { routeMap } from "../src/components/magazine/branch-route.ts";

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

const fold = { type: "fold", id: "post", title: "Open the letter", label: "Tuesday",
  opening: "Dear Mum,", inside: ["It rained.", "We stayed in."], closing: "Love, A." };
const lens = { ...map, type: "lens", id: "lens", zoom: 2.5 };
const music = { type: "music", id: "waltz", title: "Try it", text: "A note for a raindrop", tempo: 112, notes: [1,3,4,0,5,4,2,1] };
const fork = { type: "branch", id: "fork", title: "Which way?", scenes: [
  { id: "hall", title: "Meet me", text: "Take your pick", choices: [{label: "Left", to: "door"}, {label:"Right", to:"home"}] },
  { id: "door", title: "The door", text: "Turn the key", choices: [{ label: "Open", to: "home" }] },
  { id: "home", title: "Home", text: "Welcome!" }
] };

const dailyBlocks = [];
for (const slug of ["paper-strips-held-by-crossings", "room-in-the-train-lunch-basket", "a-path-for-courtyard-rainwater"]) {
  const source = await readFile(new URL("../src/content/articles/2027/01/" + slug + ".md", import.meta.url), "utf8");
  dailyBlocks.push(...parseFrontmatter(source).frontmatter.interactions);
}
const all = [desk, quiz, map, compare, steps, fold, lens, music, fork, ...dailyBlocks];

test("all twelve block types round-trip, including steps with and without images", () => {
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
  for (const block of all) {
    assert.ok(examples.some(example => example.type === block.type), "Missing skill example for " + block.type);
  }
  assert.ok(examples.some(example => example.receipt), "Missing receipt example");
});

test("stories can rejoin or end independently, but every path must be finite and reachable", () => {
  const [hall, door, home] = fork.scenes;
  const left = { ...door, choices: undefined };
  assert.ok(interactions.safeParse([{ ...fork, scenes: [hall, left, home] }]).success);
  const go = to => ({ ...door, choices: [{label:"Go", to}] });
  for (const scenes of [
    [], [hall, door, home, home], [hall, door, home, {...home, id:"unused"}],
    [hall, go("hall"), home], [hall, go("door"), home], [hall, go("absent"), home],
    [{...hall, choices:[hall.choices[0]]}, door, home],
    [{...hall, choices:[hall.choices[0],hall.choices[0]]}, door, home],
    [hall, door, {...home, choices:[]}]
  ]) assert.equal(interactions.safeParse([{...fork, scenes}]).success, false);
  const [a,c,b] = routeMap([hall,home,door]);
  assert.ok(a.x < b.x && b.x < c.x);
  const [origin,first,second] = routeMap([hall,left,home]);
  assert.ok(first.x === second.x && first.y !== second.y && origin.x < first.x);
});

test("new reading controls keep mechanics identical across translations", () => {
  const story = structuredClone(fork);
  story.scenes[0].choices[0].label = "向左";
  story.scenes[2].text = "到家了。";
  const translate = { ...fold, label:"星期二", opening:"妈妈", inside:["下雨了。","我们没出门。"], closing:"想你" };
  const original = interactionPlan([fork, fold, lens, music]);
  assert.equal(original, interactionPlan([story,translate,lens,{...music,text:"雨点"}]));
  story.scenes[0].choices.reverse();
  for (const change of [story,{...fold,inside:["一段"]},{...lens,zoom:2},{...lens,reveal:image},
    {...music,tempo:90},{...music,notes:[...music.notes].reverse()}]) {
    assert.notEqual(original, interactionPlan([fork,fold,lens,music].map(b => b.id === change.id ? change : b)));
  }
});

test("fold, lens and music controls reject empty, out-of-range or inert content", () => {
  const valid = { ...lens, zoom: 1, reveal: { ...image, src: compare.after.src } };
  assert.ok(interactions.safeParse([valid]).success);
  for (const bad of [{...fold, inside:[]},{...fold, inside:[" "]},{...fold, inside:Array(7).fill("Hi")},
    {...lens, zoom:1},{...lens,zoom:1,reveal:image},{...lens,zoom:4.1},{...lens,points:[]},
    {...lens, reveal: {...image,src:"https://example.org/hidden.webp"}},
    {...music,tempo:54},{...music,tempo:161},{...music,tempo:90.1},{...music,notes:[1]},
    ...[0,6,-1,2.5].map(pitch => ({...music,notes:Array(8).fill(pitch)})),{...music,notes:Array(13).fill(1)}
  ]) assert.equal(interactions.safeParse([bad]).success, false);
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



test("weave, packing and channels are registered and translations preserve their mechanics", async () => {
  const blocks = [];
  for (const slug of ["paper-strips-held-by-crossings", "room-in-the-train-lunch-basket", "a-path-for-courtyard-rainwater"]) {
    const editions = [];
    for (const suffix of ["", "-zh"]) {
      const source = await readFile(new URL("../src/content/articles/2027/01/" + slug + suffix + ".md", import.meta.url), "utf8");
      editions.push(interactions.parse(parseFrontmatter(source).frontmatter.interactions));
    }
    assert.equal(interactionPlan(editions[0]), interactionPlan(editions[1]));
    blocks.push(editions[0][0]);
  }
  const [weave, pack, channels] = blocks;
  assert.deepEqual(blocks.map(b => b.type), ["weave", "pack", "channels"]);

  const { weavePattern, weaveStats, flipCrossing, reverseWeave, togglePack, packUsed, channelFlow, channelMask, rotateChannel } = await import("../src/components/magazine/handwork.mjs");
  const plain = weavePattern(5, 5, "plain");
  assert.deepEqual(weaveStats(plain), {changes:40, longest:1});
  assert.deepEqual(weaveStats(weavePattern(5, 5, "twill")), {changes:20, longest:2});
  assert.deepEqual(reverseWeave(reverseWeave(plain)), plain);
  assert.equal(reverseWeave(plain)[0], "01010");
  assert.deepEqual(flipCrossing(flipCrossing(plain, 2, 3), 2, 3), plain);
  assert.deepEqual(flipCrossing(plain, 9, 0), plain);

  let selected = [];
  for (const id of ["sandwiches", "cooler", "thermos", "cups", "mandarins"]) {
    const result = togglePack(pack.items, pack.capacity, selected, id);
    assert.equal(result.ok, true);
    selected = result.selected;
  }
  assert.equal(packUsed(pack.items, selected), 8);
  const overflow = togglePack(pack.items, pack.capacity, selected, "nuts");
  assert.deepEqual(overflow, {selected, ok:false, missing:1});
  selected = togglePack(pack.items, pack.capacity, selected, "sandwiches").selected;
  assert.equal(packUsed(pack.items, selected), 6);
  assert.equal(togglePack(pack.items, pack.capacity, selected, "missing").ok, false);

  assert.equal(channelMask("l0"), 1 | 2);
  assert.equal(channelMask("l1"), 2 | 4);
  assert.equal(channelMask("l3"), 8 | 1);
  assert.equal(rotateChannel("t3"), "t0");
  assert.equal(rotateChannel("#"), "#");
  const initialFlow = channelFlow(channels.grid, channels.inlet, channels.outlets);
  assert.deepEqual(initialFlow.wet, [0, 1, 2]);
  assert.equal(initialFlow.complete, false);
  const solved = [
    ["s1", "s1", "t2", "s1"],
    ["#", "l0", "t1", "s1"],
    ["l0", "s1", "l0", "s1"]
  ];
  assert.deepEqual(channelFlow(solved, 0, channels.outlets), {
    wet:[0,1,2,3,6,7,10,11], reached:[0,1,2], leaks:0, complete:true
  });
  const broken = structuredClone(solved);
  broken[0][2] = rotateChannel(broken[0][2]);
  assert.equal(channelFlow(broken, 0, channels.outlets).complete, false);

  const badPack = structuredClone(pack);
  badPack.pairs[0].requires = ["sandwiches", "missing"];
  const duplicatePack = structuredClone(pack);
  duplicatePack.items[1].id = duplicatePack.items[0].id;
  const impossiblePack = structuredClone(pack);
  impossiblePack.pairs[0].requires = ["sandwiches", "cooler", "thermos", "container"];
  for (const bad of [
    {...weave, pattern:["11111"]},
    {...weave, pattern:["11111","11111","11111","11111","11112"]},
    {...weave, warp:["red","#ffffff","#000000"]},
    badPack, duplicatePack, impossiblePack,
    {...pack, capacity:13},
    {...channels, inlet:3},
    {...channels, grid:[["s0","s0"],["s0","s0","s0"]], outlets:[{row:0,label:"A",text:"Garden"}]},
    {...channels, grid:[["s9","s0"],["s0","s0"]]},
    {...channels, outlets:[channels.outlets[0],channels.outlets[0]]},
    {...channels, grid:solved}
  ]) assert.equal(interactions.safeParse([bad]).success, false, JSON.stringify(bad));

  assert.notEqual(interactionPlan([weave]), interactionPlan([{...weave,pattern:plain}]));
  assert.notEqual(interactionPlan([pack]), interactionPlan([{...pack,capacity:9}]));
  assert.notEqual(interactionPlan([channels]), interactionPlan([{...channels,grid:broken}]));
});
