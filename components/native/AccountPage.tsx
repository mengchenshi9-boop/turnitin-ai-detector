import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderInline } from "../../lib/md-inline";
import { DeepScanPanel } from "./tools/DeepScanPanel";
import { Figure, type Photo } from "./SectionMedia";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function AccountPage({ route, content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language || "en");
  const dateModified = (content.schema as { dateModified?: string } | undefined)?.dateModified;
  const photos: Photo[] = ((config as { assetPlan?: Photo[] }).assetPlan ?? []).filter(
    (a) => /\.(png|jpe?g)$/i.test(a.path ?? ""),
  );
  const accountImg = photos.find((a) => a.sectionId === "account-signin");

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <div className="wrap page-head">
          <h1>{content.h1}</h1>
          <p className="lede">{renderInline(content.heroText)}</p>
          {dateModified && (
            <p className="table-note">
              Updated <time dateTime={dateModified}>{new Date(dateModified + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time>
            </p>
          )}
        </div>
        <div className="wrap section">
          <DeepScanPanel
            strings={strings}
            pricingHref="/pricing/"
            portalHref="/api/pay/portal"
          />
        </div>
        <div className="wrap section">
          {/* Landing here from /api/auth/google/start (or the header, if a
              future run adds one) must explain itself in the page itself:
              sign-in is not configured in this free-first launch period. */}
          <div className="pair" data-signin-not-ready>
            <div className="prose-block signin-note">
              <h2>{strings.signinNotReadyTitle}</h2>
              <p>{strings.signinNotReadyBody}</p>
            </div>
            <Figure photo={accountImg} />
          </div>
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
