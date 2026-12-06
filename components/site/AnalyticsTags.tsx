"use client";

import { useEffect } from "react";
import { isPreviewDeployment, siteConfig } from "../../lib/site-config";

// The owner's analytics tags, loaded from lib/site-config.json's
// `analyticsTags` on the production build only — never on a preview, which
// must stay out of every measurement pipeline. The component renders nothing:
// the tags are appended to <head> in an effect, so the static export carries
// no analytics markup and a later id change in the config needs no code.
//
// Every address named here is one of the vendors the owner's tags point at:
// Googletagmanager (gtag.js and GTM), Clarity, Cloudflare Web Analytics and
// the Plausible script's own src from the config.

type AnalyticsTagConfig = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

type AnalyticsWindow = Window &
  typeof globalThis & {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  };

function appendTag(src: string, attrs: Record<string, string> = {}) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [name, value] of Object.entries(attrs)) {
    script.setAttribute(name, value);
  }
  document.head.appendChild(script);
}

export function AnalyticsTags() {
  useEffect(() => {
    if (isPreviewDeployment()) return;
    const tags = (siteConfig as { analyticsTags?: AnalyticsTagConfig | null }).analyticsTags;
    if (!tags) return;
    const w = window as AnalyticsWindow;

    if (typeof tags.ga4 === "string" && tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag() {
        w.dataLayer?.push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      appendTag(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    if (typeof tags.clarity === "string" && tags.clarity) {
      w.clarity =
        w.clarity ||
        function clarity(...args: unknown[]) {
          const stub = w.clarity as unknown as { q?: unknown[] } | undefined;
          if (!stub) return;
          stub.q = stub.q || [];
          stub.q.push(args);
        };
      appendTag(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    if (typeof tags.gtm === "string" && tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendTag(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      appendTag("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    if (tags.plausible && typeof tags.plausible.src === "string" && tags.plausible.src) {
      const attrs: Record<string, string> = {};
      if (typeof tags.plausible.domain === "string" && tags.plausible.domain) {
        attrs["data-domain"] = tags.plausible.domain;
      }
      appendTag(tags.plausible.src, attrs);
    }
  }, []);

  return null;
}
