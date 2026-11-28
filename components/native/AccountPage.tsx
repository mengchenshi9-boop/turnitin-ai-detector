import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderInline } from "../../lib/md-inline";
import { DeepScanPanel } from "./tools/DeepScanPanel";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function AccountPage({ route, content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language || "en");

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <div className="wrap page-head">
          <h1>{content.h1}</h1>
          <p className="lede">{renderInline(content.heroText)}</p>
        </div>
        <div className="wrap section">
          <DeepScanPanel
            strings={strings}
            checkoutMonthly="/api/pay/checkout?plan=pro"
            checkoutAnnual="/api/pay/checkout?plan=pro-annual"
            pricingHref="/pricing/"
            portalHref="/api/pay/portal"
          />
        </div>
        <div className="wrap section">
          <div className="reading">
            {(content.sections ?? []).map((sec) => (
              <section key={sec.id} className="prose-block" id={sec.id}>
                <h2>{sec.title}</h2>
                {sec.body && <p>{renderInline(sec.body)}</p>}
                {sec.items && (
                  <ul className="item-list">
                    {sec.items.map((it, i) => (
                      <li key={i}>
                        <h3>{it.title}</h3>
                        <p>{renderInline(it.body)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
