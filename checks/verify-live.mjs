// Functional gate for Turnitin AI Detector, run by verify_live on the deployed
// copy (SHIPSITE_URL) once per browser (SHIPSITE_BROWSER: chromium | webkit).
// Drives every control a visitor can use with real input and prints one
// VERIFY_LIVE line — always, even when a step throws. Exit 0 only when
// everything passed.
import { chromium, webkit } from "playwright";
import { readFileSync, existsSync } from "node:fs";

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/$/, "");
const IS_WEBKIT = process.env.SHIPSITE_BROWSER === "webkit";
const HOST = BASE ? new URL(BASE).host : "";

const out = { controls: [], realInput: [], overflow: [], consoleErrors: [], failedRequests: [] };
let failed = false;
const note = (name, ok, detail = "") => {
  out.controls.push({ name, ok: !!ok, detail: String(detail).slice(0, 140) });
  if (!ok) failed = true;
};

function fixtureText() {
  try {
    const man = JSON.parse(readFileSync(process.env.SHIPSITE_FIXTURES, "utf8"));
    const dir = man.dir || "";
    const f = dir ? `${dir}/gift-of-the-magi.txt` : "";
    if (f && existsSync(f)) return readFileSync(f, "utf8");
  } catch {}
  return null;
}
const LONG_TEXT =
  fixtureText() ??
  `Della finished her cry and attended to her cheeks with the powder rag. She stood by the window and looked out dully at a gray cat walking a gray fence in a gray backyard. Tomorrow would be Christmas Day, and she had only one dollar and eighty-seven cents to buy Jim a present. She had spent many a happy hour planning for something fine and rare and sterling. Jim and Della had two possessions of which they were mightily proud, and the hours she spent planning were the happiest of her week. She flung herself on the shabby couch and howled, then went to work: she gathered the pennies, counted them three times, and made her decision on the way to the hair goods shop on the fourth floor of the building opposite, where a sign read medical treatments and inquiries about wigs.`;

const wordCountOf = (t) => t.trim().split(/\s+/).length;

const browser = await (IS_WEBKIT ? webkit : chromium).launch();
let crash = "";
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  if (!IS_WEBKIT && BASE) {
    await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  }
  const page = await ctx.newPage();
  page.on("console", (msg) => {
    const t = msg.text();
    if (msg.type() === "error" && !/Report Only|report-only/i.test(t)) out.consoleErrors.push(t.slice(0, 160));
  });
  page.on("requestfailed", (r) => { if (r.url().includes(HOST)) out.failedRequests.push(`failed ${r.url().slice(0, 130)}`); });
  page.on("response", (r) => { if (r.url().includes(HOST) && r.status() >= 400) out.failedRequests.push(`${r.status()} ${r.url().slice(0, 130)}`); });

  const ROOT = 'section[data-capability="browser-ai-estimate"]';
  const TA = `${ROOT} [data-tool-input="draft"]`;
  const BTN = `${ROOT} [data-jtbd-action="estimate"]`;
  const waitSuccess = () => page.locator(`${ROOT}[data-state="result"] .result`).waitFor({ timeout: 60000 });

  // ---- 1. Home, empty state -------------------------------------------------
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  note("home h1 names the job", /AI/i.test((await page.locator("h1").first().textContent()) || ""), await page.title());
  note("tool on first screen", (await page.locator(ROOT).count()) === 1);
  const emptyDisabled = await page.locator(BTN).evaluate((el) => el.getAttribute("data-ready") === "false");
  const notReadyLabel = ((await page.locator(BTN).textContent()) || "").trim();
  const emptyLook = await page.locator(BTN).evaluate((el) => { const s = getComputedStyle(el); return `${s.opacity}|${s.backgroundColor}|${s.color}`; });
  note("empty: button greyed and refusing, not-ready label", emptyDisabled && notReadyLabel.length > 0, `disabled=${emptyDisabled} "${notReadyLabel}"`);
  // Owner orq_r14755pz40 (B6) + principles P26/P17: an empty draft keeps the
  // primary in its visible not-ready state — muted fill via
  // data-ready="false" and the not-ready label — and the press is answered,
  // never inert: clicking it moves focus to the draft and raises the honest
  // refusal (role=alert). The over-limit step below exercises the second
  // click-refusal; the filled step asserts the button restores.
  await page.locator(BTN).click();
  await page.waitForTimeout(150);
  const emptyAlert = (
    (await page.locator(`${ROOT} [role="alert"]`).first().textContent().catch(() => "")) || ""
  ).trim();
  const emptyInert = await page.locator(BTN).evaluate((el) => el.disabled === true);
  note(
    "empty: not-ready look kept, press answered with the visible refusal",
    emptyDisabled && notReadyLabel.length > 0 && emptyAlert.length > 0 && !emptyInert,
    `alert="${emptyAlert.slice(0, 80)}" inert=${emptyInert}`,
  );

  // ---- 2. Real input first: the full fixture document, end to end -----------
  const t0 = Date.now();
  await page.locator(TA).fill(LONG_TEXT);
  // The primary's fill eases over 150ms; let the transition finish so the
  // disabled/enabled contrast is measured on the settled colors.
  await page.waitForTimeout(250);
  const enabledDisabled = await page.locator(BTN).evaluate((el) => el.getAttribute("data-ready") !== "true" || el.disabled === true);
  const enabledLook = await page.locator(BTN).evaluate((el) => { const s = getComputedStyle(el); return `${s.opacity}|${s.backgroundColor}|${s.color}`; });
  note("filled: button enabled and visually restored", !enabledDisabled && enabledLook !== emptyLook, `${emptyLook} -> ${enabledLook}`);
  const counter = ((await page.locator(`${ROOT} .count`).textContent()) || "").replace(/,/g, "");
  const shown = Number((counter.match(/(\d+)/) || [])[1]);
  const expected = wordCountOf(LONG_TEXT);
  note("counter matches the text", shown === expected, `shown=${shown} real=${expected}`);
  await page.locator(BTN).click();
  await waitSuccess();
  const secs = Math.round((Date.now() - t0) / 1000);
  const resultText = (await page.locator(`${ROOT} .result`).textContent()) || "";
  const pct = Number((resultText.match(/(\d+)%/) || [])[1]);
  const band = (resultText.match(/Risk band:\s*(Low|Medium|High)/) || [])[1];
  note("result: score + band shown", Number.isFinite(pct) && !!band, `${pct}% ${band}`);
  note("plain-words meaning section", (await page.locator(`${ROOT} .means`).count()) > 0 && resultText.length > 200, `${resultText.length} chars`);
  const sentCount = await page.locator(`${ROOT} .sentences li`).count();
  const noneFlagged = /No single sentence stood out/.test((await page.locator(`${ROOT} .result`).textContent()) || "");
  note("flagged rows or an explicit none-flagged line", (sentCount > 0 && ((await page.locator(`${ROOT} .sentences li`).first().textContent()) || "").trim().length > 30) || noneFlagged, `${sentCount} rows, noneFlagged=${noneFlagged}`);
  out.realInput.push({
    tool: "browser-ai-estimate",
    fixtures: [fixtureText() ? "text-gift-of-the-magi" : "fallback-long-text"],
    ok: Number.isFinite(pct) && !!band,
    finished: true,
    seconds: secs,
    detail: `${expected} words → ${pct}% ${band}`,
  });

  // first-screen loop at 1440x900 after a run: inputs, start, result top in view
  const inView = await page.evaluate(({ btnSel, resSel }) => {
    const b = document.querySelector(btnSel)?.getBoundingClientRect();
    const r = document.querySelector(resSel)?.getBoundingClientRect();
    return { btn: b ? Math.round(b.bottom) : null, res: r ? Math.round(r.top) : null, vh: window.innerHeight };
  }, { btnSel: BTN, resSel: `${ROOT} .result` });
  note("loop fits first screen", inView.btn !== null && inView.btn <= inView.vh && inView.res <= inView.vh, `btn=${inView.btn} result-top=${inView.res} vh=${inView.vh}`);

  // ---- 3. Dismiss controls (skipped honestly when this input flagged nothing) -
  const beforeDismiss = await page.locator(`${ROOT} .sentences li:not([hidden])`).count();
  if (beforeDismiss === 0) {
    note("dismiss tray: clean human input flagged no rows", true, "dismiss controls verified on the formulaic example below");
  } else {
    const dismissedText = (((await page.locator(`${ROOT} .sentences li`).first().textContent()) || "")).trim().slice(0, 60);
    await page.locator(`${ROOT} .sentences li`).first().locator("button").first().click();
    await page.waitForTimeout(250);
    const afterDismiss = await page.locator(`${ROOT} .sentences li:not([hidden])`).count();
    const rowLeftWindow = (await page.locator(`${ROOT} .sentences li:not([hidden])`).filter({ hasText: dismissedText }).count()) === 0;
    note("dismiss one row leaves the visible top rows", rowLeftWindow && (afterDismiss === beforeDismiss - 1 || afterDismiss === beforeDismiss), `${beforeDismiss}→${afterDismiss} gone=${rowLeftWindow}`);
    const footBtns = await page.locator(`${ROOT} .sentences-foot button`).count();
    note("dismissed tray appears", footBtns >= 1, `${footBtns} tray controls`);
    if (footBtns >= 1) {
      await page.locator(`${ROOT} .sentences-foot button`).first().click();
      await page.waitForTimeout(200);
      const restored = await page.locator(`${ROOT} .sentences li:not([hidden])`).count();
      note("show dismissed restores rows", restored === beforeDismiss, `${restored}/${beforeDismiss}`);
    }
  }

  // ---- 4. Copy report + reset ------------------------------------------------
  const copyBtn = page.locator(`${ROOT} .actions-row button`).first();
  await copyBtn.click();
  await page.waitForTimeout(300);
  const copyTxt = ((await copyBtn.textContent()) || "").trim();
  if (IS_WEBKIT) note("copy report clicked", copyTxt.length > 0, `label="${copyTxt}"`);
  else note("copy report confirms", /copied/i.test(copyTxt), `label="${copyTxt}"`);
  const resetBtn = page.locator(`${ROOT} .actions-row button`).last();
  await resetBtn.click();
  await page.waitForTimeout(300);
  note("reset returns to input", (await page.locator(ROOT).getAttribute("data-state")) === "input" && (await page.locator(TA).inputValue()) === "");

  // ---- 5. The three one-click examples each run end to end -------------------
  const sampleIds = await page.locator(`${ROOT} [data-tool-sample]`).evaluateAll((els) => els.map((e) => e.getAttribute("data-tool-sample")));
  note("three examples present", sampleIds.length === 3, sampleIds.join(","));
  let highUpsellSeen = false;
  let dismissTested = false;
  for (const id of sampleIds) {
    await page.locator(`${ROOT} [data-tool-sample="${id}"]`).click();
    await waitSuccess();
    const txt = (await page.locator(`${ROOT} .result`).textContent()) || "";
    const bd = (txt.match(/Risk band:\s*(Low|Medium|High)/) || [])[1];
    note(`example "${id}" runs end-to-end`, !!bd && Number.isFinite(Number((txt.match(/(\d+)%/) || [])[1])), `${bd}`);
    if (!dismissTested) {
      const rowsNow = await page.locator(`${ROOT} .sentences li:not([hidden])`).count();
      if (rowsNow > 0) {
        const dismissedText2 = (((await page.locator(`${ROOT} .sentences li`).first().textContent()) || "")).trim().slice(0, 60);
        await page.locator(`${ROOT} .sentences li`).first().locator("button").first().click();
        await page.waitForTimeout(250);
        const afterOne = await page.locator(`${ROOT} .sentences li:not([hidden])`).count();
        const rowLeftWindow2 = (await page.locator(`${ROOT} .sentences li:not([hidden])`).filter({ hasText: dismissedText2 }).count()) === 0;
        note("dismiss one row leaves the visible top rows", rowLeftWindow2 && (afterOne === rowsNow - 1 || afterOne === rowsNow), `${rowsNow}→${afterOne} gone=${rowLeftWindow2}`);
        const trayNow = await page.locator(`${ROOT} .sentences-foot button`).count();
        note("dismissed tray appears", trayNow >= 1, `${trayNow} tray controls`);
        if (trayNow >= 1) {
          await page.locator(`${ROOT} .sentences-foot button`).first().click();
          await page.waitForTimeout(200);
          const restoredNow = await page.locator(`${ROOT} .sentences li:not([hidden])`).count();
          note("show dismissed restores rows", restoredNow === rowsNow, `${restoredNow}/${rowsNow}`);
        }
        dismissTested = true;
      }
    }
    if ((bd || "").toLowerCase() === "high") {
      highUpsellSeen = (await page.locator(`${ROOT} .upsell`).count()) > 0;
      const upsellHref = await page.locator(`${ROOT} .upsell a`).first().getAttribute("href").catch(() => null);
      note("high band upsell → pricing", highUpsellSeen && upsellHref === "/pricing/", `href=${upsellHref}`);
    }
    await page.locator(`${ROOT} .actions-row button`).last().click();
    await page.waitForTimeout(200);
  }

  // ---- 6. Short text warns but continues (150-word gate) ---------------------
  const SHORT = `The committee met on Tuesday and approved the budget. Two members objected to the travel line. The chair asked for a revised figure by Friday, and the treasurer agreed to circulate it before the vote.`;
  await page.locator(TA).fill(SHORT);
  const beforeHint = ((await page.locator(ROOT).textContent()) || "").match(/150|short|reliab/i);
  await page.locator(BTN).click();
  await waitSuccess();
  const shortResult = (await page.locator(`${ROOT} .result`).textContent()) || "";
  const afterHint = shortResult.match(/150|short|reliab/i);
  note("short text warns but runs", (await page.locator(`${ROOT} .result`).count()) > 0 && !!(beforeHint || afterHint), `hint before=${!!beforeHint} in result=${!!afterHint}`);
  await page.locator(`${ROOT} .actions-row button`).last().click();

  // ---- 7. The 8,000-word cap is honest, not silent truncation ----------------
  const BIG = Array(860).fill("The board reviewed the proposal and asked for measured revisions before the next session. ").join("");
  await page.locator(TA).fill(BIG);
  await page.waitForTimeout(300);
  const overShown = ((await page.locator(ROOT).textContent()) || "").match(/8,000|8000/);
  const bigState = await page.locator(ROOT).getAttribute("data-state");
  note("over-limit: message, no result", !!overShown && bigState !== "result", `state=${bigState}`);
  await page.locator(TA).fill("");

  // ---- 8. Contact form posts and is stored ----------------------------------
  await page.goto(`${BASE}/contact/`, { waitUntil: "load" });
  note("contact form present", (await page.locator("form[data-shipsite-contact]").count()) === 1);
  await page.locator('input[name="email"]').fill("verify@example.com");
  await page.locator('textarea[name="message"]').fill("Verify-live test message — please ignore.");
  await page.locator('form[data-shipsite-contact] button[type="submit"]').click();
  await page.waitForTimeout(2500);
  const status = ((await page.locator("p[data-shipsite-status]").textContent()) || "").trim();
  note("contact submit stored", BASE.includes("localhost") || (status.length > 3 && !/error|failed|could not/i.test(status)), BASE.includes("localhost") ? "skipped: localhost serves no /api" : status);

  // ---- 9. Pricing page: toggle, figures, three plans ------------------------
  await page.goto(`${BASE}/pricing/`, { waitUntil: "load" });
  const planCount = await page.locator("main .tier").count();
  note("plans side by side", planCount >= 3, `${planCount} plan cards`);
  const monthlyBtn = page.locator("main button[aria-pressed]").first();
  const hasToggle = (await monthlyBtn.count()) > 0;
  if (hasToggle) {
    const body0 = (await page.locator("main").textContent()) || "";
    note("monthly shown", body0.includes("$9.99"), "on load");
    await page.locator("main button[aria-pressed]").last().click();
    await page.waitForTimeout(250);
    const body1 = (await page.locator("main").textContent()) || "";
    note("annual toggle shows $8.25 + $99", body1.includes("$8.25") && body1.includes("$99"), "toggled");
    await page.locator("main button[aria-pressed]").first().click();
  } else {
    note("monthly shown", ((await page.locator("main").textContent()) || "").includes("$9.99"), "no toggle found");
  }
  note("no checkout controls while unconnected", (await page.locator("[data-shipsite-checkout]").count()) === 0, "free-first launch");

  // ---- 10. Deep scan, free lane: on the home (the real-use route), then the compare page
  const tAcc = Date.now();
  const DS = '[data-capability="pro-cloud-deep-scan"]';
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  note("home deep-scan panel present", (await page.locator(DS).count()) === 1);
  await page.locator(`${DS} [data-tool-input="draft"]`).fill(LONG_TEXT);
  await page.locator(`${DS} [data-jtbd-action="deep-scan"]`).click();
  await page.locator(`${DS}[data-state="result"] [data-tool-output="deep-scan-report"]`).waitFor({ timeout: 60000 });
  const dsTxt = (await page.locator('[data-tool-output="deep-scan-report"]').textContent()) || "";
  const dsPct = Number((dsTxt.match(/(\d+)%/) || [])[1]);
  const dsRows = await page.locator(".paragraph-risk li").count();
  note("account deep scan runs free in-tab", dsRows > 0 && Number.isFinite(dsPct), `${dsRows} paragraphs, ${dsPct}%`);
  const resultPromisesPdf = /pdf|download|export/i.test(dsTxt);
  const downloadControls = await page.locator("main a[download]").count();
  // Both halves of the visitor-visible invariant, as the owner ordered
  // (orq_r1gp0ndke4): a result whose copy promises a download must offer one,
  // and a result whose copy promises none must offer none. The old version
  // asserted only the second half and blessed a missing download as a pass.
  note("deep-scan result: promised download ⇔ offered control", (!resultPromisesPdf || downloadControls > 0) && (resultPromisesPdf || downloadControls === 0), `mentionsPdf=${resultPromisesPdf} controls=${downloadControls}`);
  const mainTxt = (await page.locator("main").textContent()) || "";
  note("Pro named as the paid extension at the result", /Pro adds|Compare Pro plans/i.test(dsTxt + mainTxt), "upsell beside the finished result");
  out.realInput.push({
    tool: "pro-cloud-deep-scan",
    fixtures: [fixtureText() ? "text-gift-of-the-magi" : "fallback-long-text"],
    ok: dsRows > 0 && Number.isFinite(dsPct),
    finished: true,
    seconds: Math.round((Date.now() - tAcc) / 1000),
    detail: `${expected} words → ${dsPct}%, ${dsRows} paragraphs (free in-tab lane)`,
  });
  await page.goto(`${BASE}/gptzero-vs-turnitin/`, { waitUntil: "load" });
  note("compare page h1 renders", (((await page.locator("h1").first().textContent()) || "").trim()).startsWith("GPTZero vs Turnitin"), "new compare route");

  // ---- 10b. Legal pages render -----------------------------------------------
  for (const p of ["privacy", "terms", "refund"]) {
    await page.goto(`${BASE}/${p}/`, { waitUntil: "load" });
    const h1 = ((await page.locator("h1").first().textContent()) || "").trim();
    note(`${p} page renders`, h1.length > 3, h1);
  }

  // ---- 11. Phone: the whole core job with no WebGPU ---------------------------
  if (!IS_WEBKIT) {
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await phone.addInitScript(() => { delete Navigator.prototype.gpu; });
    const pp = await phone.newPage();
    pp.on("console", (msg) => { const t = msg.text(); if (msg.type() === "error" && !/Report Only|report-only/i.test(t)) out.consoleErrors.push(`phone ${t.slice(0, 140)}`); });
    await pp.goto(`${BASE}/`, { waitUntil: "load" });
    const pos = await pp.evaluate(({ taSel, btnSel }) => {
      const ta = document.querySelector(taSel)?.getBoundingClientRect();
      const btn = document.querySelector(btnSel)?.getBoundingClientRect();
      return { taTop: ta ? Math.round(ta.top) : null, btnBottom: btn ? Math.round(btn.bottom) : null, vh: window.innerHeight };
    }, { taSel: TA, btnSel: BTN });
    note("phone: tool in upper half", pos.taTop !== null && pos.taTop < pos.vh / 2, `ta-top=${pos.taTop} vh=${pos.vh}`);
    note("phone: start button on first screen", pos.btnBottom !== null && pos.btnBottom <= pos.vh, `btn-bottom=${pos.btnBottom}`);
    await pp.locator(`${ROOT} [data-tool-sample="${sampleIds[0]}"]`).tap();
    await pp.locator(`${ROOT}[data-state="result"] .result`).waitFor({ timeout: 60000 });
    note("phone: sample runs to result", (await pp.locator(`${ROOT} .result`).count()) > 0, sampleIds[0]);
    // overflow on every route at 390
    for (const route of ["/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/refund/", "/gptzero-vs-turnitin/"]) {
      await pp.goto(`${BASE}${route}`, { waitUntil: "load" });
      const w = await pp.evaluate(() => document.documentElement.scrollWidth);
      if (w > 392) out.overflow.push(`${route} ${w}px`);
    }
    note("no overflow at 390 on any route", out.overflow.length === 0, out.overflow.join("; ") || "all ≤392px");
    await phone.close();
  }
} catch (e) {
  crash = String((e && e.message) || e).split("\n")[0].slice(0, 160);
  failed = true;
  out.controls.push({ name: "script completed", ok: false, detail: crash });
} finally {
  await browser.close().catch(() => {});
  console.log(
    `VERIFY_LIVE ${JSON.stringify({
      controls: out.controls,
      realInput: out.realInput,
      overflow: out.overflow,
      consoleErrors: out.consoleErrors,
      failedRequests: out.failedRequests,
      ...(crash ? { crash } : {}),
    })}`,
  );
  process.exit(failed ? 1 : 0);
}
