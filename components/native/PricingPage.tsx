// The pricing page (/pricing/): the conventional, scannable pricing page.
// Five tier cards straight from the pricing contract (Free, Pro, Pro yearly,
// Scholar, Scholar yearly), then the side-by-side comparison table, the FAQ
// and the closing that ends back at the free check.
//
// Free-first launch (owner-accounts.md; done-criteria "launches free first"):
// the owner has not connected a payment platform, so nothing here offers
// checkout — each paid card states its price and entitlements with a
// "coming soon" note and the way to ask. The per-tier checkout links come
// back with the platform change that turns payments on (backend/pay.mjs's
// checkout is already wired for that day).

import { Fragment } from "react";
import { Section, Closing } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import PriceView from "./tools/PriceView";
import SevenDayCount from "./tools/SevenDayCount";
import {
  PageHero,
  Prose,
  DataTable,
  FaqList,
  renderBody,
  type DocContent,
} from "./doc";

type PricingContent = DocContent;

// The pricing contract's five tiers, in the card order the page shows them.
const TIERS: { id: string; price: string; per: "month" | "year" }[] = [
  { id: "free", price: "$0", per: "month" },
  { id: "pro", price: "$9.99", per: "month" },
  { id: "pro-annual", price: "$99", per: "year" },
  { id: "scholar", price: "$19.99", per: "month" },
  { id: "scholar-annual", price: "$199", per: "year" },
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// "2026-12-13" → "December 13, 2026". Formatted from the string's own
// parts so the static build shows the same date in every timezone.
function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? `${MONTHS[m - 1]} ${d}, ${y}` : iso;
}

export function PricingPage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as PricingContent;
  const plansSec = c.sections.find((s) => s.id === "plans");
  const updated = (route as { lastModified?: string }).lastModified;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />
        {/* The strategy commits show_last_updated: the date the plans were
            last reviewed, as a real <time> element. */}
        {updated ? (
          <p className="table-note plans-updated">
            Plans last updated <time dateTime={updated}>{formatDate(updated)}</time>
          </p>
        ) : null}
        <PriceView />

        {c.sections.map((sec) => {
          switch (sec.id) {
            case "plans":
              return plansSec ? (
                <Section key={sec.id} id={plansSec.id} title={plansSec.title} lead={plansSec.body}>
                  <div className="tier-grid">
                    {TIERS.map((tier, i) => {
                      const item = plansSec?.items?.[i];
                      const featured = tier.id === "pro";
                      return (
                        <article key={tier.id} className={featured ? "tier tier-featured" : "tier"}>
                          {featured ? <p className="tier-badge">{t.tierBadgeRecommended}</p> : null}
                          <h3 className="tier-name">{item?.title ?? tier.id}</h3>
                          <p className="price">
                            {tier.price}
                            <span className="price-per">
                              {tier.per === "month" ? t.tierPerMonth : t.tierPerYear}
                            </span>
                          </p>
                          <div className="tier-body">
                            {item ? renderBody(item.body, `tier-${tier.id}`) : null}
                          </div>
                          {tier.id === "free" ? (
                            <a className="ss-cta-quiet tier-cta" href="/#tool">
                              {t.tierFreeCta}
                            </a>
                          ) : (
                            <div className="tier-soon">
                              <p className="soon-pill">{t.tierComingSoon}</p>
                              {/* Each paid card's CTA leads with the entry
                                  price — never a price-less label
                                  (orq_r1y7nelee7); checkout comes back with
                                  the platform change that turns payments on. */}
                              <a className="ss-cta-quiet tier-cta" href="/contact/">
                                {tier.id === "pro"
                                  ? t.tierAskPro
                                  : tier.id === "pro-annual"
                                    ? t.tierAskProYearly
                                    : tier.id === "scholar"
                                      ? t.tierAskScholar
                                      : t.tierAskScholarYearly}
                              </a>
                              {/* Refund and cancellation terms beside each
                                  paid price, in the refund copy's own wording
                                  (orq_r1xno77g1i). */}
                              <p className="tier-refund">
                                {t.tierRefundLead}{" "}
                                <a href="/refund/">{t.tierRefundPage}</a>.
                              </p>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                  {/* Real proof beside the offer (orq_r1xno77g1i): the true
                      count of checks completed in the past 7 days, counted
                      server-side from the site's own event record — the
                      honest zero line when it is 0. */}
                  <SevenDayCount strings={t} language="en" />
                </Section>
              ) : null;
            case "comparison":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body} band>
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                </Section>
              );
            case "faq":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <FaqList faq={c.faq} k="pricing" />
                </Section>
              );
            case "cta":
              return (
                <Closing
                  key={sec.id}
                  id={sec.id}
                  title={sec.title}
                  line={sec.body}
                  action={
                    <a className="ss-cta-primary" href={c.ctas?.[0]?.href ?? "/#tool"}>
                      {c.ctas?.[0]?.label ?? t.headerCta}
                    </a>
                  }
                />
              );
            default:
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <Prose text={sec.body} k={`${sec.id}-body`} />
                </Section>
              );
          }
        })}
      </main>
      <SiteFooter config={config} />
    </Fragment>
  );
}

export default PricingPage;
