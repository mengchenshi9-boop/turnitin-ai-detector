"use client";
// The pricing page's real proof (owner request orq_r1xno77g1i): the true
// number of checks completed in the past 7 days, counted server-side from
// the site's own event record (/api/stats/estimates — the same D1 count the
// home page renders). It renders the true number, or the honest zero line;
// while loading, or if the endpoint is unreachable, it renders nothing —
// never a made-up figure.
import { useEffect, useState } from "react";
import { formatMessage, formatNumber } from "../../../lib/ui-strings";
import type { UiStrings } from "../../../lib/ui-strings";

export default function SevenDayCount({ strings: t, language = "en" }: { strings: UiStrings; language?: string }) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/stats/estimates", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { last7days?: number } | null) => {
        if (alive && d && typeof d.last7days === "number") setN(d.last7days);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (n === null) return null;
  const line =
    n === 0
      ? t.checks7dZero
      : n === 1
        ? t.checks7dOne
        : formatMessage(t.checks7d, { n: formatNumber(n, language) });
  return (
    <p className="ss-count" data-testid="checks-7d">
      {line}
    </p>
  );
}
