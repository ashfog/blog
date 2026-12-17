import { createHash } from "node:crypto";
import twikoo from "./upstream/index.js";
import { retrySeconds } from "./quota.mjs";
import { meteredD1, meterScope } from "./metered-d1.mjs";
export { CommentQuota } from "./quota.mjs";

const ownerSettings = Object.freeze({
  SITE_NAME: "ASHFOG",
  SITE_URL: "https://ashfog.com",
  AKISMET_KEY: "",
  ASHFOG_MODERATION_POLICY: "direct-v1",
  DISPLAYED_FIELDS: "nick,mail",
  REQUIRED_FIELDS: "nick",
  SHOW_REGION: "false",
  SHOW_IMAGE: "false",
  IMAGE_CDN: "",
  LIMIT_LENGTH: "500",
  LIMIT_PER_MINUTE: "5",
});

function md5(value) {
  return createHash("md5").update(value, "utf8").digest("hex");
}

async function configuration(db) {
  // A new database does not yet have Twikoo's config table.
  return await db.prepare('SELECT value FROM "config" LIMIT 1').first("value");
}

function applyOwnerSettings(config, resetPassword) {
  let updated = config;
  if (!config.ASHFOG_MODERATION_POLICY) {
    updated = { ...updated, AKISMET_KEY: "", ASHFOG_MODERATION_POLICY: "direct-v1" };
  }
  // The Twikoo client sends md5(password); the server hashes it again.
  // Recover only from a dashboard secret. Repair the earlier single-hash
  // reset only when the stored verifier still matches that exact secret.
  if (!config.ASHFOG_ADMIN_RESET_V2 && typeof resetPassword === "string"
      && resetPassword.length >= 16 && resetPassword.length <= 256 && resetPassword.trim()) {
    const clientDigest = md5(resetPassword);
    if (!config.ASHFOG_ADMIN_RESET_V1 || config.ADMIN_PASS === clientDigest) {
      updated = { ...updated, ADMIN_PASS: md5(clientDigest),
        ASHFOG_ADMIN_RESET_V1: true, ASHFOG_ADMIN_RESET_V2: true };
    }
  }
  return updated;
}

async function requireOwner(env) {
  const db = env.DB;
  try {
    const existing = await configuration(db);
    if (existing) {
      if (!ready(existing)) return false;
      const config = JSON.parse(existing);
      const updated = applyOwnerSettings(config, env.TWIKOO_RESET_PASSWORD);
      if (updated !== config) {
        await db.prepare('UPDATE "config" SET value = ? WHERE value = ?')
          .bind(JSON.stringify(updated), existing).run();
      }
      return true;
    }
  } catch (error) {
    if (!String(error).includes("no such table")) throw error;
  }

  // Never expose upstream first-run SET_PASSWORD to public traffic. Only
  // an owner with dashboard write access can supply this temporary secret.
  if (typeof env.TWIKOO_OWNER_PASSWORD !== "string" || env.TWIKOO_OWNER_PASSWORD.length < 24) return false;
  const hash = md5(md5(env.TWIKOO_OWNER_PASSWORD));
  const initial = JSON.stringify({ ...ownerSettings, ADMIN_PASS: hash });
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS "config" ("value" TEXT NOT NULL DEFAULT \'\')'),
    db.prepare('INSERT INTO "config" (value) SELECT ? WHERE NOT EXISTS (SELECT 1 FROM "config")').bind(initial),
  ]);
  return ready(await configuration(db));
}

function ready(value) {
  if (!value) return false;
  const config = JSON.parse(value);
  return typeof config.ADMIN_PASS === "string" && !!config.ADMIN_PASS
    && config.SHOW_REGION === "false"
    && config.REQUIRED_FIELDS === "nick" && !config.IMAGE_CDN;
}

const payloadBytes = 24_576;
const pause = "留言暂时关闭，请稍后再试。 / Comments are paused. Please try again later.";

function reply(env, status, message, retry) {
  const headers = {
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": env.SITE_ORIGIN,
    "Vary": "Origin",
  };
  if (retry) headers["Retry-After"] = String(retry);
  return Response.json({ code: 1000, message }, { status, headers });
}

async function parseEvent(request) {
  const maximum = Number(request.headers.get("Content-Length"));
  if (maximum > payloadBytes) return { error: 413 };
  const stream = request.clone().body?.getReader();
  if (!stream) return { error: 400 };
  const decoder = new TextDecoder();
  let bytes = 0;
  let json = "";
  while (true) {
    const { value, done } = await stream.read();
    if (done) break;
    bytes += value.length;
    if (bytes > payloadBytes) { void stream.cancel(); return { error: 413 }; }
    json += decoder.decode(value, { stream: true });
  }
  try {
    const event = JSON.parse(json + decoder.decode()).event;
    return typeof event === "string" ? { event } : { error: 400 };
  } catch { return { error: 400 }; }
}

function internal(stub, path, payload) {
  return stub.fetch("https://budget.internal/" + path, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin");
    if (origin && origin !== env.SITE_ORIGIN) return new Response(null, { status: 403 });
    if (request.method === "OPTIONS") {
      if (origin !== env.SITE_ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Origin": env.SITE_ORIGIN,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "3600",
        "Vary": "Origin",
      } });
    }
    if (request.method !== "GET" && request.method !== "POST") return new Response(null, { status: 405 });
    if (request.method === "POST" && origin !== env.SITE_ORIGIN) return new Response(null, { status: 403 });

    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    try {
      if (!(await env.IP_REQUESTS.limit({ key: ip })).success) return reply(env, 429, pause, 60);
      let posting = false;
      if (request.method === "POST") {
        const parsed = await parseEvent(request);
        if (parsed.error) return reply(env, parsed.error, "Invalid comment request.");
        posting = parsed.event === "COMMENT_SUBMIT";
        if (posting && !(await env.IP_SUBMISSIONS.limit({ key: ip })).success) {
          return reply(env, 429, pause, 60);
        }
      }

      const gate = env.COMMENT_QUOTA.get(env.COMMENT_QUOTA.idFromName("ashfog"));
      const opened = await internal(gate, "admit", { posting });
      if (!opened.ok) return reply(env, 503, pause, 60);
      const admitted = await opened.json();
      if (!admitted.ok) return reply(env, 429, pause, admitted.retryAfter);

      const meter = { reads: 0, writes: 0, size: 0, exhausted: false };
      const pending = [];
      const scopedCtx = new Proxy(ctx, { get(target, key) {
        if (key === "waitUntil") return (promise) => pending.push(promise);
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      } });
      const metered = { ...env, DB: meteredD1(env.DB) };
      let response;
      try {
        response = await meterScope.run(meter, async () => {
          if (!await requireOwner(metered)) return reply(env, 503, pause, 60);
          return twikoo.fetch(request, metered, scopedCtx);
        });
      } finally {
        ctx.waitUntil(Promise.allSettled(pending)
          .then(() => internal(gate, "settle", { day: admitted.day, ...meter }))
          .catch(() => { /* Leave the reservation in place if reconciliation failed. */ }));
      }
      return meter.exhausted ? reply(env, 429, pause, retrySeconds()) : response;
    } catch {
      // A missing or unhealthy budget service must not leave the database exposed.
      return reply(env, 503, pause, 60);
    }
  },
};
