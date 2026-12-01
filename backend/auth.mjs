// Sign-in (Google), /api/auth/me and sign-out. With no Google client saved on
// the Worker, the start route answers 409 {"error": "google_auth_not_configured"}
// to program callers (the owner's step to add GOOGLE_CLIENT_ID /
// GOOGLE_CLIENT_SECRET) and a readable page to a visitor who clicks.

import {
  createSession,
  getSession,
  hex,
  htmlPage,
  id,
  json,
  nowIso,
  planFor,
  readCookie,
  redirect,
  sha256Hex,
  wantsHtml,
} from "./store.mjs";

const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";

function sanitizeNext(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return "/account/";
  return value;
}

function decodeIdTokenPayload(jwt) {
  const part = jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const padded = part + "=".repeat((4 - (part.length % 4)) % 4);
  const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function me(env, request) {
  // Signed-out is a state, never an error: with no session (or an unreadable
  // one) the answer is 200 {"authenticated": false, ...}. A bare 401 made
  // Chromium log console errors on every signed-out page load and QA's
  // navigation waits stall on that noise (run_08ec307b, finding 1). The
  // handler never throws either: a storage failure degrades to the
  // signed-out / plan-less shape instead of a 500.
  let session = null;
  try {
    session = await getSession(env, request);
  } catch {
    session = null;
  }
  if (!session) {
    return json({ authenticated: false, user: null, plan: null });
  }
  let plan = null;
  try {
    plan = await planFor(env, session.user_sub);
  } catch {
    plan = null;
  }
  let name = null;
  try {
    const user = await env.DB.prepare("SELECT name FROM shipsite_users WHERE sub = ?")
      .bind(session.user_sub)
      .first();
    name = user?.name ?? null;
  } catch {
    name = null;
  }
  return json({
    authenticated: true,
    user: { email: session.user_email, name },
    plan,
  });
}

export async function start(env, request) {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    if (wantsHtml(request)) {
      return htmlPage({
        title: "Sign-in not set up yet",
        heading: "Sign-in is not set up yet",
        paragraphs: [
          "This site signs visitors in with a Google account, and the Google sign-in client is not connected yet. Nothing is wrong with your account — the site's owner still has to finish this setup.",
          "The free estimate on the home page needs no sign-in at all. Deep scans are a Pro feature and will be available here once sign-in is switched on.",
        ],
        links: [{ label: "Back to the home page", href: "/" }],
      });
    }
    // 409 (not 200): a script probing /api/auth/google/start before the
    // owner's client exists must read the refusal from the status, not from
    // a body that looks like success. A visitor following a sign-in link
    // (a browser navigation) instead gets a 302 to the account page, which
    // explains that sign-in opens later — never a raw JSON refusal.
    const accept = request.headers.get("accept") || "";
    if (accept.includes("text/html")) {
      return new Response(null, {
        status: 302,
        headers: { Location: `${new URL(request.url).origin}/account/` },
      });
    }
    return json({ error: "google_auth_not_configured" }, 409);
  }
  const url = new URL(request.url);
  const next = sanitizeNext(url.searchParams.get("next"));
  const state = hex(16);
  const authUrl = new URL(GOOGLE_AUTH_ENDPOINT);
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", `${url.origin}/api/auth/google/callback`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");
  const headers = new Headers({ Location: authUrl.toString() });
  headers.append("Set-Cookie", `shipsite_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  headers.append("Set-Cookie", `shipsite_next=${encodeURIComponent(next)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  return new Response(null, { status: 302, headers });
}

export async function callback(env, request) {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return htmlPage({
      title: "Sign-in not set up yet",
      heading: "Sign-in is not set up yet",
      paragraphs: ["The Google sign-in client is not connected yet, so this sign-in cannot finish. Nothing you did caused this."],
      links: [{ label: "Back to the home page", href: "/" }],
    });
  }
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = readCookie(request, "shipsite_oauth_state");
  if (!code || !state || !cookieState || state !== cookieState) {
    return htmlPage({
      title: "Sign-in failed",
      heading: "We could not verify that sign-in",
      paragraphs: ["The sign-in did not complete — the check between the browser and Google did not match. Close this page and press Sign in again."],
      links: [{ label: "Back to the home page", href: "/" }],
    }, 400);
  }
  let tokenResponse;
  try {
    tokenResponse = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${url.origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }).toString(),
    });
  } catch (error) {
    // The upstream sign-in call failing is an answer, not a crash: the same
    // readable page as a rejected token, with the reason observable in logs.
    console.error("google token fetch failed", error);
    return htmlPage({
      title: "Sign-in failed",
      heading: "Google did not finish the sign-in",
      paragraphs: ["The sign-in stopped before an account was confirmed. Please try again."],
      links: [{ label: "Back to the home page", href: "/" }],
    }, 502);
  }
  if (!tokenResponse.ok) {
    return htmlPage({
      title: "Sign-in failed",
      heading: "Google did not finish the sign-in",
      paragraphs: ["The sign-in stopped before an account was confirmed. Please try again."],
      links: [{ label: "Back to the home page", href: "/" }],
    }, 502);
  }
  const tokenData = await tokenResponse.json();
  let payload;
  try {
    payload = decodeIdTokenPayload(tokenData.id_token);
  } catch {
    return htmlPage({
      title: "Sign-in failed",
      heading: "We could not read the sign-in result",
      paragraphs: ["Please try again."],
      links: [{ label: "Back to the home page", href: "/" }],
    }, 502);
  }
  const sub = typeof payload.sub === "string" ? payload.sub : null;
  const email = typeof payload.email === "string" ? payload.email : null;
  const name = typeof payload.name === "string" ? payload.name : null;
  if (!sub || !email) {
    return htmlPage({
      title: "Sign-in failed",
      heading: "No account came back from Google",
      paragraphs: ["The sign-in finished, but Google did not share an email address, so no session was opened."],
      links: [{ label: "Back to the home page", href: "/" }],
    }, 502);
  }
  await env.DB.prepare(
    `INSERT INTO shipsite_users (id, sub, email, name, created_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(sub) DO UPDATE SET email = excluded.email, name = COALESCE(excluded.name, shipsite_users.name)`,
  ).bind(id("usr"), sub, email, name, nowIso()).run();
  const { token } = await createSession(env, sub, email);
  const next = sanitizeNext(readCookie(request, "shipsite_next"));
  const headers = new Headers({ Location: next });
  headers.append("Set-Cookie", `shipsite_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 86400}`);
  headers.append("Set-Cookie", "shipsite_oauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  headers.append("Set-Cookie", "shipsite_next=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  return new Response(null, { status: 303, headers });
}

export async function signout(env, request) {
  const token = readCookie(request, "shipsite_session");
  if (token) {
    await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token_hash = ?")
      .bind(await sha256Hex(token))
      .run();
  }
  const headers = new Headers({ Location: "/" });
  headers.append("Set-Cookie", "shipsite_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  return new Response(null, { status: 303, headers });
}
