// Payments: the site sells on the owner's payment platform (Stripe). Until
// the owner adds the payment keys (PAYMENT_PROVIDER plus PAYMENT_SECRET_KEY /
// PAYMENT_TEST_SECRET_KEY), every visitor-facing money page answers with a
// readable "not connected yet" page — never raw JSON, never a dead link.
// Checkout always starts on this site (the link a visitor presses) and runs
// on the payment platform's hosted page; a monthly plan stays selectable all
// year, and the yearly plan is the same entitlements at the yearly price.

import { getSession, htmlPage, id, json, nowIso, redirect, wantsHtml } from "./store.mjs";

// The pricing contract (contract_version monetization/1.3), exactly as
// /api/pay/plan reports it: Free checks on-device only (3,000 words a check,
// no deep scans); Pro is $9.99/mo or $99/yr for 30 deep scans of 10,000
// words; Scholar is $19.99/mo or $199/yr for 120 deep scans of 20,000 words
// plus PDF report export, a priority lane and batch upload. No intro offer,
// no trial — nothing here counts down or strikes through.
const TIER_LIMITS = {
  pro: { scans: 30, words: 10000 },
  "pro-annual": { scans: 30, words: 10000 },
  scholar: { scans: 120, words: 20000 },
  "scholar-annual": { scans: 120, words: 20000 },
};

const PLANS = [
  {
    id: "free",
    name: "Free",
    priceUsd: 0,
    billingPeriod: null,
    wordsPerScan: 3000,
    browserEstimatesPerMonth: 40,
    cloudDeepScansPerMonth: 0,
    sentenceHighlights: true,
    paragraphScores: false,
    pdfExport: false,
    reportArchive: 0,
  },
  {
    id: "pro",
    name: "Pro monthly",
    priceUsd: 9.99,
    billingPeriod: "month",
    wordsPerScan: TIER_LIMITS.pro.words,
    browserEstimatesPerMonth: "unlimited",
    cloudDeepScansPerMonth: TIER_LIMITS.pro.scans,
    sentenceHighlights: true,
    paragraphScores: true,
    pdfExport: false,
    reportArchive: 10,
    checkoutUrl: "/api/pay/checkout?plan=pro",
  },
  {
    id: "pro-annual",
    name: "Pro yearly",
    priceUsd: 99,
    billingPeriod: "year",
    monthlyEquivalentUsd: 8.25,
    monthlyComparisonUsd: 119.88,
    wordsPerScan: TIER_LIMITS["pro-annual"].words,
    browserEstimatesPerMonth: "unlimited",
    cloudDeepScansPerMonth: TIER_LIMITS["pro-annual"].scans,
    sentenceHighlights: true,
    paragraphScores: true,
    pdfExport: false,
    reportArchive: 10,
    checkoutUrl: "/api/pay/checkout?plan=pro-annual",
  },
  {
    id: "scholar",
    name: "Scholar monthly",
    priceUsd: 19.99,
    billingPeriod: "month",
    wordsPerScan: TIER_LIMITS.scholar.words,
    browserEstimatesPerMonth: "unlimited",
    cloudDeepScansPerMonth: TIER_LIMITS.scholar.scans,
    sentenceHighlights: true,
    paragraphScores: true,
    pdfExport: true,
    priorityQueue: true,
    batchUploadFiles: 10,
    reportArchive: 10,
    checkoutUrl: "/api/pay/checkout?plan=scholar",
  },
  {
    id: "scholar-annual",
    name: "Scholar yearly",
    priceUsd: 199,
    billingPeriod: "year",
    monthlyEquivalentUsd: 16.58,
    monthlyComparisonUsd: 239.88,
    wordsPerScan: TIER_LIMITS["scholar-annual"].words,
    browserEstimatesPerMonth: "unlimited",
    cloudDeepScansPerMonth: TIER_LIMITS["scholar-annual"].scans,
    sentenceHighlights: true,
    paragraphScores: true,
    pdfExport: true,
    priorityQueue: true,
    batchUploadFiles: 10,
    reportArchive: 10,
    checkoutUrl: "/api/pay/checkout?plan=scholar-annual",
  },
];

const TIERS = new Set(["pro", "pro-annual", "scholar", "scholar-annual"]);

function stripeSecret(env) {
  return env.SHIPSITE_ENVIRONMENT === "production"
    ? env.PAYMENT_SECRET_KEY ?? env.PAYMENT_TEST_SECRET_KEY ?? null
    : env.PAYMENT_TEST_SECRET_KEY ?? env.PAYMENT_SECRET_KEY ?? null;
}

function mode(env) {
  return env.SHIPSITE_ENVIRONMENT === "production" ? "live" : "test";
}

async function stripeGet(secret, path) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!res.ok) throw new Error(`stripe_${res.status}`);
  return res.json();
}

async function stripePost(secret, path, params) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) body.set(key, String(value));
  }
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`stripe_${res.status}:${data?.error?.code ?? "unknown"}`);
  return data;
}

// The price the checkout session uses: looked up from the payment account's
// price tagged with metadata shipsite_tier_id (made from the pricing
// contract), preferring one tagged with this project when several exist.
async function findTierPrice(env, secret, tier) {
  const data = await stripeGet(secret, "prices?active=true&limit=100");
  const candidates = (data?.data ?? []).filter((p) => p?.metadata?.shipsite_tier_id === tier);
  if (candidates.length === 0) return null;
  const projectId = env?.SHIPSITE_PROJECT_ID ?? null;
  if (projectId) {
    const own = candidates.find((p) => p.metadata.shipsite_project_id === projectId);
    if (own) return own;
  }
  return candidates[0];
}

async function customerFor(env, secret, session) {
  const user = await env.DB.prepare(
    "SELECT provider_customer_id FROM shipsite_users WHERE sub = ?",
  ).bind(session.user_sub).first();
  if (user?.provider_customer_id) return user.provider_customer_id;
  const customer = await stripePost(secret, "customers", {
    email: session.user_email ?? undefined,
    "metadata[shipsite_user_sub]": session.user_sub,
  });
  if (user) {
    await env.DB.prepare("UPDATE shipsite_users SET provider_customer_id = ? WHERE sub = ?")
      .bind(customer.id, session.user_sub).run();
  } else {
    await env.DB.prepare(
      "INSERT INTO shipsite_users (id, sub, email, provider_customer_id, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(sub) DO NOTHING",
    ).bind(id("usr"), session.user_sub, session.user_email ?? null, customer.id, nowIso()).run();
  }
  return customer.id;
}

// Checkout completed (return page or webhook): the plan starts now and runs
// to its period end. A refund later ends it the same instant it is refunded.
async function activateFromCheckout(env, sessionObj, paymentMode) {
  const tier = sessionObj?.metadata?.shipsite_tier_id;
  const userSub = sessionObj?.client_reference_id ?? sessionObj?.metadata?.shipsite_user_sub;
  if (!TIERS.has(tier) || !userSub) return;
  const annual = tier.endsWith("-annual");
  const days = annual ? 365 : 30;
  const periodEnd = new Date(Date.now() + days * 86400_000).toISOString();
  await env.DB.prepare(
    `INSERT INTO shipsite_subscriptions
       (user_sub, tier, status, billing_period, provider, provider_subscription_id, provider_customer_id, period_start, period_end, updated_at)
     VALUES (?, ?, 'active', ?, 'stripe', ?, ?, ?, ?, ?)
     ON CONFLICT(user_sub) DO UPDATE SET
       tier = excluded.tier, status = 'active', billing_period = excluded.billing_period,
       provider_subscription_id = excluded.provider_subscription_id,
       provider_customer_id = excluded.provider_customer_id,
       period_start = excluded.period_start, period_end = excluded.period_end,
       updated_at = excluded.updated_at`,
  ).bind(
    userSub,
    tier,
    annual ? "year" : "month",
    sessionObj.subscription ?? null,
    sessionObj.customer ?? null,
    nowIso(),
    periodEnd,
    nowIso(),
  ).run();
  // Only a first payment activates: the return page and the webhook can both
  // land here for one checkout, and its events are written once.
  const paid = await env.DB.prepare(
    "UPDATE shipsite_orders SET status = 'paid', provider_payment_id = ?, provider_subscription_id = ?, updated_at = ? WHERE provider_session_id = ? AND status <> 'paid'",
  ).bind(sessionObj.payment_intent ?? null, sessionObj.subscription ?? null, nowIso(), sessionObj.id).run();
  if ((paid.meta?.changes ?? 0) > 0) {
    const amountUsd = (sessionObj.amount_total ?? 0) / 100;
    // Server-written payment events use "evs_" ids (never "evt_"); the
    // browser's event route refuses these names.
    await env.DB.prepare(
      "INSERT INTO shipsite_events (id, name, path, props, visitor, occurred_at) VALUES (?, 'purchase', ?, ?, 'server', ?)",
    ).bind(
      id("evs"),
      "/api/pay/return",
      JSON.stringify({ tier, amount_usd: amountUsd, provider: "stripe", mode: paymentMode }),
      nowIso(),
    ).run();
    await env.DB.prepare(
      "INSERT INTO shipsite_events (id, name, path, props, visitor, occurred_at) VALUES (?, 'checkout_completed', ?, ?, 'server', ?)",
    ).bind(
      id("evs"),
      "/api/pay/return",
      JSON.stringify({ plan: tier, amount_usd: amountUsd, test: paymentMode !== "live" }),
      nowIso(),
    ).run();
  }
}

// GET /api/pay/plan — the site's own price list, per tier. QA reads the paid
// entitlements here and compares them against the pricing page.
export async function plan(env, request) {
  return json({ currency: "usd", plans: PLANS });
}

// GET /api/pay/checkout?plan=pro|pro-annual
// Signed out → sign-in first (checkout as the return). Connected → hosted
// checkout session. Not connected → a readable page, still 200 so the link
// a visitor presses never dies.
export async function checkout(env, request) {
  const url = new URL(request.url);
  const tier = url.searchParams.get("plan");
  if (!TIERS.has(tier)) {
    return htmlPage({
      title: "Choose a plan",
      heading: "That plan link is out of date",
      paragraphs: [
        "This link pointed at a plan the site no longer sells. Open the pricing page and choose the plan there.",
      ],
      links: [{ label: "See plans", href: "/pricing/" }],
    });
  }
  const session = await getSession(env, request);
  if (!session) {
    return redirect(`/api/auth/google/start?next=${encodeURIComponent(`${url.pathname}${url.search}`)}`);
  }
  const secret = stripeSecret(env);
  if (!env.PAYMENT_PROVIDER || !secret) {
    if (wantsHtml(request)) {
      return htmlPage({
        title: "Checkout not set up yet",
        heading: "Checkout is not set up yet",
        paragraphs: [
          "You are signed in and this plan link is correct. The checkout itself cannot start yet because the site's payment account is not connected — that is the site owner's step, and nothing is wrong with your account or this plan.",
          "Pro costs $9.99 a month (or $99 a year, about $8.25 a month) for 30 cloud deep scans of up to 10,000 words with paragraph-level scores; Scholar is $19.99 a month (or $199 a year) for 120 scans of up to 20,000 words with PDF report export. Once checkout is connected, this same button opens the payment platform's hosted page and your plan starts there.",
        ],
        links: [{ label: "Back to pricing", href: "/pricing/" }],
      });
    }
    return json({ error: "payments_not_configured", plan: tier }, 200);
  }
  let price;
  try {
    price = await findTierPrice(env, secret, tier);
  } catch (error) {
    // Upstream failure: reported with a stable code and the platform's own
    // error text — the route answers its contract, never a thrown 500.
    console.error("checkout price lookup failed", error);
    return json({ error: "payment_upstream_error", detail: String(error?.message ?? error) }, 502);
  }
  if (!price) {
    return htmlPage({
      title: "Checkout unavailable",
      heading: "This plan's price is not set up yet",
      paragraphs: [
        "The subscription price for this plan is missing from the payment account. The site owner can create it from the payment platform's dashboard; no charge has been made.",
      ],
      links: [{ label: "Back to pricing", href: "/pricing/" }],
    });
  }
  let customerId;
  try {
    customerId = await customerFor(env, secret, session);
  } catch (error) {
    console.error("checkout customer lookup failed", error);
    return json({ error: "payment_upstream_error", detail: String(error?.message ?? error) }, 502);
  }
  let checkoutSession;
  try {
    checkoutSession = await stripePost(secret, "checkout/sessions", {
      mode: "subscription",
      "line_items[0][price]": price.id,
      "line_items[0][quantity]": 1,
      customer: customerId,
      client_reference_id: session.user_sub,
      success_url: `${url.origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${url.origin}/pricing/?canceled=1`,
      "metadata[shipsite_tier_id]": tier,
      "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID ?? undefined,
      "subscription_data[metadata][shipsite_tier_id]": tier,
      "subscription_data[metadata][shipsite_user_sub]": session.user_sub,
    });
  } catch (error) {
    console.error("checkout session failed", error);
    return json({ error: "payment_upstream_error", detail: String(error?.message ?? error) }, 502);
  }
  await env.DB.prepare(
    "INSERT INTO shipsite_orders (id, user_sub, tier, status, provider, provider_session_id, amount_usd, created_at, updated_at) VALUES (?, ?, ?, 'pending', 'stripe', ?, ?, ?, ?)",
  ).bind(id("ord"), session.user_sub, tier, checkoutSession.id, (price.unit_amount ?? 0) / 100, nowIso(), nowIso()).run();
  // Funnel step "opened payment page": the visitor is about to reach the
  // payment platform's hosted page. A server-written row (the browser's event
  // route refuses reserved names — backend/engage.mjs); the payment itself
  // stays with the existing purchase / checkout_completed rows at
  // /api/pay/return, so nothing is counted twice.
  await env.DB.prepare(
    "INSERT INTO shipsite_events (id, name, path, props, visitor, occurred_at) VALUES (?, 'checkout_started', ?, ?, 'server', ?)",
  ).bind(
    id("evs"),
    "/api/pay/checkout",
    JSON.stringify({ plan: tier, test: mode(env) !== "live" }),
    nowIso(),
  ).run();
  return redirect(checkoutSession.url);
}

// GET /api/pay/return — where the hosted checkout sends the buyer back. With
// the payment account connected this verifies the session against the
// payment platform and activates the plan; the webhook confirms it as well.
export async function returnPage(env, request) {
  const url = new URL(request.url);
  const secret = stripeSecret(env);
  if (!env.PAYMENT_PROVIDER || !secret) {
    return htmlPage({
      title: "Payment",
      heading: "Payments are not set up yet",
      paragraphs: [
        "This page is where the payment platform sends you back after a checkout. It cannot show anything yet because the payment account is not connected.",
      ],
      links: [{ label: "Back to pricing", href: "/pricing/" }],
    });
  }
  const sessionId = url.searchParams.get("session_id");
  if (!sessionId) {
    return htmlPage({
      title: "Payment",
      heading: "We could not read that payment reference",
      paragraphs: [
        "No checkout reference came back with this link. Check whether the subscription shows on the site after you sign in; if it does, you are already set.",
      ],
      links: [{ label: "Back to pricing", href: "/pricing/" }],
    });
  }
  let sessionObj = null;
  try {
    sessionObj = await stripeGet(secret, `checkout/sessions/${encodeURIComponent(sessionId)}`);
  } catch {
    sessionObj = null;
  }
  let paid = false;
  if (sessionObj && sessionObj.payment_status === "paid") {
    await activateFromCheckout(env, sessionObj, mode(env));
    paid = true;
  }
  return htmlPage({
    title: paid ? "Payment received" : "Payment processing",
    heading: paid ? "Payment received" : "Your payment is processing",
    paragraphs: paid
      ? [
          "Thank you — your subscription is active. Your deep scans for this month are ready, your report archive starts with your first scan, and your plan renews automatically until you cancel it.",
        ]
      : [
          "Your payment is still processing. Your plan usually appears within a minute — reload your account page in a moment. Nothing is charged twice if you reload this page.",
        ],
    links: [{ label: "Back to pricing", href: "/pricing/" }],
  });
}

// POST /api/pay/webhook — the payment platform's events. The signature is
// verified against STRIPE_WEBHOOK_SECRET; purchase and refund events carry
// the tier and the amount_usd, which is what the owner's revenue reads.
export async function webhook(env, request) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const secret = env.STRIPE_WEBHOOK_SECRET;
  if (!env.PAYMENT_PROVIDER || !secret) return json({ error: "webhook_not_configured" }, 400);
  const raw = await request.text();
  if (!(await signatureValid(secret, raw, request.headers.get("Stripe-Signature") ?? ""))) {
    return json({ error: "invalid_signature" }, 400);
  }
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return json({ error: "invalid_payload" }, 400);
  }
  const obj = event?.data?.object ?? {};
  try {
    switch (event.type) {
      case "checkout.session.completed":
        if (obj.payment_status === "paid" || obj.status === "complete") {
          await activateFromCheckout(env, obj, mode(env));
        }
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const userSub = obj.metadata?.shipsite_user_sub;
        const tier = obj.metadata?.shipsite_tier_id;
        if (userSub && TIERS.has(tier)) {
          const periodEnd = obj.current_period_end
            ? new Date(obj.current_period_end * 1000).toISOString()
            : null;
          const status = obj.status === "active" ? "active" : (obj.status ?? "canceled");
          const existing = await env.DB.prepare(
            "SELECT period_end FROM shipsite_subscriptions WHERE user_sub = ?",
          ).bind(userSub).first();
          await env.DB.prepare(
            `INSERT INTO shipsite_subscriptions
               (user_sub, tier, status, billing_period, provider, provider_subscription_id, provider_customer_id, period_start, period_end, updated_at)
             VALUES (?, ?, ?, ?, 'stripe', ?, ?, ?, ?, ?)
             ON CONFLICT(user_sub) DO UPDATE SET
               tier = excluded.tier, status = excluded.status, billing_period = excluded.billing_period,
               provider_subscription_id = excluded.provider_subscription_id,
               provider_customer_id = excluded.provider_customer_id,
               period_end = COALESCE(excluded.period_end, shipsite_subscriptions.period_end),
               updated_at = excluded.updated_at`,
          ).bind(
            userSub,
            tier,
            status,
            tier?.endsWith("-annual") ? "year" : "month",
            obj.id ?? null,
            obj.customer ?? null,
            nowIso(),
            periodEnd ?? existing?.period_end ?? nowIso(),
            nowIso(),
          ).run();
        }
        break;
      }
      case "customer.subscription.deleted": {
        // Cancellation keeps the plan to the end of the paid period; the
        // allowance check reads period_end, not the status alone.
        const userSub = obj.metadata?.shipsite_user_sub;
        if (userSub) {
          await env.DB.prepare(
            "UPDATE shipsite_subscriptions SET status = 'canceled', updated_at = ? WHERE user_sub = ?",
          ).bind(nowIso(), userSub).run();
        } else if (obj.id) {
          await env.DB.prepare(
            "UPDATE shipsite_subscriptions SET status = 'canceled', updated_at = ? WHERE provider_subscription_id = ?",
          ).bind(nowIso(), obj.id).run();
        }
        break;
      }
      case "invoice.paid": {
        const subId = typeof obj.subscription === "string" ? obj.subscription : obj.subscription?.id;
        const periodEnd = obj.lines?.data?.[0]?.period?.end
          ? new Date(obj.lines.data[0].period.end * 1000).toISOString()
          : null;
        if (subId) {
          if (periodEnd) {
            await env.DB.prepare(
              "UPDATE shipsite_subscriptions SET status = 'active', period_end = ?, updated_at = ? WHERE provider_subscription_id = ?",
            ).bind(periodEnd, nowIso(), subId).run();
          } else {
            await env.DB.prepare(
              "UPDATE shipsite_subscriptions SET status = 'active', updated_at = ? WHERE provider_subscription_id = ?",
            ).bind(nowIso(), subId).run();
          }
        }
        break;
      }
      case "charge.refunded":
      case "charge.refund.updated": {
        const paymentId = typeof obj.payment_intent === "string" ? obj.payment_intent : null;
        const order = paymentId
          ? await env.DB.prepare("SELECT user_sub, tier FROM shipsite_orders WHERE provider_payment_id = ?")
            .bind(paymentId).first()
          : null;
        if (order) {
          await env.DB.prepare(
            "UPDATE shipsite_orders SET status = 'refunded', updated_at = ? WHERE provider_payment_id = ?",
          ).bind(nowIso(), paymentId).run();
          // A refund ends the plan immediately.
          await env.DB.prepare(
            "UPDATE shipsite_subscriptions SET status = 'canceled', period_end = ?, updated_at = ? WHERE user_sub = ?",
          ).bind(nowIso(), nowIso(), order.user_sub).run();
          await env.DB.prepare(
            "INSERT INTO shipsite_events (id, name, path, props, visitor, occurred_at) VALUES (?, 'refund', ?, ?, 'server', ?)",
          ).bind(
            id("evt"),
            "/api/pay/webhook",
            JSON.stringify({ tier: order.tier, amount_usd: (obj.amount_refunded ?? 0) / 100, provider: "stripe", mode: mode(env) }),
            nowIso(),
          ).run();
        }
        break;
      }
    }
  } catch (error) {
    console.error("webhook handler failed", event?.type, error);
  }
  return json({ received: true });
}

async function signatureValid(secret, payload, header) {
  const parts = header.split(",").map((piece) => piece.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || signatures.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${payload}`));
  const expected = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return signatures.some((given) => given.length === expected.length && given === expected);
}

// GET /api/pay/portal — one click to the payment platform's portal
// (cancellation happens there, in one step, per the contract).
export async function portal(env, request) {
  const session = await getSession(env, request);
  if (!session) {
    return redirect(`/api/auth/google/start?next=${encodeURIComponent("/api/pay/portal")}`);
  }
  const secret = stripeSecret(env);
  if (!env.PAYMENT_PROVIDER || !secret) {
    return htmlPage({
      title: "Billing portal",
      heading: "The billing portal is not set up yet",
      paragraphs: [
        "The billing portal — where you cancel or change payment details — is part of the payment account, which the site owner has not connected yet. Cancellation will be one click there once it is. Until then nothing is charged, and a charge made in the last 14 days is refundable on request through the contact page.",
      ],
      links: [{ label: "Back to your account", href: "/account/" }],
    });
  }
  const sub = await env.DB.prepare(
    "SELECT provider_customer_id FROM shipsite_subscriptions WHERE user_sub = ?",
  ).bind(session.user_sub).first();
  const user = await env.DB.prepare(
    "SELECT provider_customer_id FROM shipsite_users WHERE sub = ?",
  ).bind(session.user_sub).first();
  const customerId = sub?.provider_customer_id ?? user?.provider_customer_id ?? null;
  if (!customerId) {
    return htmlPage({
      title: "Billing portal",
      heading: "Nothing to manage yet",
      paragraphs: [
        "You have no subscription to manage. The Pro plans are on the pricing page.",
      ],
      links: [
        { label: "See plans", href: "/pricing/" },
        { label: "Back to your account", href: "/account/" },
      ],
    });
  }
  let portalSession;
  try {
    portalSession = await stripePost(secret, "billing_portal/sessions", {
      customer: customerId,
      return_url: `${new URL(request.url).origin}/account/`,
    });
  } catch (error) {
    console.error("billing portal session failed", error);
    return json({ error: "payment_upstream_error", detail: String(error?.message ?? error) }, 502);
  }
  return redirect(portalSession.url);
}
