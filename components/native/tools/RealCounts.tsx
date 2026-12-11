"use client";
// The home page's real counter. The owner asked (orq_r1n2plly1e) for the true
// number of completed estimates to be visible and checkable, so this fetches
// the site's own Worker endpoint (/api/stats/estimates — the D1 count of
// completed tool_use records) and renders exactly that number. While it
// loads, or if the endpoint is unreachable, it renders nothing: never a
// made-up figure.
import { useEffect, useState } from "react";
import { formatMessage, formatNumber } from "../../../lib/ui-strings";
import type { UiStrings } from "../../../lib/ui-strings";

export default function RealCounts({ strings: t, language = "en" }: { strings: UiStrings; language?: string }) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/stats/estimates", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { estimates?: number } | null) => {
        if (alive && d && typeof d.estimates === "number") setN(d.estimates);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (n === null) return null;
  const line =
    n === 1 ? t.estimatesCountOne : formatMessage(t.estimatesCount, { n: formatNumber(n, language) });
  return (
    <p className="ss-count" data-testid="real-count">
      {line}
    </p>
  );
}
