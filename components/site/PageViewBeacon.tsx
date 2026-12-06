"use client";

import { useEffect } from "react";

// Fires one page_view event per mounted page. entrance is true when this tab
// just entered the site (first page_view of the tab) or when the visitor
// arrived from another host — exactly the cases a "first screen" review
// means. Same-origin navigation afterwards marks entrance false.
export function PageViewBeacon() {
  useEffect(() => {
    try {
      let external = false;
      try {
        external = !!document.referrer && new URL(document.referrer).host !== window.location.host;
      } catch {
        external = false;
      }
      const key = "shipsite-entrance";
      const firstInTab = !window.sessionStorage.getItem(key);
      const entrance = firstInTab || external;
      const body = JSON.stringify({
        name: "page_view",
        path: window.location.pathname,
        props: { entrance },
      });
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
      if (firstInTab) window.sessionStorage.setItem(key, "1");
    } catch {
      // analytics must never break the page
    }
  }, []);
  return null;
}
