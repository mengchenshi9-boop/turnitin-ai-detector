import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderInline } from "../../lib/md-inline";
import type { NativeRouteProps } from "./registry";

export default function TermsPage({ route, content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <div className="wrap section">
          <div className="reading">
            <h1>{content.h1}</h1>
            <p className="lede">{renderInline(content.heroText)}</p>
            {sections.map((sec, i) => (
              <section key={sec.id} className="prose-block" id={sec.id}>
                <h2>{i + 1}. {sec.title}</h2>
                {sec.body && <p>{renderInline(sec.body)}</p>}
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
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
