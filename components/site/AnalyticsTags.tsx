"use client";

// The owner's analytics tags, loaded from lib/site-config.json's
// analyticsTags — the one place the ids live, kept current by Shipsite, so a
// later id change needs no code edit. The ids are public identifiers (no
// secret), the component renders nothing: in a useEffect it reads
// siteConfig.analyticsTags and appends each vendor's tag to document.head
// with document.createElement("script"), each only when its key is present.
// Production build only (NEXT_PUBLIC_BUILD_ENV=production); a preview never
// loads analytics. Script hosts are allowed in the enforced script-src by
// scripts/generate-csp-manifest.mjs (scripts/csp-script-hosts.mjs).
//
// Every address named below is one of the vendor bootstrap URLs; the Plausible
// src comes from the config, never written here.

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

function appendScript(src: string, attrs: Record<string, string> = {}) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [name, value] of Object.entries(attrs)) {
    script.setAttribute(name, value);
  }
  document.head.appendChild(script);
}

export default function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;

    const tags = (siteConfig as { analyticsTags?: AnalyticsTags }).analyticsTags;
    if (!tags) return;

    // Google Analytics 4 (gtag.js)
    const ga4 = tags.ga4;
    if (typeof ga4 === "string" && ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer!.push(arguments as unknown);
      };
      window.gtag("js", new Date());
      window.gtag("config", ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
    }

    // Microsoft Clarity
    const clarity = tags.clarity;
    if (typeof clarity === "string" && clarity) {
      window.clarity =
        window.clarity ||
        function (...args: unknown[]) {
          (window.clarity!.q = window.clarity!.q || []).push(args);
        };
      appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
    }

    // Google Tag Manager
    const gtm = tags.gtm;
    if (typeof gtm === "string" && gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }

    // Cloudflare Web Analytics
    const cloudflare = tags.cloudflare;
    if (typeof cloudflare === "string" && cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: cloudflare }),
      });
    }

    // Plausible — src and domain from the config
    const plausible = tags.plausible;
    if (plausible && typeof plausible.src === "string" && plausible.src) {
      appendScript(plausible.src, {
        defer: "defer",
        "data-domain":
          typeof plausible.domain === "string" ? plausible.domain : "",
      });
    }
  }, []);

  return null;
}
