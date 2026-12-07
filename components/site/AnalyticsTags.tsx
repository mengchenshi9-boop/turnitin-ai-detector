"use client";

// The owner's analytics tags, read live from lib/site-config.json
// (siteConfig.analyticsTags) so an id change needs no code change. Renders
// nothing; the scripts are appended to document.head in a client effect, and
// only on the production build — a preview never loads analytics.
//
// Every URL written below is one of the five vendors' own endpoints:
// googletagmanager.com (GA4 + GTM), clarity.ms, the Cloudflare beacon, and
// whatever src the owner's config names for Plausible.

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

function appendScript(src: string, attrs: Record<string, string> = {}, defer = false) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  if (defer) script.defer = true;
  for (const [name, value] of Object.entries(attrs)) {
    script.setAttribute(name, value);
  }
  document.head.appendChild(script);
}

export default function AnalyticsTags() {
  useEffect(() => {
    // Production build only: a preview deployment must stay out of the
    // owners' analytics entirely.
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;

    const tags = siteConfig.analyticsTags;
    if (!tags) return;

    // Google Analytics 4 (gtag.js).
    if (tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    // Microsoft Clarity.
    if (tags.clarity) {
      window.clarity =
        window.clarity ||
        function clarity() {
          // eslint-disable-next-line prefer-rest-params
          (window.clarity!.q = window.clarity!.q || []).push(arguments);
        };
      appendScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    // Google Tag Manager.
    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    // Cloudflare Web Analytics.
    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible (self-hosted or cloud; src and domain come from the config).
    if (tags.plausible?.src) {
      const attrs: Record<string, string> = {};
      if (tags.plausible.domain) attrs["data-domain"] = tags.plausible.domain;
      appendScript(tags.plausible.src, attrs, true);
    }
  }, []);

  return null;
}
