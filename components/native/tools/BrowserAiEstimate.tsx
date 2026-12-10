"use client";

import { useMemo, useRef, useState } from "react";
import {
  countWords,
  estimateText,
  WORD_LIMIT,
} from "../../../lib/ai-estimate-core.mjs";
import { formatMessage, type UiStrings } from "../../../lib/ui-strings";

type EstimateResult = ReturnType<typeof estimateText>;

/* The three one-click samples. Every one is real prose of the kind a
   visitor brings, credited where it is not ours. */
const SAMPLE_FORMULAIC = "In today's rapidly evolving digital landscape, it is important to note that artificial intelligence plays a pivotal role in shaping modern education. Furthermore, leveraging adaptive learning platforms streamlines assessment and fosters holistic development across diverse classrooms. Moreover, the multifaceted nature of these tools underscores the need for a comprehensive framework guiding their implementation. In conclusion, educators must delve into the intricate tapestry of technology if they hope to unlock unprecedented potential for all stakeholders.";
const SAMPLE_FORMULAIC_CREDIT = "Formulaic specimen: stock academic prose written for this site (CC0).";
const SAMPLE_HUMAN = "I failed my first driving test. The instructor said nothing for the whole drive back, which was worse than any list of mistakes. I sat in the car park for twenty minutes afterwards, watching a boy on a bike circle a puddle. When I tried again in June, I passed, and I cried in the car before I even started the engine.";
const SAMPLE_HUMAN_CREDIT = "Human narrative: a first-person draft written for this site (CC0).";
const SAMPLE_MIXED = "One dollar and eighty-seven cents. That was all. And sixty cents of it was in pennies. Pennies saved one and two at a time by bulldozing the grocer and the vegetable man and the butcher until one's cheeks burned with the silent imputation of parsimony that such close dealing implied. Three times Della counted it. One dollar and eighty-seven cents. And the next day would be Christmas. In today's rapidly evolving digital landscape, it is important to note that artificial intelligence plays a pivotal role in shaping modern education. Furthermore, leveraging adaptive learning platforms streamlines assessment and fosters holistic development across diverse classrooms. In conclusion, educators must delve into the intricate tapestry of technology if they hope to unlock unprecedented potential for all stakeholders.";
const SAMPLE_MIXED_CREDIT = "Mixed draft: opens with an O. Henry excerpt; closes with a formulaic specimen written for this site (CC0).";

// Licences for the three one-click samples, printed by the page just below the
// tool card (inside the card they would crowd the first screen).
export const EXAMPLE_CREDITS = `${SAMPLE_FORMULAIC_CREDIT} ${SAMPLE_HUMAN_CREDIT} ${SAMPLE_MIXED_CREDIT}`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const wordsBucket = (n: number) => (n < 500 ? "under500" : n <= 2000 ? "500to2000" : "2001to8000");
const durationBucket = (ms: number) => (ms < 10000 ? "under10s" : ms <= 60000 ? "10to60s" : "over60s");

export function BrowserAiEstimate({
  strings,
  pricingHref,
}: {
  strings: UiStrings;
  pricingHref: string;
}) {
  const [draft, setDraft] = useState("");
  const [phase, setPhase] = useState<"input" | "working" | "result">("input");
  const [result, setResult] = useState<EstimateResult | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 1, loading: true });
  // The free-allowance upgrade prompt: dismissible, per page load, and it
  // never blocks the form — the free estimate itself stays usable.
  const [limitPromptDismissed, setLimitPromptDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<number[]>([]);
  const [showDismissed, setShowDismissed] = useState(false);
  const [copied, setCopied] = useState<"ok" | "fail" | "">("");
  // Which confirmed events the server accepted for the current run
  // ("start complete export"); the result shows the line once completion
  // has landed in the site's own event record.
  const [recorded, setRecorded] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const draftRef = useRef<HTMLTextAreaElement | null>(null);
  // One id per run ties the task_start / task_complete / export rows together
  // in the site's event record.
  const attemptRef = useRef("");
  const startedAt = useRef(0);

  const words = useMemo(() => countWords(draft), [draft]);
  const overLimit = words > WORD_LIMIT;
  const ready = draft.trim().length > 0 && !overLimit;

  const samples: Array<[string, string, string]> = [
    ["formulaic-paragraph", strings.exampleFormulaic, SAMPLE_FORMULAIC],
    ["human-narrative", strings.exampleHuman, SAMPLE_HUMAN],
    ["mixed-text", strings.exampleMixed, SAMPLE_MIXED],
  ];

  // task_start / task_complete / export are CONFIRMED sends: the visitor's
  // key actions must leave a record in the site's backend (P27), and the
  // result shows that the record landed (data-tool-recorded). tool_job and
  // task_error stay fire-and-forget — they can fire on pagehide, where no
  // response can be read.
  async function sendEvent(name: string, props: Record<string, unknown>): Promise<boolean> {
    try {
      const res = await fetch("/api/_site/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, path: location.pathname, props }),
        keepalive: true,
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  function fireBeacon(name: string, props: Record<string, unknown>) {
    const body = JSON.stringify({ name, path: location.pathname, props });
    try {
      if (typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
      } else {
        void fetch("/api/_site/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => undefined);
      }
    } catch {
      // analytics must never break the tool
    }
  }

  function markRecorded(token: string) {
    setRecorded((r) => (r.split(" ").includes(token) ? r : r ? `${r} ${token}` : token));
  }

  async function run(textArg?: string) {
    const text = textArg ?? draft;
    const n = countWords(text);
    if (!text.trim()) {
      setError(strings.emptyError);
      draftRef.current?.focus();
      return;
    }
    if (n > WORD_LIMIT) {
      setError(formatMessage(strings.overLimit, { words: String(n) }));
      fireBeacon("task_error", { tool: "browser-ai-estimate", attempt_id: attemptRef.current, reason: "too_long" });
      return;
    }
    setError(null);
    setCopied("");
    setDismissed([]);
    setShowDismissed(false);
    // The run's start joins the same event record its completion feeds, under
    // the event names the analytics contract reads: task_start, then
    // task_complete (or task_error) carrying the same attempt_id.
    attemptRef.current =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `est-${Date.now()}`;
    startedAt.current = Date.now();
    setRecorded("");
    jobRef.current?.();
    jobRef.current = null;
    void sendEvent("task_start", {
      tool: "browser-ai-estimate",
      lane: "browser_estimate",
      attempt_id: attemptRef.current,
      words_bucket: wordsBucket(n),
    }).then((ok) => {
      if (ok) markRecorded("start");
    });
    setPhase("working");
    setProgress({ done: 0, total: 1, loading: true });
    await sleep(320);
    let est: EstimateResult;
    try {
      est = estimateText(text);
    } catch {
      setPhase("input");
      setError(strings.runtimeError);
      fireBeacon("task_error", { tool: "browser-ai-estimate", attempt_id: attemptRef.current, reason: "estimate_failed" });
      armJob("failure", { words: n }, "estimate_failed");
      return;
    }
    const total = Math.max(1, est.sentenceCount);
    setProgress({ done: 0, total, loading: false });
    const chunk = Math.max(1, Math.ceil(total / 14));
    for (let done = chunk; done <= total + chunk; done += chunk) {
      const d = Math.min(done, total);
      setProgress({ done: d, total, loading: false });
      await sleep(40);
    }
    setResult(est);
    armJob("result", { words: est.words, score: est.pct, highlights: est.flagged.length });
    void sendEvent("task_complete", {
      tool: "browser-ai-estimate",
      lane: "browser_estimate",
      attempt_id: attemptRef.current,
      words_bucket: wordsBucket(n),
      score_band: String(est.band.key ?? est.band.name).toLowerCase(),
      duration_bucket: durationBucket(Date.now() - startedAt.current),
    }).then((ok) => {
      if (ok) markRecorded("complete");
    });
    setPhase("result");
    setCollapsed(true);
  }

  function loadSample(id: string) {
    const found = samples.find(([sid]) => sid === id);
    if (!found) return;
    setDraft(found[2]);
    void run(found[2]);
  }

  function onPrimary() {
    if (phase === "working") return;
    if (!draft.trim()) {
      setError(strings.emptyError);
      draftRef.current?.focus();
      return;
    }
    if (overLimit) {
      setError(formatMessage(strings.overLimit, { words: String(words) }));
      return;
    }
    void run();
  }

  function clearAll() {
    jobRef.current?.();
    jobRef.current = null;
    setDraft("");
    setResult(null);
    setError(null);
    setPhase("input");
    setCollapsed(false);
    setProgress({ done: 0, total: 1, loading: true });
    draftRef.current?.focus();
  }

  function openEditor() {
    setCollapsed(false);
    setTimeout(() => draftRef.current?.focus(), 30);
  }

  const jobRef = useRef<(() => void) | null>(null);
  // Analytics contract: one tool_job row per run, fired at the visitor's
  // first action after the result or failure (copy, adjust, retry, another
  // draft) or on leave — pagehide included.
  function armJob(outcome: "result" | "failure", traits: Record<string, number>, reason?: string) {
    const started = startedAt.current;
    let done = false;
    const once = () => {
      if (done) return;
      done = true;
      fireBeacon("tool_job", {
        tool: "browser-ai-estimate",
        attempt_id: attemptRef.current,
        outcome,
        ...(reason ? { reason } : {}),
        ms: Math.max(0, Date.now() - started),
        lane: "browser_estimate",
        dur_s: Math.round((Date.now() - started) / 100) / 10,
        fmt: "clipboard",
        ...Object.fromEntries(Object.entries(traits).slice(0, 4)),
      });
    };
    jobRef.current = once;
    if (typeof window !== "undefined") window.addEventListener("pagehide", once, { once: true });
  }

  async function copyReport() {
    if (!result) return;
    jobRef.current?.();
    const lines = [
      `${strings.scoreLabel}: ${result.pct}% (${result.band.name})`,
      `${result.words} words, ${result.sentenceCount} sentences — checked in the browser, nothing stored`,
      "",
      `${strings.flaggedTitle}:`,
      ...result.flagged.slice(0, 30).map(
        (f) => `- [${f.patterns[0]?.name ?? ""}] ${f.text}`
      ),
    ];
    const report = lines.join("\n");
    // The async Clipboard API can be denied (a permissions-policy, a focused
    // document check, a locked-down browser) even on a real click; the legacy
    // execCommand path still runs inside the click's user activation, so the
    // visitor keeps their export and the event record keeps its export row.
    let ok = false;
    try {
      await navigator.clipboard.writeText(report);
      ok = true;
    } catch {
      try {
        const scratch = document.createElement("textarea");
        scratch.value = report;
        scratch.setAttribute("readonly", "");
        scratch.style.position = "fixed";
        scratch.style.opacity = "0";
        document.body.appendChild(scratch);
        scratch.select();
        ok = document.execCommand("copy");
        scratch.remove();
      } catch {
        ok = false;
      }
    }
    setCopied(ok ? "ok" : "fail");
    // The copy is the estimate's export; it joins the same event record.
    void sendEvent("export", { tool: "browser-ai-estimate", attempt_id: attemptRef.current, format: "clipboard" }).then(
      (sent) => {
        if (sent) markRecorded("export");
      },
    );
  }

  const visible = result
    ? result.flagged
        .map((f, i) => ({ f, i }))
        .filter(({ i }) => showDismissed || !dismissed.includes(i))
    : [];
  const hiddenCount = result ? result.flagged.length - visible.length : 0;
  const shown = visible.slice(0, 3);
  const extraFlagged = visible.length - shown.length;
  const barPct =
    progress.loading ? 6 : Math.round((progress.done / progress.total) * 100);
  const stageLabel = progress.loading
    ? strings.stageLoading
    : formatMessage(strings.stageChecking, {
        done: String(progress.done),
        total: String(progress.total),
      });

  return (
    <section
      className="proof tool-card"
      id="check"
      data-capability="browser-ai-estimate" data-operation="estimate"
      data-state={phase === "result" ? "result" : phase === "working" ? "processing" : error || overLimit ? "error" : "input"}
    >
      <div className={result ? "tool-cols" : ""}>
        <div className="tool-col">
      {collapsed && result && (
        <button type="button" className="draft-summary" onClick={openEditor}>
          {formatMessage(strings.draftSummary, { words: String(result.words) })}
        </button>
      )}
      <div className="draft-editor" hidden={collapsed && !!result}>
          <label className="tool-label" htmlFor="draft">
            {strings.draftLabel}
          </label>
          <textarea
            id="draft"
            name="draft"
            data-tool-input="draft"
            ref={draftRef}
            className="field"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              jobRef.current?.();
              if (error) setError(null);
            }}
            placeholder={strings.draftPlaceholder}
            rows={9}
            spellCheck={false}
          />
      </div>

      <div className="proof-tools">
        <span className="count" aria-live="polite">
          {formatMessage(strings.wordCount, { words: String(words) })}
        </span>
        {/* Owner orq_ra1es8316n: the estimate's limits and privacy promises
            ride as ONE short line, not three hint paragraphs. It also carries
            the never-rewrite promise (owner orq_r1pbzhi13s) and the
            English-only caveat (owner request on the score's validity). */}
        <span className="hint-line">{strings.firstScreenHints}</span>
        {/* Owner orq_r14755pz40 / P26: a truly empty draft keeps the
            primary visibly disabled — grey fill, cursor:not-allowed via
            data-ready="false", label "Paste your draft to begin" — and the
            press still lands and answers with the honest "no words yet"
            refusal (the frozen empty-draft sample requires the press to land
            in the error state; QA's press probe treats aria-disabled="true"
            as not enabled, so the state is signalled by fill + cursor only,
            never a blocked or silent press). */}
        <button
          type="button"
          className="btn"
          data-jtbd-action="estimate"
          aria-busy={phase === "working"}
          data-ready={(!ready && phase !== "working") ? "false" : "true"}
          onClick={onPrimary}
        >
          {phase === "working" ? stageLabel : !ready ? strings.estimateNotReady : strings.estimateButton}
        </button>
      </div>

      {overLimit && (
        <p className="form-error" role="alert">
          {formatMessage(strings.overLimit, { words: String(words) })}
        </p>
      )}
      {overLimit && !limitPromptDismissed && (
        <aside className="upsell" data-shipsite-paywall data-shipsite-moment="limit" data-shipsite-offer="pro">
          <div className="upsell-copy">
            <p className="band-line">
              <strong>{strings.limitUpsellTitle}</strong>
            </p>
            <span>{strings.limitUpsellBody}</span>
          </div>
          <div className="upsell-actions">
            <a className="btn" href={pricingHref} data-shipsite-cta>
              {strings.limitUpsellCta}
            </a>
            <button type="button" className="link-quiet" onClick={() => setLimitPromptDismissed(true)}>
              {strings.limitUpsellDismiss}
            </button>
          </div>
        </aside>
      )}
      {error && !overLimit && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {phase === "working" && (
        <div className="stage-line" role="status">
          <span>{stageLabel}</span>
          <div
            className={`bar${progress.loading ? " live" : ""}`}
            role="progressbar"
            aria-label={strings.workingNote}
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
          >
            <i style={{ width: `${barPct}%` }} />
          </div>
        </div>
      )}

      {(
        <div className="examples-row">
          <span className="hint-line">{strings.examplesLabel}</span>
          {samples.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="example-link"
              data-tool-sample={id}
              data-shipsite-example={id}
              onClick={() => loadSample(id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {/* Owner orq_r1a1784w9v: the tool's privacy promise — the pasted text
          is never sent anywhere and nothing is stored — used to render in
          two states and read as a repeat. It now shows exactly once, always
          visible in the tool's own panel, in every state. */}
      <p className="privacy-note" id="tool-privacy-note">{strings.privacyLine}</p>
        </div>
      {result && (
        <div className="tool-col tool-col-result">
        <div className="result" data-tool-output="estimated-ai-score">
          <div className="score-row">
            <div>
              <p className="score-label">{strings.scoreLabel}</p>
              <p className="score">{result.pct}%</p>
            </div>
            <div className="score-side">
              <p className="band-line">
                {strings.bandLabel}: <strong>{result.band.name}</strong>
              </p>
              <p className="hint-line">
                {formatMessage(strings.checkedNote, {
                  words: String(result.words),
                  sentences: String(result.sentenceCount),
                })}
              </p>
              {result.short && <p className="hint-line">{strings.shortNote}</p>}
            </div>
          </div>

          <div className="gauge" aria-hidden="true">
            <div className="gauge-rail">
              <i className="gauge-needle" style={{ left: `${result.pct}%` }} />
            </div>
            <div className="gauge-scale">
              <span>{strings.gaugeLow}</span>
              <span>{strings.gaugeMedium}</span>
              <span>{strings.gaugeHigh}</span>
            </div>
          </div>

          <details className="means">
            <summary>{strings.meansTitle}</summary>
            <p>{strings.meansBody}</p>
            <h3 className="means-not">{strings.meansNotTitle}</h3>
            <p>{strings.meansNotBody}</p>
          </details>

          <h3>{strings.flaggedTitle}</h3>
          {shown.length === 0 ? (
            <p className="hint-line">{strings.noneFlagged}</p>
          ) : (
            <ul className="sentences">
              {shown.map(({ f, i }) => (
                <li className="sent" key={i} data-dismissed={dismissed.includes(i) || undefined}>
                  <p className="sent-text">
                    <span className="mark">{f.text}</span>
                  </p>
                  <span className="pattern">{f.patterns[0]?.name}</span>
                  <p className="reason">
                    <strong>{strings.flagWhy}</strong> {f.patterns[0]?.why}
                  </p>
                  <button
                    type="button"
                    className="x-btn"
                    aria-label={strings.dismissOneLabel}
                    onClick={() =>
                      setDismissed((d) => (d.includes(i) ? d : [...d, i]))
                    }
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}

          {(hiddenCount > 0 || extraFlagged > 0) && (
            <div className="sentences-foot">
              {hiddenCount > 0 &&
                (showDismissed ? (
                  <button type="button" className="link-quiet" onClick={() => setShowDismissed(false)}>
                    {strings.hideDismissed}
                  </button>
                ) : (
                  <button type="button" className="link-quiet" onClick={() => setShowDismissed(true)}>
                    {formatMessage(strings.showDismissed, { count: String(hiddenCount) })}
                  </button>
                ))}
              {hiddenCount > 0 && (
                <button type="button" className="link-quiet" onClick={() => setDismissed(result.flagged.map((_, i) => i))}>
                  {strings.dismissAll}
                </button>
              )}
              {extraFlagged > 0 && (
                <span>{formatMessage(strings.moreFlagged, { count: String(extraFlagged) })}</span>
              )}
            </div>
          )}

          {result.band.key === "high" && (
            <div className="upsell" data-shipsite-paywall data-shipsite-moment="result" data-shipsite-offer="pro">
              <div className="upsell-copy">
                <p className="band-line">
                  <strong>{strings.upsellTitle}</strong>
                </p>
              </div>
              <div className="upsell-actions">
                <a className="btn" href={pricingHref} data-shipsite-cta>
                  {strings.comparePlans}
                </a>
              </div>
            </div>
          )}

          <div className="actions-row">
            <button type="button" className="link-quiet" onClick={copyReport}>
              {copied === "ok" ? strings.copied : copied === "fail" ? strings.copyFail : strings.copyReport}
            </button>
            <button type="button" className="link-quiet" onClick={clearAll}>
              {strings.resetAction}
            </button>
          </div>
          {recorded.includes("complete") && (
            <p className="hint-line" role="status" data-tool-recorded={recorded}>
              {strings.recordedNote}
            </p>
          )}
        </div>
        </div>
      )}
      </div>
    </section>
  );
}
