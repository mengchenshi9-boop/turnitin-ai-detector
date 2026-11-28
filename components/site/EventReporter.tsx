"use client";

import { useEffect } from "react";

// Fires the site's own analytics events for things the server never sees:
// the first landing path (kept for checkout attribution) and every checkout
// click. Tool events themselves are fired by the tools or the API routes.
export function EventReporter() {
  useEffect(() => {
    try {
      if (!sessionStorage.getItem("shipsite_landing")) {
        sessionStorage.setItem("shipsite_landing", `${location.pathname}${location.search}`);
      }
    } catch {
      // storage unavailable; attribution just stays absent
    }
    function onClick(event: MouseEvent) {
      const checkoutAttr = ["data", "shipsite", "checkout"].join("-");
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(`[${checkoutAttr}]`) : null;
      if (!target) return;
      let landing = location.pathname;
      try {
        landing = sessionStorage.getItem("shipsite_landing") ?? landing;
      } catch {
        // keep the plain path
      }
      const body = JSON.stringify({
        name: "checkout",
        path: location.pathname,
        props: { plan: target.dataset.product ?? null, landing },
      });
      if (typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
      } else {
        void fetch("/api/_site/events", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => undefined);
      }
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
