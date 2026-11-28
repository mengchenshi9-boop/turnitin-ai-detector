"use client";

import { useEffect, useState } from "react";

// The honest-proof strip's live half: the real completed counts from this
// site's own event record (GET /api/stats/estimates — integers only). While
// the fetch is in flight the strip shows no number at all, and a failed or
// unshaped answer keeps it that way: it never invents a figure.
export function RealCounts({ estimatesLabel, scansLabel }: { estimatesLabel: string; scansLabel: string }) {
  const [counts, setCounts] = useState<{ estimates: number; deepScans: number } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/stats/estimates", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { estimates?: unknown; deepScans?: unknown } | null) => {
        if (!alive || !d) return;
        if (typeof d.estimates === "number" && typeof d.deepScans === "number") {
          setCounts({ estimates: d.estimates, deepScans: d.deepScans });
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  return (
    <dl className="proof-counts">
      <div className="proof-count">
        <dt>{estimatesLabel}</dt>
        <dd>{counts ? counts.estimates.toLocaleString("en-GB") : "—"}</dd>
      </div>
      <div className="proof-count">
        <dt>{scansLabel}</dt>
        <dd>{counts ? counts.deepScans.toLocaleString("en-GB") : "—"}</dd>
      </div>
    </dl>
  );
}
