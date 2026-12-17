import { createHash } from "node:crypto";
import twikoo from "./upstream/index.js";

const ownerSettings = Object.freeze({
  SITE_NAME: "ASHFOG",
  SITE_URL: "https://ashfog.com",
  AKISMET_KEY: "MANUAL_REVIEW",
  DISPLAYED_FIELDS: "nick,mail",
  REQUIRED_FIELDS: "nick",
  SHOW_REGION: "false",
  SHOW_IMAGE: "false",
  IMAGE_CDN: "",
  LIMIT_LENGTH: "500",
  LIMIT_PER_MINUTE: "5",
});

async function configuration(db) {
  // A new database does not yet have Twikoo's config table.
  return await db.prepare('SELECT value FROM "config" LIMIT 1').first("value");
}

async function requireOwner(env) {
  const db = env.DB;
  try {
    const existing = await configuration(db);
    if (existing) return ready(existing);
  } catch (error) {
    if (!String(error).includes("no such table")) throw error;
  }

  // Never expose upstream first-run SET_PASSWORD to public traffic. Only
  // an owner with dashboard write access can supply this temporary secret.
  if (typeof env.TWIKOO_OWNER_PASSWORD !== "string" || env.TWIKOO_OWNER_PASSWORD.length < 24) return false;
  const hash = createHash("md5").update(env.TWIKOO_OWNER_PASSWORD).digest("hex");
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
    && config.AKISMET_KEY === "MANUAL_REVIEW" && config.SHOW_REGION === "false"
    && config.REQUIRED_FIELDS === "nick" && !config.IMAGE_CDN;
}

export default {
  async fetch(request, env, ctx) {
    const requestOrigin = request.headers.get("Origin");
    if (requestOrigin && requestOrigin !== env.SITE_ORIGIN) return new Response(null, { status: 403 });
    if (!await requireOwner(env)) {
      return new Response("Comments are not available.", {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }
    return await twikoo.fetch(request, env, ctx);
  },
};
