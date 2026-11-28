"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { countWords, WORD_LIMIT } from "../../../lib/ai-estimate-core.mjs";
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
type Pattern = { name: string; why: string; phrase: string };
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

export function DeepScanPanel({
  strings,
  checkoutMonthly,
  checkoutAnnual,
  pricingHref,
  portalHref,
}: {
  strings: UiStrings;
  checkoutMonthly: string;
  checkoutAnnual: string;
  pricingHref: string;
  portalHref: string;
}) {
  const [phase, setPhase] = useState<"loading" | "out" | "ready">("loading");
  const [me, setMe] = useState<Me | null>(null);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState("");
  const [scanPhase, setScanPhase] = useState<"input" | "working" | "result">("input");
  const [stage, setStage] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [reports, setReports] = useState<ReportStub[]>([]);
  const [error, setError] = useState("");
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  const isPro = (m: Me | null): boolean => m?.plan?.status === "active" && !!m?.plan?.tier;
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
        setNotice(strings.sessionExpired);
        setMe(null);
        setPhase("out");
      }
    } catch {
      /* reports are secondary; the panel still works without them */
    }
  }, [strings.sessionExpired]);

  const loadMe = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.status === 401) {
        setMe(null);
        setPhase("out");
        return;
      }
      const data = (await res.json()) as Me;
      setMe(data);
      setPhase("ready");
      if (data.plan?.status === "active" && data.plan?.tier) void loadReports();
    } catch {
      setNotice(strings.scanErrorNetwork);
      setPhase("out");
    }
  }, [loadReports, strings.scanErrorNetwork]);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  function planRequired(): boolean {
    return !(me?.plan?.status === "active" && !!me?.plan?.tier);
  }

  async function runScan() {
    const words = countWords(draft);
    if (!draft.trim()) {
      setError(strings.deepScanEmptyError);
      fieldRef.current?.focus();
      return;
    }
    if (words > WORD_LIMIT) {
      setError(formatMessage(strings.overLimit, { words: String(words) }));
      return;
    }
    if (planRequired()) {
      setError(strings.deepScanWall);
      return;
    }
    setError("");
    setReport(null);
    setScanPhase("working");
    setStage(strings.scanStageSending);
    try {
      const res = await fetch("/api/scan/deep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: draft }),
      });
      if (res.status === 401) {
        setNotice(strings.sessionExpired);
        setMe(null);
        setPhase("out");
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
  }

  async function openReport(id: string) {
    setError("");
    setStage(strings.loadingReport);
    setScanPhase("working");
    try {
      const res = await fetch(`/api/scan/reports/${id}`, { cache: "no-store" });
      if (res.status === 401) {
        setNotice(strings.sessionExpired);
        setMe(null);
        setPhase("out");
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
        setReport((r) => (r?.id === id ? null : r));
        if (report?.id === id) setScanPhase("input");
      }
    } catch {
      /* keep the list as it is; the visitor can retry */
    }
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
    setPhase("out");
  }

  if (phase === "loading") {
    return (
      <section className="proof session-card" data-capability="pro-cloud-deep-scan" data-operation="deep-scan" data-state="loading" aria-live="polite">
        <p className="hint-line">{strings.sessionLoading}</p>
      </section>
    );
  }

  if (phase === "out") {
    return (
      <section className="proof session-card" data-capability="pro-cloud-deep-scan" data-operation="deep-scan" data-state="unauthenticated">
        <h2 className="panel-title">{strings.accountOutTitle}</h2>
        <p className="hint-line">{strings.accountOutBody}</p>
        <a className="btn" href="/api/auth/google/start?next=%2Faccount%2F" data-shipsite-google-login>
          {strings.signInWithGoogle}
        </a>
        {notice && (
          <p className="form-error" role="alert">
            {notice}
          </p>
        )}
      </section>
    );
  }

  const free = !isPro(me);

  return (
    <div className="account-shell" data-capability="pro-cloud-deep-scan" data-operation="deep-scan" data-state={free ? "free-plan" : "pro"}>
      <section className="proof panel">
        <div className="row-between">
          <div>
            <h2 className="panel-title">{strings.allowanceTitle}</h2>
            {free ? (
              <p className="hint-line">{formatMessage(strings.allowanceSpent, { limit: String(scansLimit), date: fmtDate(plan?.resetsAt ?? plan?.renewsAt) })}</p>
            ) : (
              <p className="hint-line">
                {formatMessage(strings.allowanceRemaining, {
                  remaining: String(Math.max(0, scansLimit - scansUsed)),
                  limit: String(scansLimit),
                })}{" "}
                · {formatMessage(strings.allowanceResets, { date: fmtDate(plan?.resetsAt ?? plan?.renewsAt) })}
              </p>
            )}
          </div>
          <p className="hint-line">
            {strings.planTitle}: <strong>{planName(me)}</strong>
            {!free && plan?.renewsAt ? ` · ${formatMessage(strings.renews, { date: fmtDate(plan.renewsAt) })}` : ""}
          </p>
        </div>
        {!free && <div className="meter" role="img" aria-label={formatMessage(strings.allowanceRemaining, { remaining: String(Math.max(0, scansLimit - scansUsed)), limit: String(scansLimit) })}><i style={{ width: `${Math.max(2, 100 - (scansUsed / scansLimit) * 100)}%` }} /></div>}
        <div className="actions-row">
          <a className="link-quiet" href={portalHref}>
            {strings.manageBilling}
          </a>
          <button type="button" className="link-quiet" onClick={signOut}>
            {strings.signOut}
          </button>
        </div>
      </section>

      {free ? (
        <section className="proof upsell panel">
          <div className="upsell-copy">
            <p className="band-line">
              <strong>{strings.upsellTitle}</strong>
            </p>
            <p className="hint-line">{strings.deepScanWall}</p>
            <p className="hint-line">
              <a className="link-quiet" href={pricingHref}>
                {strings.comparePlans}
              </a>
            </p>
          </div>
          <div className="upsell-ctas">
            <a className="btn" href={checkoutMonthly} data-shipsite-checkout data-product="pro">
              {strings.proCtaMonthly}
            </a>
            <a className="btn btn-secondary" href={checkoutAnnual} data-shipsite-checkout data-product="pro-annual">
              {strings.proCtaAnnual}
            </a>
          </div>
        </section>
      ) : (
        <section className="proof panel">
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
            <button type="button" className="link-quiet" onClick={resetScan}>
              {strings.clearInput}
            </button>
            <button
              type="button"
              className="btn"
              data-jtbd-action="deep-scan"
              
              onClick={runScan}
            >
              {scanPhase === "working" ? stage : !draft.trim() ? strings.deepScanNotReady : strings.deepScanButton}
            </button>
          </div>
          <p className="privacy-note">{strings.deepScanPrivacy}</p>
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
              <ul className="paragraph-risk">
                {(report.paragraphs ?? []).map((p) => (
                  <li className="para-risk" key={p.index}>
                    <p className="band-line">
                      {formatMessage(strings.paragraphLine, { index: String(p.index), pct: String(p.pct), band: p.band.name })}
                    </p>
                    {p.preview && <p className="hint-line">“{p.preview}”</p>}
                    {p.patterns && p.patterns.length > 0 && (
                      <p className="reason">
                        {strings.flagWhy} {p.patterns.map((pt) => pt.name).join(", ")} — {p.patterns[0]?.why}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              <div className="actions-row">
                <a className="link-quiet" href={`/api/scan/reports/${report.id}/export.pdf`} download>
                  {strings.exportPdf}
                </a>
                <button type="button" className="link-quiet" onClick={() => deleteReport(report.id)}>
                  {strings.reportDelete}
                </button>
                <button type="button" className="link-quiet" onClick={resetScan}>
                  {strings.resetAction}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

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
    </div>
  );
}
