"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { countWords, deepScan, splitParagraphBlocks, WORD_LIMIT } from "../../../lib/ai-estimate-core.mjs";
import { formatMessage, type UiStrings } from "../../../lib/ui-strings";
import { pressDown, pressUp, pressKey } from "../../../lib/press";
import {
  EXAMPLE_CREDITS,
  SAMPLE_FORMULAIC,
  SAMPLE_HUMAN,
  SAMPLE_MIXED,
} from "../../../lib/sample-texts";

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
  heading,
}: {
  strings: UiStrings;
  pricingHref: string;
  heading?: boolean;
}) {
  const [me, setMe] = useState<Me | null>(null);
  const [draft, setDraft] = useState("");
  const [scanPhase, setScanPhase] = useState<"input" | "working" | "result">("input");
  const [stage, setStage] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [reports, setReports] = useState<ReportStub[]>([]);
  const [error, setError] = useState("");
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  // The same three real one-click samples the estimate offers; each runs the
  // panel's own lane end to end.
  const samples: Array<[string, string, string]> = [
    ["formulaic-paragraph", strings.exampleFormulaic, SAMPLE_FORMULAIC],
    ["human-narrative", strings.exampleHuman, SAMPLE_HUMAN],
    ["mixed-text", strings.exampleMixed, SAMPLE_MIXED],
  ];

  function fireBeacon(name: string, props: Record<string, unknown>) {
    try {
      const body = JSON.stringify({ name, path: window.location.pathname, props });
      fetch("/api/_site/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      /* the scan result never depends on the beacon */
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
        setScanPhase("result");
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
      setScanPhase("result");
      // The free lane's completed scan joins the site's event record — the
      // same record the honest-proof strip counts. Integers only, no draft.
      fireBeacon("tool_use", { tool: "pro-cloud-deep-scan", lane: "in-tab", words: res.words });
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

  function loadSample(id: string) {
    const found = samples.find(([sampleId]) => sampleId === id);
    if (!found) return;
    setError("");
    setDraft(found[2]);
    void runScan(found[2]);
  }

  function resetScan() {
    setDraft("");
    setReport(null);
    setError("");
    setScanPhase("input");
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

  const panelState =
    scanPhase === "result" ? "success" : scanPhase === "working" ? "processing" : error ? "error" : "input";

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
        onChange={(e) => setDraft(e.target.value)}
      />
      <div className="proof-tools">
        <span className="count">{formatMessage(strings.wordCount, { words: String(countWords(draft)) })}</span>
        <button
          type="button"
          className="btn"
          data-jtbd-action="deep-scan"
          aria-describedby="deep-scan-hint"
          data-notready={!draft.trim() && scanPhase !== "working"}
          onClick={() => void runScan()}
          onPointerDown={pressDown}
          onPointerUp={pressUp}
          onPointerLeave={pressUp}
          onKeyDown={(e) => pressKey(e, true)}
          onKeyUp={(e) => pressKey(e, false)}
        >
          {scanPhase === "working"
            ? stage
            : !draft.trim()
              ? strings.deepScanNotReady
              : pro
                ? strings.deepScanButton
                : strings.deepScanFreeButton}
          <span className="hint-pop" id="deep-scan-hint" role="tooltip">
            {strings.deepScanHint}
          </span>
        </button>
      </div>
      <p className="privacy-note">{pro ? strings.deepScanPrivacy : strings.privacyLine}</p>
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
      <p className="example-credits" data-shipsite-example-credit>{EXAMPLE_CREDITS}</p>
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

      {scanPhase === "result" && report && (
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
          <div className="means">
            <h3>{strings.guideTitle}</h3>
            <p>{strings.guideOverall}</p>
            {report.paragraphs?.some((p) => p.band.key === "high") && <p>{strings.guideHigh}</p>}
            {report.paragraphs?.some((p) => p.band.key === "medium") && <p>{strings.guideMedium}</p>}
            {report.paragraphs?.every((p) => p.band.key === "low") && <p>{strings.guideLow}</p>}
            <p>{strings.guideKeep}</p>
          </div>
          <h3>{strings.paragraphListTitle}</h3>
          <ul className="paragraph-risk" tabIndex={0} role="region" aria-label="Per-paragraph risk scores">
            {(report.paragraphs ?? []).map((p) => (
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
          <div className="actions-row">
            {pro && report.id && (
              <a className="link-quiet" href={`/api/scan/reports/${report.id}/export.pdf`} download>
                {strings.exportPdf}
              </a>
            )}
            {pro && report.id && (
              <button type="button" className="link-quiet" onClick={() => deleteReport(report.id)}>
                {strings.reportDelete}
              </button>
            )}
            <button type="button" className="link-quiet" onClick={resetScan}>
              {strings.resetAction}
            </button>
          </div>
        </div>
      )}
      {scanPhase === "result" && report && !pro && (
        <p className="hint-line">
          {strings.deepScanFreeNote}{" "}
          <a className="link-quiet" href={pricingHref}>
            {strings.comparePlans}
          </a>
        </p>
      )}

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
