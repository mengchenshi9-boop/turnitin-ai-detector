"use client";

// The home page's tool: the free on-device AI score estimate (plan tool id
// on-device-ai-estimate). It computes in the visitor's browser from their own
// text — lib/ai-estimate-core.mjs is the engine, shared with the Worker's deep
// scan so the two surfaces can never drift. DOM contract the plan states: the
// section carries data-capability + data-operation, the textarea carries
// data-tool-input, the primary action is a .capability-actions button (also
// marked data-jtbd-action), the result lands in ONE data-tool-output element,
// and the section's data-state moves idle → working → success | error. Errors
// render next to the control that caused them (owner, 2026-12-02: the old
// error lived bottom-left and was missed). The empty-input primary keeps its
// colour at a muted solid fill with aria-disabled and a label naming what is
// missing (owner decision; the press still lands and answers honestly).

import { useEffect, useMemo, useRef, useState } from "react";
import {
  countWords,
  estimateText,
  splitSentences,
  WORD_LIMIT,
} from "../../../lib/ai-estimate-core.mjs";
import { attemptId, track } from "../../../lib/shipsite-events";
import { formatMessage, formatNumber } from "../../../lib/ui-strings";
import type { UiStrings } from "../../../lib/ui-strings";

type Estimate = ReturnType<typeof estimateText>;
type ScoredSentence = { text: string; risk: number; words: number; patterns: { name: string; why: string }[] };

// Real, credited sample inputs (P18): the human sample is the public-domain
// opening of O. Henry's "The Gift of the Magi" (labelled as such); the AI
// sample is a short illustrative blurb written for this site, in the even,
// formulaic style detectors flag.
const HUMAN_SAMPLE =
  "One dollar and eighty-seven cents. That was all. And sixty cents of it was in pennies. Pennies saved one and two at a time by bulldozing the grocer and the vegetable man and the butcher until one's cheeks burned with the silent imputation of parsimony that such close dealing implied. Three times Della counted it. One dollar and eighty-seven cents. And the next day would be Christmas. There was clearly nothing to do but flop down on the shabby little couch and howl. So Della did it. Which instigates the moral reflection that life is made up of sobs, sniffles and smiles, with sniffles predominating.";

const AI_SAMPLE =
  "In today's rapidly evolving educational landscape, it is essential for institutions to leverage comprehensive frameworks that address the multifaceted challenges of modern learning environments. Furthermore, organizations must streamline operations to unlock unprecedented value in an increasingly competitive academic world. In conclusion, this holistic approach plays a pivotal role in fostering sustainable growth across the broader educational ecosystem.";

const RISK_MARK = 45;

// The free tier's real monthly allowance (pricing contract: 40 checks a
// month, mon-impl-5: the count really takes effect). It is counted in the
// visitor's browser because the free check has no account; the 41st check is
// refused with its reason, beside the control (D08: a plan's own limit may
// stop work, saying why). The paid plans raise this when the owner connects
// payments — the site launches free first (owner-accounts.md).
const FREE_CHECKS_PER_MONTH = 40;
const FREE_USAGE_KEY = "tai-free-checks-v1";

const monthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const readFreeUsage = (): number => {
  try {
    const raw = window.localStorage.getItem(FREE_USAGE_KEY);
    if (!raw) return 0;
    const saved = JSON.parse(raw) as { m?: string; n?: number };
    return saved.m === monthKey() && typeof saved.n === "number" ? saved.n : 0;
  } catch {
    return 0;
  }
};

const saveFreeUsage = (n: number) => {
  try {
    window.localStorage.setItem(FREE_USAGE_KEY, JSON.stringify({ m: monthKey(), n }));
  } catch {
    // Private mode: the count just does not persist across visits.
  }
};

export default function BrowserAiEstimate({
  strings: t,
  language = "en",
  noPro = false,
}: {
  strings: UiStrings;
  language?: string;
  /** Pages that sell nothing (no prices on the page) omit the deep-scan link. */
  noPro?: boolean;
}) {
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "working" | "success" | "error">("idle");
  const [result, setResult] = useState<Estimate | null>(null);
  const [error, setError] = useState<"empty" | "too-short" | "over-limit" | "quota" | "runtime" | null>(null);
  const [stage, setStage] = useState(0);
  const [flagsOpen, setFlagsOpen] = useState(true);
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const [freeUsed, setFreeUsed] = useState(0);
  const timers = useRef<number[]>([]);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    setFreeUsed(readFreeUsage());
    return () => {
      for (const id of timers.current) window.clearTimeout(id);
      timers.current = [];
    };
  }, []);

  const words = useMemo(() => (text ? countWords(text) : 0), [text]);
  const ready = words > 0;

  const clearTimers = () => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  };

  const analyze = (source: string) => {
    clearTimers();
    setCopied("");
    const w = countWords(source);
    if (w === 0) {
      setError("empty");
      setResult(null);
      setState("error");
      return;
    }
    if (w > WORD_LIMIT) {
      setError("over-limit");
      setResult(null);
      setState("error");
      return;
    }
    if (w < 25 || splitSentences(source).length < 2) {
      // Too little text to score at all — the honest refusal (the tool-spec
      // too-short case); anything above this gets an estimate, with a
      // looseness warning under RELIABLE_FROM_WORDS words.
      setError("too-short");
      setResult(null);
      setState("error");
      return;
    }
    // The free tier's monthly count, really in effect: the 41st check of the
    // month is refused with its reason, beside the control.
    if (freeUsed >= FREE_CHECKS_PER_MONTH) {
      setError("quota");
      setResult(null);
      setState("error");
      return;
    }
    setError(null);
    setStage(0);
    setState("working");
    const attempt = attemptId();
    const finish = () => {
      try {
        const est = estimateText(source);
        setResult(est);
        setState("success");
        // The conversion funnel's real steps (orq_r1xdolih1y): the visitor
        // used the tool, then the result was shown. One row each, on a real
        // completed run — never a claimed purchase (that stays server-side).
        track("used_tool", { tool: "browser-ai-estimate", attempt_id: attempt });
        // One backend record per completed estimate (P28): no text, only the
        // counters — this is what the home page's real count reports.
        track("tool_use", {
          tool: "browser-ai-estimate",
          attempt_id: attempt,
          words: est.words,
          pct: est.pct,
          band: est.band.key,
        });
        track("got_result", {
          tool: "browser-ai-estimate",
          attempt_id: attempt,
          pct: est.pct,
          band: est.band.key,
        });
        // One completed check = one of the month's 40 free ones.
        setFreeUsed((n) => {
          const next = n + 1;
          saveFreeUsage(next);
          return next;
        });
      } catch {
        setError("runtime");
        setState("error");
      }
    };
    if (reduced.current) {
      finish();
      return;
    }
    timers.current.push(
      window.setTimeout(() => setStage(1), 350),
      window.setTimeout(finish, 850),
    );
  };

  const onPrimary = () => analyze(text);

  // Sample interactions stay separate from customer actions: an example never
  // overwrites the visitor's draft and never spends one of the month's free
  // checks — it shows what the tool produces on a credited sample, in place.
  // The sample control comes with a visible output from the first paint: the
  // AI sample is scored eagerly, so a visitor can verify what the tool
  // produces before clicking anything. estimateText is a pure, deterministic
  // function of its input (lib/ai-estimate-core.mjs), so the same result
  // renders on the server and on hydration.
  const [example, setExample] = useState<{ label: string; est: Estimate } | null>(() => {
    try {
      return { label: t.sampleAiLabel, est: estimateText(AI_SAMPLE) };
    } catch {
      return null;
    }
  });
  const tryExample = (sample: string, label: string) => {
    try {
      setExample({ label, est: estimateText(sample) });
    } catch {
      setExample(null);
    }
  };

  const clear = () => {
    clearTimers();
    setText("");
    setResult(null);
    setError(null);
    setCopied("");
    setState("idle");
  };

  const copyReport = async () => {
    if (!result) return;
    const line =
      `AI score estimate: ${result.pct}% — ${result.band.name}. ` +
      `${result.words} words, ${result.sentenceCount} sentences; ` +
      `${result.flagged.length} sentence${result.flagged.length === 1 ? "" : "s"} flagged as likely AI-written. ` +
      `${t.scoreDisclaimer}`;
    try {
      await navigator.clipboard.writeText(line);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    timers.current.push(window.setTimeout(() => setCopied(""), 3000));
  };

  const errorMessage =
    error === "empty"
      ? t.errorNoWords
      : error === "too-short"
        ? t.errorTooShort
        : error === "over-limit"
          ? t.errorTooLarge
          : error === "quota"
            ? formatMessage(t.quotaExhausted, { total: formatNumber(FREE_CHECKS_PER_MONTH, language) })
            : error === "runtime"
              ? t.errorGeneric
              : "";

  const bandWord = (key: string) => (key === "high" ? t.bandHigh : key === "medium" ? t.bandMedium : t.bandLow);

  return (
    <section
      id="tool"
      className="ss-tool tool-card"
      data-capability="on-device-ai-estimate"
      data-operation="tool-spec"
      data-state={state}
      data-task-reason={state === "error" ? error : undefined}
      aria-label={t.toolRegionLabel}
    >
      <div className="tool-head">
        <div className="tool-label">
          <label htmlFor="ai-source">{t.pasteLabel}</label>
          <p className="tool-hint" id="ai-source-hint">
            {t.hintLine}
          </p>
        </div>
        <div className="tool-tools">
          {words > 0 ? (
            <output className="tool-count" htmlFor="ai-source">
              {formatMessage(t.wordCount, { n: formatNumber(words, language) })}
            </output>
          ) : null}
          {text ? (
            <button type="button" className="ss-link" onClick={clear}>
              {t.clearLabel}
            </button>
          ) : null}
        </div>
      </div>
      <textarea
        id="ai-source"
        data-tool-input="source"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (state === "error") {
            setError(null);
            setState("idle");
          }
        }}
        placeholder={t.placeholder}
        rows={3}
        spellCheck={false}
        aria-describedby="ai-source-hint"
      />
      <div className="capability-actions ss-action">
        <button
          type="button"
          className="ss-primary analyze-btn"
          data-jtbd-action="estimate"
          data-ready={ready ? "true" : "false"}
          aria-disabled={!ready || state === "working" ? true : undefined}
          aria-busy={state === "working" || undefined}
          onClick={onPrimary}
        >
          {state === "working" ? t.primaryWorking : ready ? t.primaryReady : t.primaryNotReady}
        </button>
      </div>
      {state === "working" ? (
        <div className="tool-progress">
          <p className="tool-stage" aria-live="polite">
            {stage === 0 ? t.stageReading : t.stageScoring}
          </p>
          <div
            className="ss-progressbar"
            role="progressbar"
            aria-label={t.progressLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={stage === 0 ? 35 : 75}
          >
            <div className="ss-progressbar-fill" data-stage={stage} style={{ width: stage === 0 ? "35%" : "75%" }} />
          </div>
        </div>
      ) : null}
      <div className="tool-result" data-tool-output>
        {state === "error" && errorMessage ? (
          <p className="ss-error" role="alert">
            {errorMessage}
          </p>
        ) : null}
        {state === "error" && error === "over-limit" ? (
          <p className="tool-plans-link">
            <a className="ss-link" href="/pricing/">
              {t.overLimitPlansLink}
            </a>
          </p>
        ) : null}
        {state === "error" && error === "quota" ? (
          <p className="tool-plans-link">
            <a className="ss-link" href="/pricing/">
              {t.quotaPlansLink}
            </a>
          </p>
        ) : null}
        {state === "success" && result ? (
          <div className="result-panel">
            <div className="score-head">
              <p className="score-num">
                <mark className="score-swipe">
                  {formatNumber(result.pct, language)}%
                </mark>
              </p>
              <div className="score-side">
                <p className="result-label">{t.resultLabel}</p>
                <p className="score-band" data-band={result.band.key}>
                  {bandWord(result.band.key)}
                </p>
                <p className="score-meta">
                  {formatMessage(t.wordCount, { n: formatNumber(result.words, language) })} ·{" "}
                  {formatNumber(result.sentenceCount, language)} {t.sentencesUnit}
                </p>
                {result.short ? <p className="score-note">{t.shortNote}</p> : null}
                <p className="score-disclaimer">{t.scoreDisclaimer}</p>
              </div>
            </div>
            <p className="marked-text" data-testid="marked-text">
              {(result.all as ScoredSentence[]).map((s, i) =>
                s.risk >= RISK_MARK ? (
                  <mark key={i} data-level={s.risk >= 70 ? "high" : "mid"} title={s.patterns[0]?.why}>
                    {s.text}{" "}
                  </mark>
                ) : (
                  <span key={i}>{s.text}{" "}</span>
                ),
              )}
            </p>
            <p className="marked-legend">{t.legend}</p>
            <div className="flagged-block">
              <h3 className="flagged-title">{t.flaggedTitle}</h3>
              {flagsOpen && result.flagged.length > 0 ? (
                <>
                  <ul className="flagged-list">
                    {(result.flagged as ScoredSentence[]).map((s, i) => (
                      <li key={i}>
                        <p className="flagged-sentence">“{s.text}”</p>
                        {s.patterns.length > 0 ? (
                          <ul className="pattern-list">
                            {s.patterns.slice(0, 3).map((p, j) => (
                              <li key={j}>
                                <strong>{p.name}</strong> — {p.why}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="ss-link" onClick={() => setFlagsOpen(false)}>
                    {t.dismissFlagged}
                  </button>
                </>
              ) : flagsOpen && result.flagged.length === 0 ? (
                <p className="flagged-none">{t.flaggedNone}</p>
              ) : (
                <>
                  <p className="visually-hidden" aria-live="polite">
                    {t.dismissedFlagged}
                  </p>
                  <button type="button" className="ss-link" onClick={() => setFlagsOpen(true)}>
                    {t.showFlagged}
                  </button>
                </>
              )}
            </div>
            <div className="score-actions">
              <button type="button" className="ss-secondary copy-btn" onClick={copyReport} data-shipsite-export="report">
                {t.copyReport}
              </button>
              <p className="copy-status" role="status" aria-live="polite">
                {copied === "ok" ? t.copied : copied === "fail" ? t.copyFailed : ""}
              </p>
            </div>
          </div>
        ) : null}
        {state === "success" && result ? (
          <p className="score-quota">
            {formatMessage(t.quotaLine, {
              used: formatNumber(Math.min(freeUsed, FREE_CHECKS_PER_MONTH), language),
              total: formatNumber(FREE_CHECKS_PER_MONTH, language),
            })}
          </p>
        ) : null}
      </div>
      <div className="tool-foot">
        <p className="tool-note">{t.toolNote}</p>
        <div className="tool-samples" role="group" aria-label={t.samplesLabel}>
          <span className="samples-label">{t.samplesLabel}</span>
          <button type="button" className="ss-link" data-shipsite-example onClick={() => tryExample(HUMAN_SAMPLE, t.sampleHumanLabel)}>
            {t.sampleHumanLabel}
          </button>
          <button type="button" className="ss-link" data-shipsite-example onClick={() => tryExample(AI_SAMPLE, t.sampleAiLabel)}>
            {t.sampleAiLabel}
          </button>
          <span className="samples-credit" data-shipsite-example-credit>
            {t.samplesCredit}
          </span>
          {example ? (
            <p className="example-result" data-tool-example-output role="status">
              <strong>{example.label}</strong> — {formatNumber(example.est.pct, language)}% · {bandWord(example.est.band.key)} ·{" "}
              {formatMessage(t.wordCount, { n: formatNumber(example.est.words, language) })}
              <span className="example-note">{t.exampleResultNote}</span>
            </p>
          ) : null}
        </div>
        {noPro ? null : (
          <a className="ss-link deep-scan-link" href="/pricing/">
            {t.tryDeepScan}
          </a>
        )}
      </div>
    </section>
  );
}
