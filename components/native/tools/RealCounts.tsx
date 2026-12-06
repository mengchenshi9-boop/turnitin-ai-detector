"use client";

import { useEffect, useState } from "react";

type Counts = { estimates: number; deepScans: number };

// The home honest-proof section. Two integers read from this site's own
// aggregate endpoint (GET /api/stats/estimates): the real number of
// completed browser estimates and deep scans, counted from the event record
// the tools beacon on completion. The section renders server-side so it
// exists in the built HTML with quiet placeholders, and the counters fill in
// on the client. If the endpoint cannot answer, the section says so — it
// never shows a made-up number.
export function RealCounts() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/stats/estimates", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { estimates?: unknown; deepScans?: unknown }) => {
        if (!alive) return;
        const estimates =
          typeof data?.estimates === "number" && Number.isFinite(data.estimates) ? data.estimates : NaN;
        const deepScans =
          typeof data?.deepScans === "number" && Number.isFinite(data.deepScans) ? data.deepScans : NaN;
        if (Number.isNaN(estimates) || Number.isNaN(deepScans)) {
          setUnavailable(true);
          return;
        }
        setCounts({ estimates, deepScans });
      })
      .catch(() => {
        if (alive) setUnavailable(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="wrap section" id="honest-proof" data-shipsite-real-counts>
      <div className="section-head">
        <h2>The count, from the source</h2>
        <p>
          Two numbers, counted from this site&rsquo;s own event record. A counter moves only when a check actually completes here — nothing estimated, nothing padded, and nothing personal: the record holds how many checks finished, never who ran them.
        </p>
      </div>
      <div
        className="counts-row"
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginTop: "8px" }}
      >
        <div className="count-box" data-real-count="estimates" data-filled={counts ? "true" : "false"}>
          <p className="score">{counts ? counts.estimates.toLocaleString("en-GB") : "…"}</p>
          <p className="hint-line">free browser estimates completed</p>
        </div>
        <div className="count-box" data-real-count="deep-scans" data-filled={counts ? "true" : "false"}>
          <p className="score">{counts ? counts.deepScans.toLocaleString("en-GB") : "…"}</p>
          <p className="hint-line">deep scans completed</p>
        </div>
      </div>
      {unavailable ? (
        <p className="hint-line" role="status">
          The counter is temporarily unavailable — the tools themselves still run.
        </p>
      ) : null}
    </div>
  );
}
