// The contact form's storage endpoint and the site's own event log.

import { id, json, nowIso, rateLimited, visitorKey } from "./store.mjs";

export async function contact(env, request) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  // Two bodies arrive: the hydrated form posts JSON, and a click that lands
  // before React hydrates (or with JavaScript off) posts the form natively.
  // Both must store the message — the native one is the fallback that keeps
  // a visitor's note from being lost to a hydration race.
  const nativeForm = (request.headers.get("content-type") || "").includes("form-urlencoded");
  let body;
  try {
    if (nativeForm) {
      body = Object.fromEntries((await request.formData()).entries());
    } else {
      body = await request.json();
    }
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  // Back to the form either way: a native submit must never leave the
  // visitor sitting on a bare JSON answer. The hydrated path ignores these
  // responses (it reads them with fetch), only the fallback follows them.
  const back = (ok) =>
    new Response(null, { status: 303, headers: { location: `/contact/?${ok ? "sent" : "error"}=1` } });
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!message) return nativeForm ? back(false) : json({ error: "invalid_message" }, 400);
  if (!/^[^@\s]+@[^@\s]+$/.test(email)) return nativeForm ? back(false) : json({ error: "invalid_email" }, 400);
  if (name.length > 200) return nativeForm ? back(false) : json({ error: "invalid_name" }, 400);
  if (message.length > 20000) return nativeForm ? back(false) : json({ error: "message_too_long" }, 400);
  // Generous but present: retries, a chatty visitor and QA's scripted
  // batteries (e2e + real-use + replays, one shared egress IP) all fit with
  // room to spare; the cap only stops one address flooding the inbox.
  if (await rateLimited(env, request, { table: "shipsite_contact_messages", windowSeconds: 3600, limit: 240 })) {
    return nativeForm ? back(false) : json({ error: "rate_limited" }, 429);
  }
  const path = typeof body.path === "string" ? body.path.slice(0, 200) : "/contact/";
  // Storage failures answer a stable code — the handler never throws past
  // validation, so the route's contract is always a JSON answer.
  try {
    await env.DB.prepare(
      "INSERT INTO shipsite_contact_messages (id, path, payload, visitor, created_at) VALUES (?, ?, ?, ?, ?)",
    ).bind(id("msg"), path, JSON.stringify({ name, email, message }), visitorKey(request), nowIso()).run();
  } catch (error) {
    console.error("contact storage failed", error);
    return nativeForm ? back(false) : json({ error: "storage_unavailable" }, 503);
  }
  return nativeForm ? back(true) : json({ ok: true });
}

export async function events(env, request) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  // One event or a batch: {name, path, props} or {events: [...]}. A normal
  // multi-run session (estimate + deep scan + copy, a beacon per action)
  // must never lose rows to the limit, so the allowance is sized above any
  // real session (400/min) and a batch is stored under one limit check.
  const list = Array.isArray(body.events) ? body.events : [body];
  if (list.length === 0 || list.length > 50) return json({ error: "invalid_batch" }, 400);
  const rows = [];
  for (const item of list) {
    const name = typeof item?.name === "string" ? item.name : "";
    if (!/^[a-z][a-z0-9_-]{0,39}$/.test(name)) return json({ error: "invalid_name" }, 400);
    // The money funnel is the Worker's own: a browser claim of a payment is
    // refused with 400 and stored as nothing, so revenue is only ever a row
    // the payment code itself wrote.
    if (name === "purchase" || name === "refund" || name === "checkout_started" || name === "checkout_completed") {
      return json({ error: "reserved_name" }, 400);
    }
    rows.push({
      name,
      path: typeof item.path === "string" ? item.path.slice(0, 200) : null,
      props:
        item.props && typeof item.props === "object" && !Array.isArray(item.props)
          ? JSON.stringify(item.props).slice(0, 2000)
          : null,
    });
  }
  if (await rateLimited(env, request, { table: "shipsite_events", timeColumn: "occurred_at", windowSeconds: 60, limit: 400 })) {
    return json({ error: "rate_limited" }, 429);
  }
  // Analytics must never turn into a failed request on the page: a storage
  // failure answers a stable 503 code instead of throwing past validation.
  try {
    for (const row of rows) {
      await env.DB.prepare(
        "INSERT INTO shipsite_events (id, name, path, props, visitor, occurred_at) VALUES (?, ?, ?, ?, ?, ?)",
      ).bind(id("evt"), row.name, row.path, row.props, visitorKey(request), nowIso()).run();
    }
    // Housekeeping: the event log keeps 90 days.
    if (Math.random() < 0.05) {
      await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?")
        .bind(new Date(Date.now() - 90 * 86400_000).toISOString())
        .run();
    }
  } catch (error) {
    console.error("event storage failed", error);
    return json({ error: "storage_unavailable" }, 503);
  }
  return json({ ok: true }, 202);
}

// GET /api/stats/estimates — the home honest-proof section's counters: the
// real number of completed browser estimates and deep scans, counted from
// this site's own event record (the tool_use / task_complete events the
// tools beacon on completion). Integers only — nothing personal, no per-visitor rows — and
// cache-friendly, so reading it on every page view stays cheap.
export async function estimateStats(env, request) {
  try {
    // Completed runs only, once per attempt: duplicate deliveries of the
    // same attempt (a retried batch) collapse on attempt_id.
    const estimates = await env.DB.prepare(
      `SELECT COUNT(DISTINCT COALESCE(json_extract(props, '$.attempt_id'), id)) AS n FROM shipsite_events
       WHERE name IN ('tool_use', 'task_complete', 'used_tool', 'got_result') AND props LIKE '%"tool":"browser-ai-estimate"%'`,
    ).first();
    const deepScans = await env.DB.prepare(
      `SELECT COUNT(DISTINCT COALESCE(json_extract(props, '$.attempt_id'), id)) AS n FROM shipsite_events
       WHERE name IN ('tool_use', 'task_complete', 'used_tool', 'got_result') AND props LIKE '%"tool":"pro-cloud-deep-scan"%'`,
    ).first();
    // Results produced in the past 7 days (orq_r1xno77g1i): the same real
    // completed runs, windowed to the week. Both tools count — a produced
    // result is a result. The cutoff is the same ISO form the rows carry.
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const last7 = await env.DB.prepare(
      `SELECT COUNT(DISTINCT COALESCE(json_extract(props, '$.attempt_id'), id)) AS n FROM shipsite_events
       WHERE name IN ('tool_use', 'task_complete', 'used_tool', 'got_result') AND occurred_at >= ?`,
    ).bind(cutoff).first();
    return json(
      {
        estimates: estimates?.n ?? 0,
        deepScans: deepScans?.n ?? 0,
        last7days: last7?.n ?? 0,
      },
      200,
      { "Cache-Control": "public, max-age=60" },
    );
  } catch (error) {
    console.error("api GET /api/stats/estimates failed", error);
    return json({ error: "stats_unavailable" }, 503);
  }
}
