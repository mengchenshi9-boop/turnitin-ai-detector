"use client";

// The pricing funnel's first event: the pricing page's prices are on screen.
// Fired once per page load; the site's event kit gates it on privacy signal
// and automated traffic, as it does every other event.
import { useEffect } from "react";
import { track } from "../../../lib/shipsite-events";

export default function PriceView() {
  useEffect(() => {
    track("price_view", { page: "pricing" });
  }, []);
  return null;
}
