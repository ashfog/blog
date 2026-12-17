import test from "node:test";
import assert from "node:assert/strict";
import { CommentQuota, limits, reservation, retrySeconds, utcDay } from "./quota.mjs";
import { meteredD1, meterScope } from "./metered-d1.mjs";

function simulate(initial) {
  let state = initial;
  const storage = { transaction: (cb) => cb({
    get: async () => structuredClone(state),
    put: async (_key, next) => { state = structuredClone(next); },
  }) };
  const limiter = new CommentQuota({ storage });
  return {
    request: async (path, data) => {
      const res = await limiter.fetch(new Request("https://budget.internal/" + path, { method: "POST", body: JSON.stringify(data) }));
      return res.status === 204 ? undefined : res.json();
    },
    data: () => state,
  };
}
const empty = () => ({ day: utcDay(), reads: 0, writes: 0, pending: 0, requests: 0, submissions: 0, size: 0, exhausted: false });

test("admit reserves capacity and settlement records D1 rows", async () => {
  const s = simulate(empty());
  const opened = await s.request("admit", { posting: true });
  assert.equal(opened.ok, true);
  assert.equal(s.data().pending, 1);
  await s.request("settle", { day: opened.day, reads: 50, writes: 8 });
  assert.deepEqual(s.data(), { ...empty(), reads: 50, writes: 8, requests: 1, submissions: 1 });
});

test("guard denies near row caps, platform quota errors and high storage", async () => {
  for (const patch of [
    { reads: limits.reads - reservation.reads + 1 },
    { writes: limits.writes - reservation.writes + 1 },
    { exhausted: true },
    { size: limits.storageBytes },
    { requests: limits.requests },
    { writes: limits.writes - reservation.writes, pending: 1 },
  ]) {
    const s = simulate({ ...empty(), ...patch });
    const res = await s.request("admit", {});
    assert.equal(res.ok, false);
    assert.ok(res.retryAfter > 0 && res.retryAfter <= 86400);
  }
});

test("submission cap blocks posting but allows reading until shared budget fills", async () => {
  const s = simulate({ ...empty(), submissions: limits.submissions });
  assert.equal((await s.request("admit", { posting: true })).ok, false);
  assert.equal((await s.request("admit", {})).ok, true);
});

test("daily caps reset across a UTC day change, but tracked storage is not reset", async () => {
  const s = simulate({ ...empty(), day: "2001-01-01", reads: limits.reads, writes: limits.writes, size: 123 });
  assert.equal((await s.request("admit", { posting: true })).ok, true);
  assert.equal(s.data().reads, 0);
  assert.equal(s.data().size, 123);
  assert.equal(retrySeconds(Date.parse("2026-12-18T23:59:59Z")), 1);
});

test("D1 metering observes result metadata, bound statements and quota errors", async () => {
  const raw = {
    prepare: () => ({
      bind: () => raw.prepare(),
      all: async () => ({meta:{rows_read:10,rows_written:0,size_after:4096}}),
      run: async () => { throw Error("D1 account daily quota limit"); },
      first: async () => ({ok:true}),
    }),
    batch: async statements => statements.map(() => ({meta:{rows_read:3,rows_written:2}})),
  };
  const db = meteredD1(raw);
  const m = { reads: 0, writes: 0 };
  await meterScope.run(m, async () => {
    const stmt = db.prepare("fixture").bind("x");
    await stmt.all();
    await stmt.first();
    await db.batch([stmt]);
    await assert.rejects(stmt.run());
  });
  assert.deepEqual(m, { reads: 18, writes: 2, size: 4096, exhausted: true });
});
