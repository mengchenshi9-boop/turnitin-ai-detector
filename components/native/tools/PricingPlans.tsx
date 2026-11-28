"use client";

import { useEffect, useState } from "react";
import { type UiStrings, formatPrice } from "../../../lib/ui-strings";
import { renderInline } from "../../../lib/md-inline";

export type PlanItem = {
  label: string;
  price?: string;
  body?: string;
};

type LivePlans = {
  monthlyUsd?: number;
  annualUsd?: number;
  annualMonthlyUsd?: number;
};

type Props = {
  strings: UiStrings;
  free: PlanItem;
  monthly: PlanItem;
  annual: PlanItem;
  planHref: string;
};

// The contract's figures as the page first paints them; GET /api/pay/plan
// replaces them with the site's live price list the moment it answers. No
// spinner, no retry loop — a failed fetch just keeps these numbers.
const FALLBACK: LivePlans = { monthlyUsd: 9.99, annualUsd: 99, annualMonthlyUsd: 8.25 };

function usd(amount: number | undefined, fallback: number): string {
  return formatPrice(typeof amount === "number" ? amount : fallback, "USD", "en");
}

/** Free / Pro monthly / Pro yearly, side by side, fed by /api/pay/plan.
 *  Free-first launch: nothing to buy today, so each Pro card points at the
 *  contact page and says so — no checkout control, no /api/pay link. */
export function PricingPlans({ strings, free, monthly, annual, planHref }: Props) {
  const [live, setLive] = useState<LivePlans>(FALLBACK);

  useEffect(() => {
    let alive = true;
    fetch("/api/pay/plan", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (d: { plans?: Array<{ id?: string; priceUsd?: number; monthlyEquivalentUsd?: number }> } | null) => {
          if (!alive || !d || !Array.isArray(d.plans)) return;
          const pro = d.plans.find((p) => p?.id === "pro");
          const year = d.plans.find((p) => p?.id === "pro-annual");
          setLive({
            monthlyUsd: typeof pro?.priceUsd === "number" ? pro.priceUsd : FALLBACK.monthlyUsd,
            annualUsd: typeof year?.priceUsd === "number" ? year.priceUsd : FALLBACK.annualUsd,
            annualMonthlyUsd:
              typeof year?.monthlyEquivalentUsd === "number" ? year.monthlyEquivalentUsd : FALLBACK.annualMonthlyUsd,
          });
        },
      )
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div id="plans">
      <div className="tier-grid tiers-3">
        <div className="tier">
          <h3>{free.label}</h3>
          <p className="price-line">
            <span className="price">$0</span>
            <span className="price-unit">{strings.foreverFree}</span>
          </p>
          <p className="price-sub">{strings.freeNote}</p>
          <div className="tier-body">
            <p>{renderInline(free.body)}</p>
          </div>
          <a className="btn-secondary" href={planHref}>{strings.freeCta}</a>
        </div>

        <div className="tier tier-pro">
          <h3>
            {strings.proPlanName} <span className="tier-badge">{strings.mostPopular}</span>
          </h3>
          <p className="price-line">
            <span className="price">{usd(live.monthlyUsd, 9.99)}</span>
            <span className="price-unit">{strings.perMonth}</span>
          </p>
          <p className="price-sub">{strings.billedMonthlyNote}</p>
          <div className="tier-body">
            <p>{renderInline(monthly.body)}</p>
          </div>
          <a className="btn" href="/contact/">{strings.askAboutPro}</a>
          <p className="price-sub">{strings.comingSoonNote}</p>
        </div>

        <div className="tier tier-pro">
          <h3>{annual.label}</h3>
          <p className="price-line">
            <span className="price">{usd(live.annualMonthlyUsd, 8.25)}</span>
            <span className="price-unit">{strings.perMonth}</span>
          </p>
          <p className="price-sub">
            {strings.billedYearly} · {strings.saveNote}
          </p>
          <p className="price-sub compare-note">{strings.monthlyComparison}</p>
          <div className="tier-body">
            <p>{renderInline(annual.body)}</p>
          </div>
          <a className="btn" href="/contact/">{strings.askAboutPro}</a>
          <p className="price-sub">{strings.comingSoonNote}</p>
        </div>
      </div>
    </div>
  );
}
