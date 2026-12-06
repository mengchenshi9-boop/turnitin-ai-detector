// The site's API router. worker.mjs hands every /api request here before the
// asset layer, so API answers get no trailing-slash redirect and no static
// fallback. Every response carries no-store and nosniff; a preview adds
// noindex, redirects included.

import { htmlPage, json, wantsHtml } from "./store.mjs";
import { ensureSchema } from "./schema.mjs";
import * as auth from "./auth.mjs";
import * as engage from "./engage.mjs";
import * as pay from "./pay.mjs";
import * as scan from "./scan.mjs";

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/api";
  const method = request.method === "HEAD" ? "GET" : request.method;
  const preview = env.SHIPSITE_ENVIRONMENT === "preview";

  const reportMatch = /^\/api\/scan\/reports\/([^/]+)$/.exec(path);
  const exportMatch = /^\/api\/scan\/reports\/([^/]+)\/export\.pdf$/.exec(path);
  const route = `${method} ${path}`;

  let handler = null;
  let params = {};
  if (route === "POST /api/scan/deep") handler = scan.deepScanRoute;
  else if (route === "GET /api/scan/reports") handler = scan.listReports;
  else if (exportMatch && method === "GET") {
    handler = scan.exportPdf;
    params = { reportId: decodeURIComponent(exportMatch[1]) };
  } else if (reportMatch && method === "GET") {
    handler = scan.getReport;
    params = { reportId: decodeURIComponent(reportMatch[1]) };
  } else if (reportMatch && method === "DELETE") {
    handler = scan.deleteReport;
    params = { reportId: decodeURIComponent(reportMatch[1]) };
  } else if (route === "GET /api/pay/plan") handler = pay.plan;
  else if (route === "GET /api/pay/checkout") handler = pay.checkout;
  else if (route === "GET /api/pay/return") handler = pay.returnPage;
  else if (route === "POST /api/pay/webhook") handler = pay.webhook;
  else if (route === "GET /api/pay/portal") handler = pay.portal;
  else if (route === "GET /api/auth/me") handler = auth.me;
  // Sign-in readiness probe: exactly {"sign_in_ready": true|false} and
  // nothing else — false while the owner's Google client is not connected.
  else if (route === "GET /api/auth/config") {
    handler = (env) => json({ sign_in_ready: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) });
  }
  else if (route === "GET /api/auth/google/start") handler = auth.start;
  else if (route === "GET /api/auth/google/callback") handler = auth.callback;
  else if (route === "POST /api/auth/signout") handler = auth.signout;
  else if (route === "POST /api/contact") handler = engage.contact;
  else if (route === "POST /api/_site/contact") handler = engage.contact;
  else if (route === "POST /api/_site/events") handler = engage.events;
  else if (route === "GET /api/stats/estimates") handler = engage.estimateStats;

  let response;
  if (handler) {
    // The database the Worker is bound to may be fresh (a local stack, a
    // throwaway check environment): make sure its tables exist before any
    // handler touches it, so a valid message or event is never a 503 from a
    // missing table.
    await ensureSchema(env);
    try {
      response = await handler(env, request, params);
    } catch (error) {
      console.error(`api ${route} failed`, error);
      response = json({ error: "server_error" }, 500);
    }
  } else if (wantsHtml(request)) {
    response = htmlPage({
      title: "Page not found",
      heading: "There is nothing at this address",
      paragraphs: [
        "The address you opened does not exist on this site. Everything the site offers starts at its home page.",
      ],
      links: [{ label: "Go to the home page", href: "/" }],
      status: 404,
    });
  } else {
    response = json({ error: "not_found" }, 404);
  }

  const headers = new Headers(response.headers);
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", "no-store");
  if (!headers.has("X-Content-Type-Options")) headers.set("X-Content-Type-Options", "nosniff");
  if (preview && !headers.has("X-Robots-Tag")) headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
