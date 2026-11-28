// The contact form's storage endpoint and the site's own event log.

import { id, json, nowIso, rateLimited, visitorKey } from "./store.mjs";

export async function contact(env, request) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return json({ error: "invalid_message" }, 400);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "invalid_email" }, 400);
  if (message.length > 20000) return json({ error: "message_too_long" }, 400);
  // The store is the only thing here that can throw: keep the refusal shapes
  // above at 400/429 and report a store failure with a stable code instead of
  // letting the handler 500.
  try {
    if (await rateLimited(env, request, { table: "shipsite_contact_messages", windowSeconds: 3600, limit: 10 })) {
      return json({ error: "rate_limited" }, 429);
    }
    const path = typeof body.path === "string" ? body.path.slice(0, 200) : "/contact/";
    await env.DB.prepare(
      "INSERT INTO shipsite_contact_messages (id, path, payload, visitor, created_at) VALUES (?, ?, ?, ?, ?)",
    ).bind(id("msg"), path, JSON.stringify({ email, message }), visitorKey(request), nowIso()).run();
  } catch {
    return json({ ok: false, error: "store_unavailable" }, 503);
  }
  return json({ ok: true });
}

// GET /api/stats/estimates — the home honest-proof strip's data source: the
// real count of completed browser estimates and deep scans from this site's
// own event record. Integers only, nothing personal. Cache-friendly: the
// numbers move slowly, so the answer carries a short public cache lifetime.
export async function stats(env) {
  let estimates = 0;
  let deepScans = 0;
  try {
    const rows = await env.DB.prepare(
      `SELECT json_extract(props, '$.tool') AS tool, COUNT(*) AS n
       FROM shipsite_events
       WHERE name = 'tool_use'
         AND json_extract(props, '$.tool') IN ('browser-ai-estimate', 'pro-cloud-deep-scan')
       GROUP BY tool`,
    ).all();
    for (const row of rows.results ?? []) {
      if (row.tool === "browser-ai-estimate") estimates = row.n;
      else if (row.tool === "pro-cloud-deep-scan") deepScans = row.n;
    }
  } catch {
    // The store could not answer: the count stays at zero. This endpoint
    // never invents a number.
  }
  return json({ estimates, deepScans }, 200, { "Cache-Control": "public, max-age=60" });
}

export async function events(env, request) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const name = typeof body.name === "string" ? body.name : "";
  if (!/^[a-z][a-z0-9_-]{0,39}$/.test(name)) return json({ error: "invalid_name" }, 400);
  const path = typeof body.path === "string" ? body.path.slice(0, 200) : null;
  let props = null;
  if (body.props && typeof body.props === "object" && !Array.isArray(body.props)) {
    props = JSON.stringify(body.props).slice(0, 2000);
  }
  if (await rateLimited(env, request, { table: "shipsite_events", timeColumn: "occurred_at", windowSeconds: 60, limit: 60 })) {
    return json({ error: "rate_limited" }, 429);
  }
  // The beacon is best effort: a store that cannot answer must never turn
  // into a 500 on the page's console. The visitor's scan result does not
  // depend on the record; the answer says honestly whether it stored.
  try {
    await env.DB.prepare(
      "INSERT INTO shipsite_events (id, name, path, props, visitor, occurred_at) VALUES (?, ?, ?, ?, ?, ?)",
    ).bind(id("evt"), name, path, props, visitorKey(request), nowIso()).run();
    // Housekeeping: the event log keeps 90 days.
    if (Math.random() < 0.05) {
      await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?")
        .bind(new Date(Date.now() - 90 * 86400_000).toISOString())
        .run();
    }
  } catch {
    return json({ ok: true, stored: false, error: "store_unavailable" }, 202);
  }
  return json({ ok: true }, 202);
}
