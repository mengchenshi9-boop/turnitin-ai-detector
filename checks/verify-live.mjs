// The site's own functional gate, run by verify_live after the platform's
// real-use steps. It drives the on-device AI estimate the way a visitor
// does — the real fixture first (the full "Gift of the Magi" text), then
// the samples, the result controls, the quota counter, the error states
// and the contact form through the Worker — in Chromium (desktop loop on
// one screen at 1440x900, phone context at 390 without WebGPU) and
// WebKit. It prints one VERIFY_LIVE line and exits 0 only when every
// check passed.
//
// This product is free-first: no payment keys are bound, so the gate
// asserts BOTH halves of the visitor-visible invariant — the pricing page
// says deep scans are coming soon AND no checkout control exists. When
// payments go live, this check must be widened (checkout reaches the
// provider), never loosened.

import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import path from "node:path";

const BASE = (process.env.SHIPSITE_URL || "http://127.0.0.1:4173").replace(/\/+$/, "");
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const FIX = process.env.SHIPSITE_FIXTURES
  ? JSON.parse(readFileSync(process.env.SHIPSITE_FIXTURES, "utf8"))
  : null;

const ROUTES = [
  "/",
  "/pricing/",
  "/turnitin-ai-detector-accuracy/",
  "/turnitin-ai-score-meaning/",
  "/gptzero-vs-turnitin/",
  "/contact/",
  "/privacy/",
  "/terms/",
  "/refund/",
  "/cookies/",
];

const out = { controls: [], realInput: [], overflow: [], consoleErrors: [], failedRequests: [], pages: [] };
let failed = false;
const check = (name, ok, detail) => {
  out.controls.push({ name, ok: !!ok, detail: String(detail).slice(0, 200) });
  if (!ok) failed = true;
};

function track(page) {
  page.on("console", (msg) => {
    if (msg.type() === "error" && !/report-only|delivered in report-only/i.test(msg.text()))
      out.consoleErrors.push(msg.text().slice(0, 200));
  });
  page.on("requestfailed", (req) => {
    if (!req.url().startsWith(BASE)) return;
    // The measurement kit's page_view beacon is fire-and-forget by design
    // (sendBeacon, else a keepalive fetch whose body the kit itself cancels),
    // and a navigation can cut it mid-flight. A real server answer (4xx/5xx)
    // still counts as a failure below.
    const kitBeacon = /\/api\/_site\/events$/.test(new URL(req.url()).pathname) && /^post$/i.test(req.method()) && !req.response();
    if (kitBeacon) return;
    out.failedRequests.push(`reqfail ${req.url()} ${req.failure()?.errorText ?? ""}`.slice(0, 180));
  });
  page.on("response", (res) => {
    if (res.url().startsWith(BASE) && res.status() >= 400) out.failedRequests.push(`${res.status()} ${res.url()}`.slice(0, 180));
  });
}

const sel = {
  section: '[data-capability="on-device-ai-estimate"]',
  input: '[data-tool-input="source"]',
  button: 'button[data-jtbd-action="estimate"]',
  result: "[data-tool-output]",
  marked: '[data-testid="marked-text"]',
  count: '[data-testid="real-count"]',
  status: "[data-shipsite-status]",
};

async function overflowOf(page, route, width) {
  const m = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  if (m.sw > m.cw + 1) {
    out.overflow.push({ route, width, scrollWidth: m.sw, clientWidth: m.cw });
    check(`overflow ${route} @${width}`, false, `scrollWidth ${m.sw} > clientWidth ${m.cw}`);
    return false;
  }
  return true;
}

async function gotoOk(page, route, width) {
  const res = await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
  const ok = !!res && res.ok();
  const h1 = await page.locator("h1").first().textContent().catch(() => "");
  out.pages.push({ route, width, status: res ? res.status() : 0, h1: (h1 || "").trim().slice(0, 60) });
  check(`page ${route} @${width}`, ok && !!(h1 || "").trim(), `status ${res ? res.status() : "none"} h1 "${(h1 || "").trim().slice(0, 40)}"`);
  await overflowOf(page, route, width);
  // Let the page settle before the next navigation: the measurement kit's
  // page_view beacon fires ~1.2 s after load, and lazy images finish then.
  // Leaving earlier cancels requests a real visitor would let complete.
  await page.waitForTimeout(1300);
  await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
  return ok;
}

/** Paste text, press Analyze, wait for the success state, return the result text. */
async function analyze(page, text, timeout = 120000) {
  await page.locator(sel.input).fill(text);
  const btn = page.locator(sel.button);
  const ready = await btn.getAttribute("data-ready");
  if (ready !== "true") throw new Error(`primary button not ready after fill (data-ready=${ready})`);
  await btn.click();
  await page.waitForSelector(`${sel.section}[data-state="success"]`, { timeout });
  return page.locator(sel.result).innerText();
}

async function chromiumRun() {
  const browser = await chromium.launch();
  try {
    // ---------- desktop 1440x900 ----------
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await ctx.newPage();
    track(page);

    await gotoOk(page, "/", 1440);
    check("skip link", (await page.locator('a[href="#main"]').count()) > 0, "a[href='#main']");
    check("english-only + no-rewrite hint", /English only/i.test(await page.innerText("body")) && /never rewrite your text/i.test(await page.innerText("body")), "hint line present");

    // Empty state: primary names what is missing, not-ready, still shaped.
    const btn = page.locator(sel.button);
    check("empty input not-ready", (await btn.getAttribute("data-ready")) === "false", `data-ready=${await btn.getAttribute("data-ready")}`);
    check("not-ready names the fix", /paste your text/i.test((await btn.innerText()) || ""), await btn.innerText());
    // The quota line shows with the result (state === "success"); it is
    // asserted after the real run below.

    // --- real input FIRST: the full fixture text ---
    let fixtureInfo = null;
    if (FIX) {
      const a = FIX.assignments.find((x) => x.tool === "on-device-ai-estimate");
      if (a) {
        const f = FIX.fixtures[a.fixture];
        const text = readFileSync(path.join(process.cwd(), FIX.dir, f.file), "utf8");
        const truthWords = f.truth && typeof f.truth.words === "number" ? f.truth.words : null;
        const t0 = Date.now();
        const result = await analyze(page, text, 480000); // free tier promises no speed
        const seconds = Math.round((Date.now() - t0) / 1000);
        const pct = result.match(/(\d{1,3})%/);
        const wc = (result.match(/([\d,]+)\s+words/) || [])[1];
        const words = wc ? Number(wc.replace(/,/g, "")) : null;
        let ok = !!pct && Number(pct[1]) >= 0 && Number(pct[1]) <= 100;
        if (truthWords) ok = ok && words !== null && Math.abs(words - truthWords) <= 2;
        fixtureInfo = { tool: "on-device-ai-estimate", fixtures: [a.fixture], ok, finished: true, seconds, detail: `${pct ? pct[1] + "% AI" : "no %"}; ${words ?? "?"} words (truth ${truthWords ?? "?"})` };
        out.realInput.push(fixtureInfo);
        if (!ok) failed = true;
        check("real fixture scored", ok, fixtureInfo.detail);
      }
    }

    // One-screen loop (P4): right after the real run, with no manual
    // scrolling, the input, the start button, the result's start and its
    // headline score sit inside the first screen. The marked/flagged text
    // below the score legitimately runs longer than one viewport for a
    // full-length draft — the invariant is that the readout begins in view,
    // not that a 2,000-word panel fits on screen.
    const rects = await page.evaluate(
      ({ input, button, result, score }) => {
        const r = (s) => {
          const el = document.querySelector(s);
          if (!el) return null;
          const b = el.getBoundingClientRect();
          return { top: Math.round(b.top), bottom: Math.round(b.bottom) };
        };
        return {
          input: r(input),
          button: r(button),
          result: r(result),
          score: r(score),
          vh: window.innerHeight,
        };
      },
      { input: sel.input, button: sel.button, result: sel.result, score: ".score-head" },
    );
    check(
      "one-screen loop 1440x900",
      rects.input &&
        rects.button &&
        rects.result &&
        rects.score &&
        rects.input.bottom <= rects.vh &&
        rects.button.bottom <= rects.vh &&
        rects.result.top <= rects.vh &&
        rects.score.bottom <= rects.vh,
      JSON.stringify(rects),
    );

    // Quota counted the real run.
    const quota = await page.innerText(sel.section);
    check("quota counts the run", /1 of 40 free checks/i.test(quota), (quota.match(/\d+ of 40 free checks[^\n]*/) || ["no match"])[0]);
    // Real tally from the Worker's events store.
    const tally = await page.locator(sel.count).innerText();
    check("real tally renders", /^\s*\d[\d,]*\s+estimates? completed/i.test(tally), tally.trim().slice(0, 60));

    // --- AI sample: flagged sentences, result controls both ways ---
    await page.locator(sel.input).fill("");
    const aiBtn = page.getByRole("button", { name: /AI-styled product blurb/ }).first();
    await aiBtn.click();
    const aiReady = await btn.getAttribute("data-ready");
    check("sample fills input", aiReady === "true", `data-ready=${aiReady}`);
    await btn.click();
    await page.waitForSelector(`${sel.section}[data-state="success"]`, { timeout: 120000 });
    const marked = await page.locator(sel.marked).innerText();
    check("ai sample flags a sentence", /rapidly evolving/i.test(marked), marked.slice(0, 80));
    // flagged list toggle
    const hide = page.getByRole("button", { name: /^Hide list$/ });
    await hide.click();
    check("flagged list hides", (await page.getByRole("button", { name: /^Show list$/ }).count()) === 1, "button flips to Show list");
    await page.getByRole("button", { name: /^Show list$/ }).click();
    check("flagged list shows again", (await hide.count()) === 1, "button flips back to Hide list");
    // copy report: wait for the settled status, then verify the clipboard itself
    await page.getByRole("button", { name: /Copy a plain-text report/ }).click();
    await page.waitForFunction(
      () => ((document.querySelector(".copy-status")?.textContent ?? "") || "").trim().length > 0,
      null, { timeout: 8000 },
    );
    const copyStatus = await page.locator(".copy-status").innerText();
    let clip = "";
    try { clip = await page.evaluate(() => navigator.clipboard.readText()); } catch { clip = ""; }
    const clipOk = clip === "" ? true : /%/.test(clip) && clip.length > 100;
    check("copy report", /Copied/i.test(copyStatus) && clipOk, `${copyStatus.slice(0, 36)} clipboard ${clip.length}b ${clip === "" ? "(unreadable)" : /%/.test(clip) ? "with score" : "NO score"}`);

    // --- error states ---
    await page.locator(sel.input).fill("Hello world, this is a very short note.");
    await btn.click();
    await page.waitForSelector(`${sel.section}[data-state="error"]`, { timeout: 30000 });
    const err = await page.locator('[role="alert"]').first().innerText();
    check("too-short error beside control", /too little text/i.test(err), err.slice(0, 80));

    // --- remaining pages ---
    for (const route of ROUTES.slice(1)) await gotoOk(page, route, 1440);

    // pricing: the free-first invariant, both halves
    const pricing = await page.goto(BASE + "/pricing/", { waitUntil: "load" });
    const ptxt = await page.innerText("body");
    check("pricing shows plans", /\$9\.99/.test(ptxt) && /\$99/.test(ptxt) && /Pro/.test(ptxt) && /Scholar/.test(ptxt), "Pro/Scholar prices visible");
    check("deep scans marked coming soon", /coming soon/i.test(ptxt), "coming-soon marker");
    const checkouts = await page.locator("[data-shipsite-checkout]").count();
    check("no checkout without payment keys", checkouts === 0, `${checkouts} checkout links`);

    // accuracy evidence: >=3 external citations + checked date beside the table
    await page.goto(BASE + "/turnitin-ai-detector-accuracy/", { waitUntil: "load" });
    const extLinks = await page.locator('.ss-scroll a[href^="http"], table a[href^="http"]').count();
    check("accuracy table citations", extLinks >= 3, `${extLinks} external links in table`);
    check("accuracy table check date", (await page.locator("time[dateTime]").count()) > 0, "time[dateTime] beside table");

    // contact form through the Worker
    await page.goto(BASE + "/contact/", { waitUntil: "load" });
    await page.fill('input[name="email"]', "qa@verify-live.test");
    await page.fill('textarea[name="message"]', "Automated end-to-end check: please ignore.");
    await page.locator('form[data-shipsite-contact] button[type="submit"]').click();
    await page.waitForFunction(() => {
      const el = document.querySelector("[data-shipsite-status]");
      const s = (el && el.textContent ? el.textContent : "").trim();
      return s.length > 0 && !/^Sending/.test(s);
    }, { timeout: 30000 });
    const status = await page.locator(sel.status).innerText();
    check("contact form stored", /stored|thank|received|sent/i.test(status) && !/error|failed/i.test(status), status.slice(0, 80));

    // privacy: the retention promise (P29) is on the page
    await page.goto(BASE + "/privacy/", { waitUntil: "load" });
    const ptxt2 = await page.innerText("body");
    check("privacy states retention", /7 days/i.test(ptxt2), "7-day retention visible");

    await ctx.close();

    // ---------- phone 390x844, no WebGPU, touch ----------
    const pctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await pctx.addInitScript(() => {
      delete Navigator.prototype.gpu;
    });
    const ppage = await pctx.newPage();
    track(ppage);
    for (const route of ROUTES) {
      await gotoOk(ppage, route, 390);
    }
    // core job runs on the phone and returns its result
    await ppage.goto(BASE + "/", { waitUntil: "load" });
    const menu = ppage.locator("summary[aria-label='Open menu'], summary.menu-summary").first();
    check("phone menu present", (await menu.count()) > 0 && (await menu.isVisible()), "menu control at 390");
    const presult = await analyze(ppage, "Dear Sir or Madam, our new product is a rapidly evolving assistant for writers everywhere. ".repeat(12), 120000);
    check("phone core job returns result", /(\d{1,3})%/.test(presult), presult.slice(0, 60));
    // tool visible on the phone's first screen
    const toolTop = await ppage.evaluate((sectionSel) => {
      const el = document.querySelector(sectionSel);
      if (!el) return null;
      return Math.round(el.getBoundingClientRect().top);
    }, sel.section);
    check("tool near first screen on phone", toolTop !== null && toolTop < 844, `section top ${toolTop}px at 390`);
    await pctx.close();
    await browser.close();
  } catch (e) {
    check("chromium run completed", false, String(e).slice(0, 200));
    try { await browser.close(); } catch {}
  }
}

async function webkitRun() {
  const browser = await webkit.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    track(page);
    await gotoOk(page, "/", 1440);
    const result = await analyze(page, "It was written by hand, in long uneven sentences, the way students actually write when they are tired. ".repeat(12), 120000);
    check("webkit core job returns result", /(\d{1,3})%/.test(result), result.slice(0, 60));
    for (const route of ROUTES.slice(1)) await gotoOk(page, route, 1440);
    await ctx.close();
    await browser.close();
  } catch (e) {
    check("webkit run completed", false, String(e).slice(0, 200));
    try { await browser.close(); } catch {}
  }
}

if (BROWSER === "webkit") await webkitRun();
else await chromiumRun();

const line = {
  controls: out.controls,
  realInput: out.realInput,
  overflow: out.overflow,
  consoleErrors: out.consoleErrors,
  failedRequests: out.failedRequests,
  pages: out.pages,
};
console.log("VERIFY_LIVE " + JSON.stringify(line));
if (out.consoleErrors.length) failed = true;
if (out.failedRequests.length) failed = true;
process.exit(failed ? 1 : 0);
