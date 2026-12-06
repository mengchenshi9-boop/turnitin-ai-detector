"use client";

import { useEffect } from "react";
import { siteConfig } from "../../lib/site-config";

type TagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

// The owner's analytics tags, read from lib/site-config.json (key
// analyticsTags), are loaded on the production build only — a preview never
// counts a visit. The component renders nothing: one effect appends each
// vendor's script with document.createElement("script") to document.head,
// and every bootstrap (the dataLayer and gtag queue, the clarity queue) is
// ordinary code here, never script text. A platform whose key the config
// does not hold is simply not loaded.
export function Analytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags as Record<string, unknown> | undefined;
    if (!tags) return;

    const script = (src: string, attrs: Record<string, string> = {}) => {
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      for (const [key, value] of Object.entries(attrs)) {
        el.setAttribute(key, value);
      }
      document.head.appendChild(el);
    };

    // GA4: the gtag queue as ordinary code, then its loader.
    if (typeof tags.ga4 === "string" && tags.ga4) {
      const w = window as TagWindow;
      w.dataLayer = w.dataLayer || [];
      const gtag = (...args: unknown[]) => {
        w.dataLayer!.push(args);
      };
      w.gtag = gtag;
      gtag("js", new Date());
      gtag("config", tags.ga4);
      script(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    // Google Tag Manager: the gtm.start event, then its loader.
    if (typeof tags.gtm === "string" && tags.gtm) {
      const w = window as TagWindow;
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      script(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    // Plausible: its script with the site's data-domain.
    const plausible = tags.plausible as { src?: unknown; domain?: unknown } | undefined;
    if (
      plausible &&
      typeof plausible.src === "string" &&
      typeof plausible.domain === "string"
    ) {
      script(plausible.src, { "data-domain": plausible.domain });
    }

    // Microsoft Clarity: the clarity queue as ordinary code, then its tag.
    if (typeof tags.clarity === "string" && tags.clarity) {
      const w = window as TagWindow;
      type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };
      const clarity: ClarityFn = ((...args: unknown[]) => {
        clarity.q = clarity.q || [];
        clarity.q.push(args);
      }) as ClarityFn;
      w.clarity = clarity;
      script(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    // Cloudflare Web Analytics: the beacon with the owner's token.
    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      script("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }
  }, []);

  return null;
}
