import { AsyncLocalStorage } from "node:async_hooks";

export const meterScope = new AsyncLocalStorage();
const databases = new WeakMap();
const prepared = new WeakMap();

function add(result) {
  const meter = meterScope.getStore();
  if (!meter || !result || typeof result !== "object") return;
  const m = result.meta;
  if (!m) { meter.reads += 5; return; }
  meter.reads += Number(m.rows_read) || 0;
  meter.writes += Number(m.rows_written) || 0;
  if (Number(m.size_after) > 0) meter.size = Number(m.size_after);
}

function onError(error) {
  const meter = meterScope.getStore();
  if (meter && /(?:limit|quota|too many)/i.test(String(error)) && /(?:D1|SQLite|account)/i.test(String(error))) {
    meter.exhausted = true;
  }
  throw error;
}

function wrapStatement(statement) {
  const wrapped = {
    bind(...values) { return wrapStatement(statement.bind(...values)); },
    async all(...args) {
      try { const result = await statement.all(...args); add(result); return result; }
      catch (error) { return onError(error); }
    },
    async run(...args) {
      try { const result = await statement.run(...args); add(result); return result; }
      catch (error) { return onError(error); }
    },
    async first(...args) {
      // The fast API omits row metadata; account conservatively for indexed point reads.
      const meter = meterScope.getStore();
      if (meter) meter.reads += 5;
      try { return await statement.first(...args); } catch (error) { return onError(error); }
    },
    async raw(...args) {
      const meter = meterScope.getStore();
      try {
        const result = await statement.raw(...args);
        if (meter) meter.reads += Math.max(5, result.length);
        return result;
      } catch (error) { return onError(error); }
    },
  };
  prepared.set(wrapped, statement);
  return wrapped;
}

export function meteredD1(db) {
  if (!databases.has(db)) {
    databases.set(db, {
      prepare(sql) { return wrapStatement(db.prepare(sql)); },
      async batch(statements) {
        try {
          const results = await db.batch(statements.map((s) => prepared.get(s) ?? s));
          results.forEach(add);
          return results;
        } catch (error) { return onError(error); }
      },
      async exec(sql) {
        try {
          const result = await db.exec(sql);
          const meter = meterScope.getStore();
          if (meter) { meter.reads += 5 * result.count; meter.writes += result.count; }
          return result;
        } catch (error) { return onError(error); }
      },
    });
  }
  return databases.get(db);
}
