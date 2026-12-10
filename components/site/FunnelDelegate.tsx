"use client";

import { useEffect } from "react";
import { track } from "../../lib/track-client";
import { installShipsiteFunnel } from "../../lib/shipsite-funnel";

// Installs the selling funnel's one delegate beside the site's event helper:
// it reports paywall_shown for every marked upgrade card that becomes
// visible and cta_click for every marked CTA (plan owner-accounts.md,
// "The selling funnel"). Renders nothing.
export function FunnelDelegate() {
  useEffect(() => {
    try {
      installShipsiteFunnel(track);
    } catch {
      // analytics must never break the page
    }
  }, []);
  return null;
}
