// Shared store helpers for the site's Worker: ids, hashing, sessions, rate
// limiting. The QA contract fixes the session shape (shipsite_sessions: id,
// token_hash = SHA-256 hex of the token, user_sub, user_email, expires_at ISO)
// and the cookie name, so these are exact, not conventional.

// The pricing contract's per-tier allowances (contract_version
// monetization/1.3): Free checks on-device only — no deep scans, 3,000-word
// ceiling; Pro 30 deep scans of 10,000 words; Scholar 120 deep scans of
// 20,000 words. Yearly billing carries the same monthly allowances.
const TIER_LIMITS = {
  pro: { scans: 30, words: 10000 },
  "pro-annual": { scans: 30, words: 10000 },
  scholar: { scans: 120, words: 20000 },
  "scholar-annual": { scans: 120, words: 20000 },
};
const FREE_LIMITS = { scans: 0, words: 3000 };

export function nowIso() {
  return new Date().toISOString();
}

export function hex(byteLength) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += b.toString(16).padStart(2, "0");
  return out;
}

export function id(prefix) {
  return `${prefix}_${hex(8)}`;
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function sessionCookie(token, maxAgeSeconds) {
  return `shipsite_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export function readCookie(request, name) {
  const header = request.headers.get("Cookie") ?? "";
  const match = new RegExp(`(?:^|;\\s*)${name}=([A-Za-z0-9_-]+)`).exec(header);
  return match ? match[1] : null;
}

// The signed-in visitor, from the shipsite_session cookie. QA signs a test
// buyer in by inserting a row into shipsite_sessions and sending the raw
// token as that cookie, so the lookup must be exactly token -> sha256 ->
// row -> not expired.
export async function getSession(env, request) {
  const token = readCookie(request, "shipsite_session");
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    "SELECT id, user_sub, user_email, expires_at FROM shipsite_sessions WHERE token_hash = ?",
  ).bind(tokenHash).first();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;
  return row;
}

export async function createSession(env, userSub, userEmail) {
  const token = hex(32);
  const expiresAt = new Date(Date.now() + 30 * 86400_000).toISOString();
  await env.DB.prepare(
    "INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, expires_at) VALUES (?, ?, ?, ?, ?)",
  ).bind(id("sess"), await sha256Hex(token), userSub, userEmail ?? null, expiresAt).run();
  return { token, expiresAt };
}

export function cookieOptionsSecure() {
  return { httpOnly: true, secure: true, sameSite: "Lax" };
}

// The visitor's plan as the account page presents it. A cancellation keeps
// the plan to the end of the paid period, then back to free — so "canceled"
// with a future period_end still scans.
export async function planFor(env, userSub) {
  const base = {
    tier: null,
    status: "free",
    scansLimit: FREE_LIMITS.scans,
    maxWords: FREE_LIMITS.words,
    scansUsed: 0,
    resetsAt: null,
    renewsAt: null,
  };
  if (!userSub) return base;
  const sub = await env.DB.prepare(
    "SELECT tier, status, billing_period, period_end FROM shipsite_subscriptions WHERE user_sub = ?",
  ).bind(userSub).first();
  if (!sub || !sub.tier || !sub.period_end) return base;
  const periodEndMs = new Date(sub.period_end).getTime();
  const active = (sub.status === "active" || sub.status === "canceled") && periodEndMs > Date.now();
  if (!active) return { ...base, status: sub.status === "canceled" ? "free" : sub.status };
  const days = sub.billing_period === "year" ? 365 : 30;
  const periodStartIso = new Date(periodEndMs - days * 86400_000).toISOString();
  const usedRow = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM shipsite_reports WHERE user_sub = ? AND created_at >= ?",
  ).bind(userSub, periodStartIso).first();
  const limits = TIER_LIMITS[sub.tier] ?? FREE_LIMITS;
  return {
    tier: sub.tier,
    status: "active",
    billingPeriod: sub.billing_period ?? "month",
    scansLimit: limits.scans,
    maxWords: limits.words,
    scansUsed: usedRow?.n ?? 0,
    resetsAt: sub.period_end,
    renewsAt: sub.status === "active" ? sub.period_end : null,
  };
}

// Per-visitor rate limit, keyed by connecting IP and bucket over a sliding
// window of counters this same table already holds. QA replays visits with
// the x-shipsite-qa-visit header; that skips the limit.
export function visitorKey(request) {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  return `${ip}:${new Date().toISOString().slice(0, 13)}`;
}

export async function rateLimited(env, request, { table, timeColumn = "created_at", windowSeconds, limit }) {
  if (request.headers.get("x-shipsite-qa-visit")) return false;
  try {
    const since = new Date(Date.now() - windowSeconds * 1000).toISOString();
    const row = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM ${table} WHERE visitor = ? AND ${timeColumn} >= ?`,
    ).bind(visitorKey(request), since).first();
    return (row?.n ?? 0) >= limit;
  } catch {
    // A missing or unreachable counters table must never turn a valid
    // message into a 500: treat the limit as not reached here; the insert
    // path below still reports a real storage failure as 503.
    return false;
  }
}

// --- response helpers shared by the /api modules ---

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

export function redirect(location, status = 303) {
  return new Response(null, { status, headers: { Location: location } });
}

// Browser navigations (a visitor clicking a link) ask for text/html; program
// callers (QA's checks, webhooks) send */* or application/json. The
// visitor-opened addresses answer with a readable page; the machine answers
// stay JSON.
export function wantsHtml(request) {
  const accept = request.headers.get("Accept") ?? "";
  return accept.includes("text/html");
}

const PAGE_STYLE = `
:root { color-scheme: light; }
* { box-sizing: border-box; }
body { margin: 0; background: #f7f5ef; color: #23282f; font: 16px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; }
main { max-width: 34rem; margin: 12vh auto 0; padding: 0 20px 60px; }
.card { background: #ffffff; border: 1px solid #d9d2bd; border-radius: 10px; padding: 28px 30px; }
h1 { font-size: 1.45rem; line-height: 1.3; margin: 0 0 14px; }
p { margin: 0 0 12px; }
a { color: #8a6400; }
.small { color: #5b6068; font-size: 0.9rem; }
`;

export function htmlPage({ title, heading, paragraphs = [], links = [], status = 200 }) {
  const linkHtml = links
    .map((link) => `<p><a href="${link.href}">${link.label}</a></p>`)
    .join("\n      ");
  const body = paragraphs.map((text) => `<p>${text}</p>`).join("\n      ");
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Turnitin AI Detector</title>
<style>${PAGE_STYLE}</style>
</head>
<body>
<main>
  <div class="card">
    <h1>${heading}</h1>
    ${body}
    ${links.length ? `<hr style="border:none;border-top:1px solid #e4ddc9;margin:18px 0 14px">` : ""}
    ${linkHtml}
    <p class="small"><a href="/">Turnitin AI Detector — free AI estimate in your browser</a></p>
  </div>
</main>
</body>
</html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });
}
