"use client";

// The site's one browser event helper for code that has no event of its own:
// it posts {name, path, props} to /api/_site/events exactly the way
// PageViewBeacon does. The Worker refuses the payment events
// (checkout_started, checkout_completed, purchase, refund) — those are
// written by the Worker's own pay code only.
//
// Measurement mode is aggregate: nothing is kept in the browser to measure.
// The paywall_shown dedup below is therefore in memory for this page load
// only — never a cookie, sessionStorage or localStorage.

type EventProps = Record<string, unknown>;

// paywall_shown fires once per surface per page load: the same surface
// (path + moment + offer) is not reported again when the visitor dismisses
// and re-reveals the card, and two different surfaces each report once.
const paywallsShown = new Set<string>();

export function track(name: string, props?: EventProps): void {
  try {
    if (name === "paywall_shown") {
      const moment = typeof props?.moment === "string" ? props.moment : "";
      const offer = typeof props?.offer_id === "string" ? props.offer_id : "";
      const key = `${window.location.pathname}|${moment}|${offer}`;
      if (paywallsShown.has(key)) return;
      paywallsShown.add(key);
    }
    const body = JSON.stringify({ name, path: window.location.pathname, props: props ?? {} });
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
    // analytics must never break the page
  }
}
