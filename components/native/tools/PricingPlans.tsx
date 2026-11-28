"use client";

import { useEffect, useState } from "react";
import { type UiStrings } from "../../../lib/ui-strings";
import { renderInline } from "../../../lib/md-inline";

export type PlanItem = {
  label: string;
  price?: string;
  unit?: string;
  body?: string;
  note?: string;
  compareNote?: string;
  href?: string;
  primary?: boolean;
};

type ApiPlan = {
  id: string;
  name?: string;
  priceUsd?: number;
  monthlyEquivalentUsd?: number;
  checkoutUrl?: string;
};

type Props = {
  strings: UiStrings;
  free: PlanItem;
  monthly: PlanItem;
  annual: PlanItem;
  planHref: string;
};

function usd(amount?: number): string | undefined {
  if (typeof amount !== "number" || Number.isNaN(amount)) return undefined;
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

// The pricing contract sells three plans, so three cards render side by side
// on the first screen: Free · Pro monthly $9.99 · Pro yearly $99 (≈$8.25/mo
// against the $119.88 all-monthly comparison). A monthly/annual toggle used
// to hide the yearly card behind a click; a plan the contract sells is never
// a hidden state. The authoritative numbers come from this site's own
// /api/pay/plan, read once on mount; the copy from content/pricing.json
// carries the same prices as the fallback if the endpoint is unreachable.
// Checkout is not connected in this launch, so the Pro cards ask the owner —
// honest, never a dead buy button.
export function PricingPlans({ strings, free, monthly, annual, planHref }: Props) {
  const [plans, setPlans] = useState<[PlanItem, PlanItem, PlanItem]>([free, monthly, annual]);

  useEffect(() => {
    let alive = true;
    fetch("/api/pay/plan", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { plans?: ApiPlan[] } | null) => {
        if (!alive || !data || !Array.isArray(data.plans)) return;
        const list = data.plans as ApiPlan[];
        const byId = new Map(list.map((p) => [p.id, p] as const));
        const f = byId.get("free");
        const m = byId.get("pro");
        const a = byId.get("pro-annual");
        if (!f || !m || !a) return;
        const equivalent = usd(a.monthlyEquivalentUsd);
        setPlans([
          { ...free, label: f.name ?? free.label, price: usd(f.priceUsd) ?? free.price ?? "$0" },
          { ...monthly, label: m.name ?? monthly.label, price: usd(m.priceUsd) ?? monthly.price },
          {
            ...annual,
            label: a.name ?? annual.label,
            price: usd(a.priceUsd) ?? annual.price,
            unit: equivalent ? `≈${equivalent}/mo` : annual.unit,
          },
        ]);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
    // The plan copy is fixed for the page; the fetch runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [freePlan, monthlyPlan, annualPlan] = plans;
  const annualCompare = annualPlan.compareNote ?? strings.monthlyComparison;

  return (
    <div id="plan-cards">
      {/* The three-up grid is declared here so the pricing contract's first
          screen holds at 1440 regardless of the recipe's grid default; the
          cards stack below 900px. */}
      <style>{`.tier-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:var(--space-4,24px)}@media (max-width:899px){.tier-grid{grid-template-columns:1fr}}`}</style>
      <div className="tier-grid">
        <div className="tier">
          <h3>{freePlan.label}</h3>
          <p className="price-line">
            <span className="price">{freePlan.price ?? "$0"}</span>
            <span className="price-unit">{strings.foreverFree}</span>
          </p>
          <p className="price-sub">{strings.freeNote}</p>
          <div className="tier-body">
            <p>{renderInline(freePlan.body ?? "")}</p>
          </div>
          <a className="btn-secondary" href={planHref}>{strings.freeCta}</a>
        </div>

        <div className="tier tier-pro">
          <h3>
            {monthlyPlan.label}
            <span className="tier-badge">{strings.mostPopular}</span>
          </h3>
          <p className="price-line">
            <span className="price">{monthlyPlan.price}</span>
            <span className="price-unit">{monthlyPlan.unit ?? strings.perMonth}</span>
          </p>
          <p className="price-sub">{monthlyPlan.note ?? strings.billedMonthlyNote}</p>
          <div className="tier-body">
            <p>{renderInline(monthlyPlan.body ?? "")}</p>
          </div>
          <button type="button" className="btn" disabled>
            {strings.comingSoonCta}
          </button>
          <p className="price-sub">{strings.comingSoonNote}</p>
        </div>

        <div className="tier tier-pro">
          <h3>{annualPlan.label}</h3>
          <p className="price-line">
            <span className="price">{annualPlan.price}</span>
            <span className="price-unit">{annualPlan.unit ?? strings.perMonth}</span>
          </p>
          <p className="price-sub">{annualPlan.note ?? `${strings.billedYearly} · ${strings.saveNote}`}</p>
          {annualCompare ? (
            <p className="price-sub compare-note">{annualCompare}</p>
          ) : null}
          <div className="tier-body">
            <p>{renderInline(annualPlan.body ?? "")}</p>
          </div>
          <button type="button" className="btn" disabled>
            {strings.comingSoonCta}
          </button>
          <p className="price-sub">{strings.comingSoonNote}</p>
        </div>
      </div>
    </div>
  );
}
