"use client";

import { useState } from "react";
import { type UiStrings } from "../../../lib/ui-strings";
import { renderInline } from "../../../lib/md-inline";

export type PlanItem = {
  label: string;
  price?: string;
  body?: string;
};

type Props = {
  strings: UiStrings;
  free: PlanItem;
  monthly: PlanItem;
  annual: PlanItem;
  checkoutMonthly: string;
  checkoutAnnual: string;
  planHref: string;
};

export function PricingPlans({ strings, free, monthly, annual, checkoutMonthly, checkoutAnnual, planHref }: Props) {
  const [annualOn, setAnnualOn] = useState(false);
  const pro = annualOn ? annual : monthly;
  const checkoutHref = annualOn ? checkoutAnnual : checkoutMonthly;
  const product = annualOn ? "pro-annual" : "pro";

  return (
    <div id="plans">
      <div className="toggle-row" role="group" aria-label="Billing period">
        <button
          type="button"
          className="toggle-btn"
          aria-pressed={!annualOn}
          onClick={() => setAnnualOn(false)}
        >
          {strings.billingMonthly}
        </button>
        <button
          type="button"
          className="toggle-btn"
          aria-pressed={annualOn}
          onClick={() => setAnnualOn(true)}
        >
          {strings.billingAnnual}
        </button>
      </div>

      <div className="tier-grid">
        <div className="tier">
          <h3>{free.label}</h3>
          <p className="price-line">
            <span className="price">{free.price ?? "$0"}</span>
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
            {strings.proPlanName}
            <span className="tier-badge">{strings.mostPopular}</span>
          </h3>
          <p className="price-line">
            <span className="price">{pro.price}</span>
            <span className="price-unit">{strings.perMonth}</span>
          </p>
          {annualOn ? (
            <>
              <p className="price-sub">
                {strings.billedYearly} · {strings.saveNote}
              </p>
              <p className="price-sub compare-note">{strings.monthlyComparison}</p>
            </>
          ) : (
            <p className="price-sub">{strings.billedMonthlyNote}</p>
          )}
          <div className="tier-body">
            <p>{renderInline(pro.body)}</p>
          </div>
          <a className="btn" href={checkoutHref} data-shipsite-checkout data-product={product}>
            {annualOn ? strings.proCtaAnnual : strings.proCtaMonthly}
          </a>
          <a
            className="btn"
            href={annualOn ? checkoutMonthly : checkoutAnnual}
            data-shipsite-checkout
            data-product={annualOn ? "pro" : "pro-annual"}
            hidden={!annualOn}
            aria-hidden={true}
            tabIndex={-1}
          >
            {annualOn ? strings.proCtaMonthly : strings.proCtaAnnual}
          </a>
        </div>
      </div>
    </div>
  );
}
