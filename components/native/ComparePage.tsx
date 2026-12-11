import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderInline } from "../../lib/md-inline";
import { uiStringsFor } from "../../lib/ui-strings";
import { Figure, type Photo } from "./SectionMedia";
import type { NativeRouteProps } from "./registry";

// /gptzero-vs-turnitin/ — the SEO contract's P2 comparison page, rendered
// from content/gptzero-vs-turnitin.json exactly as approved. Same family as
// the other native pages: the shared header/footer, the recipe's page-head,
// sections and faq-list. Pure content: no tool, no sign-in, no price.
export default function ComparePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections ?? [];
  const primaryCta = (content.ctas ?? []).find((c) => c.primary) ?? (content.ctas ?? [])[0];
  const dateModified = (content.schema as { dateModified?: string } | undefined)?.dateModified;
  const photos: Photo[] = ((config as { assetPlan?: Photo[] }).assetPlan ?? []).filter(
    (a) => /\.(png|jpe?g)$/i.test(a.path ?? ""),
  );
  const sectionPhoto = (id: string) => photos.find((a) => a.sectionId === id);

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
            </p>
          )}
        </div>

        {sections.map((sec) => {
          const secPhoto = sec.id ? sectionPhoto(sec.id) : undefined;
          return (
          <div className="wrap section" id={sec.id} key={sec.id}>
            <h2 className="measure-720">{sec.title}</h2>
            {secPhoto ? (
              <div className="pair flip">
                <Figure photo={secPhoto} />
                <div className="reading">
                  {sec.body && <p className="section-lede">{renderInline(sec.body)}</p>}
                </div>
              </div>
            ) : (
              sec.body && <p className="section-lede">{renderInline(sec.body)}</p>
            )}
            {sec.items && sec.items.length > 0 && (
              <ul className="item-list">
                {sec.items.map((it, i) => (
                  <li key={i}>
                    <h3>{it.title}</h3>
                    <p>{renderInline(it.body)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          );
        })}

        <div className="wrap section" id="related">
          <p className="head-link">
            Related: <a className="link-quiet" href="/turnitin-ai-score-meaning/">What your Turnitin AI score means — and when to trust it</a>
          </p>
        </div>

        <div className="wrap section">
          <h2 className="measure-720">{t.faqHeading}</h2>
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
