"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { countWords, deepScan, splitParagraphBlocks, WORD_LIMIT } from "../../../lib/ai-estimate-core.mjs";
import { formatMessage, type UiStrings } from "../../../lib/ui-strings";

type Plan = {
  tier?: string | null;
  status?: string | null;
  renewsAt?: string | null;
  resetsAt?: string | null;
  scansLimit?: number;
  scansUsed?: number;
};
type Me = { authenticated?: boolean; user?: { email?: string; name?: string } | null; plan?: Plan | null };
type Pattern = { name: string; why: string; phrase?: string };
type Paragraph = {
  index: number;
  words: number;
  pct: number;
  band: { name: string; key: string };
  patterns: Pattern[];
  flaggedCount: number;
  preview: string;
};
type Report = {
  id: string;
  createdAt: string;
  words: number;
  paragraphCount: number;
  pct: number;
  band: { name: string; key: string };
  paragraphs: Paragraph[];
};
type ReportStub = { id: string; createdAt: string; words: number; pct: number; band: { name: string; key: string } };

function fmtDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

// The one-click sample document: three real paragraphs — the formulaic
// specimen, a first-person draft, and the public-domain opening of O.
// Henry's "The Gift of the Magi" — so one click shows paragraphs landing in
// different risk bands, which is what the deep scan is for.
const SAMPLE_DOCUMENT = `In today's rapidly evolving digital landscape, it is important to note that artificial intelligence plays a pivotal role in shaping modern education. Furthermore, leveraging adaptive learning platforms streamlines assessment and fosters holistic development across diverse classrooms. Moreover, the multifaceted nature of these tools underscores the need for a comprehensive framework guiding their implementation. In conclusion, educators must delve into the intricate tapestry of technology if they hope to unlock unprecedented potential for all stakeholders.

I failed my first driving test. The instructor said nothing for the whole drive back, which was worse than any list of mistakes. I sat in the car park for twenty minutes afterwards, watching a boy on a bike circle a puddle. When I tried again in June, I passed, and I cried in the car before I even started the engine.

One dollar and eighty-seven cents. That was all. And sixty cents of it was in pennies. Pennies saved one and two at a time by bulldozing the grocer and the vegetable man and the butcher until one's cheeks burned with the silent imputation of parsimony that such close dealing implied. Three times Della counted it. One dollar and eighty-seven cents. And the next day would be Christmas.`;

// One panel, two lanes, never a visitor choice (the lane follows the plan):
// every visitor gets the deep scan. Signed out or on the free plan it runs
// entirely in this tab with the same engine as the home estimate — the text
// never leaves the page. A signed-in Pro subscriber's scan runs on the server,
// which stores the report, counts the monthly allowance and serves the PDF
// export. What Pro adds is one line beside the finished free result, never a
// wall in front of the tool.
export function DeepScanPanel({
  strings,
  pricingHref,
  portalHref,
  heading,
  exampleCredit,
}: {
  strings: UiStrings;
  pricingHref: string;
  portalHref: string;
  heading?: boolean;
  /** Overrides the default sample credit so a page that already credits the
   * same samples once (the home page, beside the estimate) does not repeat
   * the public-domain statement twice (owner orq_rzp6n1w1h9). */
  exampleCredit?: string;
}) {
  const [me, setMe] = useState<Me | null>(null);
  const [draft, setDraft] = useState("");
  const [scanPhase, setScanPhase] = useState<"input" | "working" | "result">("input");
  const [stage, setStage] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [reports, setReports] = useState<ReportStub[]>([]);
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [copied, setCopied] = useState("");
  // One id per run ties the task_start / task_complete / export rows together
  // in the site's event record.
  const attemptRef = useRef("");
  const startedAt = useRef(0);

  const jobRef = useRef<(() => void) | null>(null);
  // Analytics contract: one tool_job row per run, fired at the visitor's
  // first action after the result (copy, adjust, retry) or on leave —
  // pagehide included.
  function armJob(outcome: "result" | "failure", traits: Record<string, number>, reason?: string) {
    const started = startedAt.current;
    let done = false;
    const once = () => {
      if (done) return;
      done = true;
      fireBeacon("tool_job", {
        tool: "pro-cloud-deep-scan",
        attempt_id: attemptRef.current,
        outcome,
        ...(reason ? { reason } : {}),
        ms: Math.max(0, Date.now() - started),
        lane: "deep_scan",
        dur_s: Math.round((Date.now() - started) / 100) / 10,
        fmt: "clipboard",
        ...Object.fromEntries(Object.entries(traits).slice(0, 4)),
      });
    };
    jobRef.current = once;
    if (typeof window !== "undefined") window.addEventListener("pagehide", once, { once: true });
  }

  async function copyReport() {
    if (!report) return;
    jobRef.current?.();
    const paragraphs = (report.paragraphs ?? [])
      .map((p) => `Paragraph ${p.index}: ${p.pct}% (${p.band.name})`)
      .join("; ");
    const lines = [
      "Turnitin AI Detector — deep scan summary",
      `Overall: ${report.pct}% (${report.band.name})`,
      `${report.words} words`,
      paragraphs,
      `Scanned ${new Date(report.createdAt).toLocaleString()} in this browser tab.`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(strings.copied);
      fireBeacon("export", { tool: "pro-cloud-deep-scan", lane: "deep_scan", attempt_id: attemptRef.current, format: "clipboard" });
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setError(strings.copyFail);
    }
  }
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  // Completion beacons feed the site's own event record — the honest-proof
  // counters on the home page read exactly these events. Analytics must
  // never break the tool, so every failure is swallowed.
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

  const pro = !!(me?.plan?.status === "active" && !!me?.plan?.tier);
  const plan = me?.plan ?? null;
  const scansLimit = plan?.scansLimit ?? 100;
  const scansUsed = plan?.scansUsed ?? 0;

  const planName = useCallback(
    (m: Me | null): string => {
      const tier = m?.plan?.tier;
      if (tier === "pro-annual") return strings.planProAnnual;
      if (tier === "pro" || tier === "pro-monthly") return strings.planProMonthly;
      return strings.planFree;
    },
    [strings],
  );

  const loadReports = useCallback(async () => {
    try {
      const res = await fetch("/api/scan/reports", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { reports?: ReportStub[] };
        setReports(data.reports ?? []);
      } else if (res.status === 401) {
        setMe(null);
      }
    } catch {
      /* reports are secondary; the panel still works without them */
    }
  }, []);

  const loadMe = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setMe(null); // signed out is a normal state here: the free lane runs
        return;
      }
      const data = (await res.json()) as Me;
      // 200 with authenticated:false is the signed-out state (the endpoint no
      // longer answers a bare 401): the free lane runs, nothing retries.
      if (!data || data.authenticated === false) {
        setMe(null);
        return;
      }
      setMe(data);
      if (data.plan?.status === "active" && data.plan?.tier) void loadReports();
    } catch {
      setMe(null); // unreachable server: the free lane still runs
    }
  }, [loadReports]);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  async function runScan(textArg?: string) {
    const text = textArg ?? draft;
    const words = countWords(text);
    if (!text.trim()) {
      setError(strings.deepScanEmptyError);
      fieldRef.current?.focus();
      return;
    }
    if (words > WORD_LIMIT) {
      setError(formatMessage(strings.overLimit, { words: String(words) }));
      return;
    }
    setError("");
    setReport(null);
    // The run's start joins the same event record its completion feeds, so a
    // real run leaves a start, a completion and (Pro) an export behind.
    attemptRef.current =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `scan-${Date.now()}`;
    startedAt.current = Date.now();
    jobRef.current?.();
    jobRef.current = null;
    fireBeacon("task_start", {
      tool: "pro-cloud-deep-scan",
      lane: "deep_scan",
      attempt_id: attemptRef.current,
      mode: pro ? "server" : "free",
      words_bucket: words < 500 ? "under500" : words <= 2000 ? "500to2000" : "2001to8000",
    });
    setScanPhase("working");
    if (pro) {
      setStage(strings.scanStageSending);
      try {
        const res = await fetch("/api/scan/deep", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (res.status === 401) {
          setMe(null);
          setError(strings.sessionExpired);
          setScanPhase("input");
          return;
        }
        if (res.status === 402) {
          setError(strings.deepScanWall);
          setScanPhase("input");
          return;
        }
        if (res.status === 429) {
          const data = (await res.json().catch(() => null)) as { resetsAt?: string } | null;
          setError(
            formatMessage(strings.allowanceSpent, {
              limit: String(scansLimit),
              date: data?.resetsAt ? fmtDate(data.resetsAt) : "",
            }),
          );
          setScanPhase("input");
          void loadMe();
          return;
        }
        if (!res.ok) {
          setError(formatMessage(strings.scanFailed, { reason: "server error" }));
          setScanPhase("input");
          return;
        }
        setStage(strings.scanStageScoring);
        const data = (await res.json()) as { report?: Report };
        if (!data.report) throw new Error("no report");
        setStage(strings.scanStageSaving);
        setReport(data.report);
        armJob("result", {
          words: data.report.words,
          score: data.report.pct,
          paragraphs: data.report.paragraphCount,
        });
        setCollapsed(true);
        setScanPhase("result");
        fireBeacon("task_complete", {
          tool: "pro-cloud-deep-scan",
          lane: "deep_scan",
          attempt_id: attemptRef.current,
          mode: "server",
          score_band: String(
            (data.report.band as unknown as { key?: string; name?: string } | undefined)?.key ??
              (data.report.band as unknown as { key?: string; name?: string } | undefined)?.name ??
              "",
          ).toLowerCase(),
          duration_bucket:
            Date.now() - startedAt.current < 10000
              ? "under10s"
              : Date.now() - startedAt.current <= 60000
                ? "10to60s"
                : "over60s",
        });
        setMe((m) => (m ? { ...m, plan: { ...(m.plan ?? {}), scansUsed: (m.plan?.scansUsed ?? 0) + 1 } } : m));
        void loadReports();
      } catch {
        setError(strings.scanErrorNetwork);
        setScanPhase("input");
      }
      return;
    }
    // Free lane: the whole scan runs in this tab; nothing is sent anywhere.
    setStage(strings.deepScanFreeStage);
    await new Promise((r) => setTimeout(r, 150));
    try {
      const res = deepScan(text);
      const blocks = splitParagraphBlocks(text);
      setReport({
        id: "",
        createdAt: new Date().toISOString(),
        words: res.words,
        paragraphCount: res.paragraphCount,
        pct: res.pct,
        band: res.band,
        paragraphs: res.paragraphs.map((p: Omit<Paragraph, "preview">, i: number) => ({
          ...p,
          preview: (blocks[i] ?? "").slice(0, 220),
        })),
      });
      armJob("result", { words: res.words, score: res.pct, paragraphs: res.paragraphCount });
      fireBeacon("task_complete", {
        tool: "pro-cloud-deep-scan",
        lane: "deep_scan",
        attempt_id: attemptRef.current,
        mode: "free",
        score_band: String(
          (res.band as unknown as { key?: string; name?: string } | undefined)?.key ??
            (res.band as unknown as { key?: string; name?: string } | undefined)?.name ??
            "",
        ).toLowerCase(),
        duration_bucket:
          Date.now() - startedAt.current < 10000
            ? "under10s"
            : Date.now() - startedAt.current <= 60000
              ? "10to60s"
              : "over60s",
      });
      setCollapsed(true);
      setScanPhase("result");
    } catch {
      setError(strings.deepScanFreeError);
      setScanPhase("input");
    }
  }

  async function openReport(id: string) {
    setError("");
    setStage(strings.loadingReport);
    setScanPhase("working");
    try {
      const res = await fetch(`/api/scan/reports/${id}`, { cache: "no-store" });
      if (res.status === 401) {
        setMe(null);
        setError(strings.sessionExpired);
        setScanPhase("input");
        return;
      }
      if (!res.ok) throw new Error("status " + res.status);
      const data = (await res.json()) as { report?: Report };
      if (data.report) {
        setReport(data.report);
        armJob("result", {
          words: data.report.words,
          score: data.report.pct,
          paragraphs: data.report.paragraphCount,
        });
        setScanPhase("result");
      }
    } catch {
      setError(formatMessage(strings.scanFailed, { reason: "not found" }));
      setScanPhase("input");
    }
  }

  async function deleteReport(id: string) {
    if (!window.confirm(strings.deleteReportConfirm)) return;
    try {
      const res = await fetch(`/api/scan/reports/${id}`, { method: "DELETE" });
      if (res.ok) {
        setReports((list) => list.filter((r) => r.id !== id));
        if (report?.id === id) {
          setReport(null);
          setScanPhase("input");
        }
      }
    } catch {
      /* keep the list as it is; the visitor can retry */
    }
  }

  function resetScan() {
    setDraft("");
    setReport(null);
    setError("");
    setCollapsed(false);
    setScanPhase("input");
  }

  function loadSample() {
    setDraft(SAMPLE_DOCUMENT);
    void runScan(SAMPLE_DOCUMENT);
  }

  async function signOut() {
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } catch {
      /* even if the call fails, drop the local session view */
    }
    setMe(null);
    setReports([]);
    setReport(null);
    setScanPhase("input");
  }

  const shownParagraphs = report ? (report.paragraphs ?? []).slice(0, 6) : [];
  const extraParagraphs = report ? (report.paragraphs ?? []).length - shownParagraphs.length : 0;
  const panelState =
    scanPhase === "result" ? "result" : scanPhase === "working" ? "processing" : error ? "error" : "input";

  return (
    <section
      className="proof panel"
      data-capability="pro-cloud-deep-scan"
      data-operation="deep-scan"
      data-state={panelState}
    >
      {heading !== false && (
        <h2 className="panel-title">{pro ? strings.deepScanTitle : strings.deepScanFreeTitle}</h2>
      )}
      <div className={report && scanPhase === "result" ? "tool-cols" : ""}>
        <div className="tool-col">
      {collapsed && report && (
        <button
          type="button"
          className="draft-summary"
          onClick={() => {
            setCollapsed(false);
            setTimeout(() => fieldRef.current?.focus(), 30);
          }}
        >
          {formatMessage(strings.draftSummary, { words: String(countWords(draft)) })}
        </button>
      )}
      <div className="draft-editor" hidden={collapsed && !!report}>
        <label className="tool-label" htmlFor="deep-scan-draft">
          {strings.deepScanDraftLabel}
        </label>
        <textarea
          id="deep-scan-draft"
          name="draft"
          data-tool-input="draft"
          className="field"
          ref={fieldRef}
          rows={9}
          spellCheck={false}
          placeholder={strings.deepScanPlaceholder}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            // A stale refusal clears the moment the visitor types: the same
            // rejection never lingers into a state it no longer describes.
            if (error) setError("");
          }}
        />
      </div>
      <div className="proof-tools">
        <span className="count">{formatMessage(strings.deepScanWordCount, { words: String(countWords(draft)) })}</span>
        <button type="button" className="link-quiet" onClick={resetScan}>
          {strings.clearInput}
        </button>
        <button
          type="button"
          className="btn"
          data-jtbd-action="deep-scan"
          aria-disabled={!draft.trim() && scanPhase !== "working"}
          onClick={() => {
            // Refuse an empty draft synchronously, in the handler: the
            // "Paste your document above" error lands in the same tick on
            // every click, in every phase, so the rejection state never
            // flickers or vanishes (owner orq_ril3rnu1r2: it showed only
            // sometimes — a click swallowed during "working" used to be one
            // of the silent paths).
            if (!draft.trim()) {
              setError(strings.deepScanEmptyError);
              if (scanPhase !== "working") fieldRef.current?.focus();
              return;
            }
            void runScan();
          }}
        >
          {scanPhase === "working"
            ? stage
            : !draft.trim()
              ? strings.deepScanNotReady
              : pro
                ? strings.deepScanButton
                : strings.deepScanFreeButton}
        </button>
      </div>
      <div className="examples-row">
        <span className="hint-line">{strings.examplesLabel}</span>
        <button
          type="button"
          className="example-link"
          data-tool-sample="deep-scan-sample-document"
          data-shipsite-example="deep-scan-sample-document"
          onClick={loadSample}
        >
          {strings.deepScanExampleLabel}
        </button>
        <span className="example-credit" data-shipsite-example-credit>
          {exampleCredit ?? strings.deepScanExampleCredit}
        </span>
      </div>
      <p className="privacy-note">{pro ? strings.deepScanPrivacy : strings.scanPrivacyLine}</p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {scanPhase === "working" && (
        <div className="stage-line" role="status">
          <span>{stage}</span>
          <div className="bar live" role="progressbar" aria-label={stage} aria-valuemin={0} aria-valuemax={100}>
            <i />
          </div>
        </div>
      )}

        </div>
      {scanPhase === "result" && report && (
        <div className="tool-col tool-col-result">
        <div className="result" data-tool-output="deep-scan-report">
          <div className="score-row">
            <div>
              <p className="score-label">{strings.overallLabel}</p>
              <p className="score">{report.pct}%</p>
            </div>
            <div className="score-side">
              <p className="band-line">
                {strings.bandLabel}: <strong>{report.band.name}</strong>
              </p>
              <p className="hint-line">{formatMessage(strings.reportMeta, { words: String(report.words), paragraphs: String(report.paragraphCount ?? report.paragraphs?.length ?? 0) })}</p>
              <p className="hint-line">{formatMessage(strings.reportFrom, { date: fmtDate(report.createdAt) })}</p>
            </div>
          </div>
          <details className="means">
            <summary>{strings.guideTitle}</summary>
            <p>{strings.guideOverall}</p>
            {report.paragraphs?.some((p) => p.band.key === "high") && <p>{strings.guideHigh}</p>}
            {report.paragraphs?.some((p) => p.band.key === "medium") && <p>{strings.guideMedium}</p>}
            {report.paragraphs?.every((p) => p.band.key === "low") && <p>{strings.guideLow}</p>}
            <p>{strings.guideKeep}</p>
          </details>
          <h3>{strings.paragraphListTitle}</h3>
          <ul className="paragraph-risk">
            {shownParagraphs.map((p) => (
              <li className="para-risk" key={p.index}>
                <p className="band-line">
                  {formatMessage(strings.paragraphLine, { index: String(p.index), pct: String(p.pct), band: p.band.name })}
                </p>
                {p.preview && (
                  <p className="hint-line">“{p.preview}”</p>
                )}
                {p.patterns && p.patterns.length > 0 && (
                  <p className="reason">
                    {strings.flagWhy} {p.patterns.map((pt) => pt.name).join(", ")} — {p.patterns[0]?.why}
                  </p>
                )}
              </li>
            ))}
          </ul>
          {extraParagraphs > 0 && (
            <p className="hint-line">{formatMessage(strings.moreParagraphs, { count: String(extraParagraphs) })}</p>
          )}
          <div className="actions-row">
            <button type="button" className="btn-secondary" data-copy-summary onClick={copyReport}>
              {copied || strings.copyReport}
            </button>
            <button type="button" className="link-quiet" onClick={resetScan}>
              {strings.resetAction}
            </button>
          </div>
        </div>
        <p className="hint-line">
          {strings.deepScanFreeNote}{" "}
          <a className="link-quiet" href={pricingHref}>
            {strings.comparePlans}
          </a>
        </p>
        </div>
      )}
      </div>

      {pro && (
        <>
          <section className="proof session-card" aria-label={strings.allowanceTitle}>
            <div className="row-between">
              <div>
                <h2 className="panel-title">{strings.allowanceTitle}</h2>
                <p className="hint-line">
                  {formatMessage(strings.allowanceRemaining, {
                    remaining: String(Math.max(0, scansLimit - scansUsed)),
                    limit: String(scansLimit),
                  })}
                  {" "}· {formatMessage(strings.allowanceResets, { date: fmtDate(plan?.resetsAt ?? plan?.renewsAt) })}
                </p>
              </div>
              <p className="hint-line">
                {strings.planTitle}: <strong>{planName(me)}</strong>
                {plan?.renewsAt ? ` · ${formatMessage(strings.renews, { date: fmtDate(plan.renewsAt) })}` : ""}
              </p>
            </div>
            <div className="meter" role="img" aria-label={formatMessage(strings.allowanceRemaining, { remaining: String(Math.max(0, scansLimit - scansUsed)), limit: String(scansLimit) })}>
              <i style={{ width: `${Math.max(2, 100 - (scansUsed / scansLimit) * 100)}%` }} />
            </div>
            <div className="actions-row">
              <a className="link-quiet" href={portalHref}>
                {strings.manageBilling}
              </a>
              <button type="button" className="link-quiet" onClick={signOut}>
                {strings.signOut}
              </button>
            </div>
          </section>

          <section className="panel" id="reports" aria-label={strings.reportsTitle}>
            <h2 className="panel-title">{strings.reportsTitle}</h2>
            {reports.length === 0 ? (
              <p className="hint-line">{strings.reportsEmpty}</p>
            ) : (
              <ul className="report-list">
                {reports.map((r) => (
                  <li className="report-item" key={r.id}>
                    <div className="grow">
                      <p>{formatMessage(strings.reportFrom, { date: fmtDate(r.createdAt) })}</p>
                      <p className="hint-line">
                        {r.words} words · {r.pct}% ({r.band.name})
                      </p>
                    </div>
                    <button type="button" className="link-quiet" onClick={() => openReport(r.id)}>
                      {strings.reportOpen}
                    </button>
                    <a className="link-quiet" href={`/api/scan/reports/${r.id}/export.pdf`} download>
                      {strings.exportPdf}
                    </a>
                    <button type="button" className="link-quiet" onClick={() => deleteReport(r.id)}>
                      {strings.reportDelete}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </section>
  );
}
