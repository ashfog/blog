export const limits = Object.freeze({
  reads: 4_000_000,
  writes: 80_000,
  storageBytes: 1_000_000_000,
  requests: 10_000,
  submissions: 300,
});
export const reservation = Object.freeze({ reads: 1_000, writes: 25 });
const int = (n) => typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
export const utcDay = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
export function retrySeconds(now = Date.now()) {
  return Math.max(1, Math.ceil((Date.parse(utcDay(now) + "T00:00:00Z") + 86400_000 - now) / 1000));
}

export class CommentQuota {
  constructor(ctx) { this.storage = ctx.storage; }

  async fetch(request) {
    const payload = await request.json();
    const path = new URL(request.url).pathname;
    if (path !== "/admit" && path !== "/settle") return new Response(null, { status: 404 });
    const day = utcDay();
    return this.storage.transaction(async (tx) => {
      const old = await tx.get("daily");
      const s = old?.day === day ? old : {
        day, reads: 0, writes: 0, pending: 0, requests: 0, submissions: 0,
        size: int(old?.size), exhausted: false,
      };
      if (path === "/settle") {
        if (payload.day === day) {
          // Include the reserved floor for a query that did not return usage metadata.
          s.pending = Math.max(0, s.pending - 1);
          s.reads += int(payload.reads);
          s.writes += int(payload.writes);
          s.size = Math.max(s.size, int(payload.size));
          s.exhausted ||= payload.exhausted === true;
          await tx.put("daily", s);
        }
        return new Response(null, { status: 204 });
      }
      const posting = payload.posting === true;
      if (s.exhausted || s.size >= limits.storageBytes || s.requests >= limits.requests
          || (posting && s.submissions >= limits.submissions)
          || s.reads + (s.pending + 1) * reservation.reads > limits.reads
          || s.writes + (s.pending + 1) * reservation.writes > limits.writes) {
        return Response.json({ ok: false, retryAfter: retrySeconds() });
      }
      s.pending += 1;
      s.requests += 1;
      s.submissions += Number(posting);
      await tx.put("daily", s);
      return Response.json({ ok: true, day });
    });
  }
}
