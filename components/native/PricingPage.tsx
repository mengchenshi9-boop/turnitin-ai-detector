import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderInline } from "../../lib/md-inline";
import { uiStringsFor } from "../../lib/ui-strings";
import { PricingPlans, type PlanItem } from "./tools/PricingPlans";
import type { NativeRouteProps } from "./registry";

export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections ?? [];
  const [plansSec, comparisonSec, ctaSec, faqSec] = sections;
  const items = plansSec?.items ?? [];
  // The pricing contract's three plans, as the fallback the plan endpoint
  // upgrades: Pro monthly $9.99 and Pro yearly $99 (≈$8.25/mo against the
  // $119.88 monthly comparison). The yearly card is always rendered — it is
  // a plan the contract sells, not a toggle state.
  const free: PlanItem = { label: items[0]?.title ?? "Free", body: items[0]?.body ?? "" };
  const monthly: PlanItem = {
    label: items[1]?.title ?? "Pro monthly",
    price: "$9.99",
    unit: t.perMonth,
    body: items[1]?.body ?? "",
    note: t.billedMonthlyNote,
    href: "/contact/",
    primary: true,
  };
  const annual: PlanItem = {
    label: items[2]?.title ?? "Pro yearly",
    price: "$99",
    unit: "a year",
    body: items[2]?.body ?? "",
    note: t.annualPriceNote,
    compareNote: t.monthlyComparison,
    href: "/contact/",
    primary: true,
  };
  const primaryCta = (content.ctas ?? []).find((c) => c.primary) ?? (content.ctas ?? [])[0];
  const secondaryCta = (content.ctas ?? []).find((c) => !c.primary);
  const dateModified = (content.schema as { dateModified?: string } | undefined)?.dateModified;

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <div className="wrap section page-head">
          <h1 className="measure-720">{content.h1}</h1>
          <p className="lede">{renderInline(content.heroText)}</p>
          {dateModified && (
            <p className="table-note">
              Updated <time dateTime={dateModified}>{new Date(dateModified + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time>
            </p>
          )}
          {primaryCta && (
            <p className="head-link">
              <a className="link-quiet" href={primaryCta.href}>{primaryCta.label}</a>
              {secondaryCta && <a className="link-quiet" href={secondaryCta.href}>{secondaryCta.label}</a>}
            </p>
          )}
        </div>

        <div className="wrap section" id={plansSec?.id}>
          {plansSec?.title && <h2 className="measure-720">{plansSec.title}</h2>}
          {plansSec?.body && <p className="section-lede">{renderInline(plansSec.body)}</p>}
          <PricingPlans
            strings={t}
            free={free}
            monthly={monthly}
            annual={annual}
            planHref="/"
          />
          <p className="head-link">
            {t.compareTeaser}{" "}
            <a className="link-quiet" href="/gptzero-vs-turnitin/">{t.compareLinkLabel}</a>
          </p>
        </div>

        <div className="wrap section" id={comparisonSec?.id}>
          {comparisonSec?.title && <h2 className="measure-720">{comparisonSec.title}</h2>}
          {comparisonSec?.body && <p className="section-lede">{renderInline(comparisonSec.body)}</p>}
          {comparisonSec?.table && (
            <div className="table-box" role="region" aria-label="Plan comparison" tabIndex={0}>
              <table className="data">
                {comparisonSec.table.caption && <caption>{comparisonSec.table.caption}</caption>}
                <thead>
                  <tr>
                    {comparisonSec.table.columns.map((c) => (
                      <th key={c} scope="col">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comparisonSec.table.rows.map((r, i) => (
                    <tr key={i}>
                      <th scope="row">{r.cells[0]}</th>
                      {r.cells.slice(1).map((c, j) => (
                        <td key={j}>{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="wrap section" id={ctaSec?.id}>
          {ctaSec?.title && <h2 className="measure-720">{ctaSec.title}</h2>}
          {ctaSec?.body && <p className="section-lede">{renderInline(ctaSec.body)}</p>}
          {ctaSec?.items && (
            <ul className="item-list">
              {ctaSec.items.map((it, i) => (
                <li key={i}>
                  <h3>{it.title}</h3>
                  <p>{renderInline(it.body)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="wrap section" id={faqSec?.id}>
          {faqSec?.title && <h2 className="measure-720">{faqSec.title}</h2>}
          {faqSec?.body && <p className="section-lede">{renderInline(faqSec.body)}</p>}
          <div className="faq-list">
            {(content.faq ?? []).map((f, i) => (
              <details key={i}>
                <summary>{f.question}</summary>
                <p>{renderInline(f.answer)}</p>
              </details>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
