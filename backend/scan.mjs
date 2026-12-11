// The Pro cloud deep scan: auth, plan, allowance, scoring, storage. The
// stored report carries scores and pattern reasons only — no sentence or
// paragraph text — so the privacy promise ("the text is deleted once your
// report is saved") holds for everything the server keeps. QA reads the
// session the same way the free estimate's tool states do.

import { countWords, deepScan, splitParagraphBlocks } from "../lib/ai-estimate-core.mjs";
import { buildPdf, reportToPdfLines } from "./pdf.mjs";
import { enrichWithLlm } from "./llm.mjs";
import { getSession, id, json, nowIso, planFor } from "./store.mjs";

async function recordEvent(env, name, path, props) {
  await env.DB.prepare(
    "INSERT INTO shipsite_events (id, name, path, props, visitor, occurred_at) VALUES (?, ?, ?, ?, 'server', ?)",
  ).bind(id("evt"), name, path, JSON.stringify(props), nowIso()).run();
}

// POST /api/scan/deep  body: { text }
// 401 signed out · 402 plan required · 400 empty/too long · 429 allowance
// spent (body carries resetsAt) · 200 { report }
export async function deepScanRoute(env, request) {
  const session = await getSession(env, request);
  if (!session) return json({ error: "not_signed_in" }, 401);
  const plan = await planFor(env, session.user_sub);
  if (!plan.tier || plan.status !== "active") return json({ error: "plan_required" }, 402);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const text = typeof body?.text === "string" ? body.text : "";
  const words = countWords(text);
  if (!text.trim() || words === 0) return json({ error: "empty_text" }, 400);
  const wordLimit = plan.maxWords ?? 3000;
  if (words > wordLimit) return json({ error: "too_long", words, limit: wordLimit }, 400);
  if (plan.scansUsed >= plan.scansLimit) {
    return json({ error: "allowance_spent", resetsAt: plan.resetsAt }, 429);
  }
  const estimate = deepScan(text);
  // The LLM lane (backend contract) adds a model's second opinion per
  // paragraph when the owner's LLM_API_KEY is on the Worker; without it this
  // is null and the report keeps the engine's scores alone.
  const llm = await enrichWithLlm(env, text);
  const report = {
    id: id("rpt"),
    createdAt: nowIso(),
    words: estimate.words,
    paragraphCount: estimate.paragraphCount,
    pct: estimate.pct,
    band: estimate.band,
    paragraphs: estimate.paragraphs,
    ...(llm ? { llm } : {}),
  };
  await env.DB.prepare(
    "INSERT INTO shipsite_reports (id, user_sub, created_at, words, paragraph_count, pct, band_key, band_name, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(
    report.id,
    session.user_sub,
    report.createdAt,
    report.words,
    report.paragraphCount,
    report.pct,
    report.band.key,
    report.band.name,
    JSON.stringify(report),
  ).run();
  // The archive holds the newest 10 reports per subscriber; older ones go.
  const extra = await env.DB.prepare(
    "SELECT id FROM shipsite_reports WHERE user_sub = ? ORDER BY created_at DESC, id DESC LIMIT -1 OFFSET 10",
  ).bind(session.user_sub).all();
  for (const row of extra.results ?? []) {
    await env.DB.prepare("DELETE FROM shipsite_reports WHERE id = ?").bind(row.id).run();
  }
  await recordEvent(env, "tool_use", "/account/", {
    tool: "pro-cloud-deep-scan",
    words: report.words,
    pct: report.pct,
  });
  // The paid funnel's second event: this subscriber's first paid run.
  if (plan.scansUsed === 0) {
    await recordEvent(env, "first_paid_use", "/api/scan/deep", {
      tool: "pro-cloud-deep-scan",
      tier: plan.tier,
    });
  }
  return json({ report });
}

export async function listReports(env, request) {
  const session = await getSession(env, request);
  if (!session) return json({ error: "not_signed_in" }, 401);
  const rows = await env.DB.prepare(
    "SELECT id, created_at, words, paragraph_count, pct, band_key, band_name FROM shipsite_reports WHERE user_sub = ? ORDER BY created_at DESC, id DESC LIMIT 10",
  ).bind(session.user_sub).all();
  const reports = (rows.results ?? []).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    words: row.words,
    paragraphCount: row.paragraph_count,
    pct: row.pct,
    band: { key: row.band_key, name: row.band_name },
  }));
  return json({ reports });
}

// A stored report belongs to the subscriber who ran it — no id guessing.
async function ownedReport(env, request, reportId) {
  const session = await getSession(env, request);
  if (!session) return { error: json({ error: "not_signed_in" }, 401) };
  const row = await env.DB.prepare(
    "SELECT payload FROM shipsite_reports WHERE id = ? AND user_sub = ?",
  ).bind(reportId, session.user_sub).first();
  if (!row) return { error: json({ error: "not_found" }, 404) };
  return { report: JSON.parse(row.payload) };
}

export async function getReport(env, request, { reportId }) {
  const owned = await ownedReport(env, request, reportId);
  if (owned.error) return owned.error;
  return json({ report: owned.report });
}

export async function deleteReport(env, request, { reportId }) {
  const session = await getSession(env, request);
  if (!session) return json({ error: "not_signed_in" }, 401);
  await env.DB.prepare("DELETE FROM shipsite_reports WHERE id = ? AND user_sub = ?")
    .bind(reportId, session.user_sub).run();
  return json({ ok: true });
}

export async function exportPdf(env, request, { reportId }) {
  const owned = await ownedReport(env, request, reportId);
  if (owned.error) return owned.error;
  const bytes = buildPdf(reportToPdfLines(owned.report, { plainOverall: "" }));
  await recordEvent(env, "download", "/account/", {
    tool: "pro-cloud-deep-scan",
    format: "pdf",
    reportId,
  });
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="deep-scan-report-${reportId}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
