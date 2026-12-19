import assert from "node:assert/strict";
import { test } from "node:test";

test("sin base de datos, /api/live responde 200 y /api/health 503", async () => {
  const saved = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    const live = await import("../app/api/live/route.js");
    const health = await import("../app/api/health/route.js");
    assert.equal((await live.GET()).status, 200);
    assert.equal((await health.GET()).status, 503);
  } finally {
    if (saved !== undefined) process.env.DATABASE_URL = saved;
  }
});
