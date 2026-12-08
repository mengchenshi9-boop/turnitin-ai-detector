import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderInline } from "../../lib/md-inline";
import type { NativeRouteProps } from "./registry";

export default function RefundPage({ route, content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];
  const dateModified = (content.schema as { dateModified?: string } | undefined)?.dateModified;

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <div className="wrap section">
          <div className="reading reading-narrow">
            <h1>{content.h1}</h1>
            <p className="lede">{renderInline(content.heroText)}</p>
            {dateModified && (
              <p className="table-note">
                Updated <time dateTime={dateModified}>{new Date(dateModified + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time>
              </p>
            )}
            {sections.map((sec) => (
              <section key={sec.id} className="prose-block" id={sec.id}>
                <h2>{sec.title}</h2>
                {sec.body && <p>{renderInline(sec.body)}</p>}
                {sec.steps && sec.steps.length > 0 && (
                  <ol className="steps">
                    {sec.steps.map((st, i) => (
                      <li className="step" key={st.title}>
                        <span className="step-num" aria-hidden="true">{i + 1}</span>
                        <div>
                          <h3>{st.title}</h3>
                          <p>{renderInline(st.body)}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
                {sec.items && (
                  <ul className="item-list">
                    {sec.items.map((it, j) => (
                      <li key={j}>
                        <h3>{it.title}</h3>
                        <p>{renderInline(it.body)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            <p className="head-link">
              <a className="link-quiet" href="/how-to-lower-turnitin-ai-score/">Lower your AI score</a> · <a className="link-quiet" href="/pricing/">Pricing and plans</a> · <a className="link-quiet" href="/contact/">Contact the owner</a>
            </p>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
