import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderInline } from "../../lib/md-inline";
import { uiStringsFor } from "../../lib/ui-strings";
import { Figure, type Photo } from "./SectionMedia";
import type { NativeRouteProps } from "./registry";

// /gptzero-vs-turnitin/ — the SEO contract's P2 comparison page, rendered
// from content/gptzero-vs-turnitin.json exactly as approved. Same family as
// the other native pages: the shared header/footer, the recipe's page-head,
// sections and faq-list. Pure content: no tool, no sign-in, no price.
// Owner orq_r1k91ue21e (B2): richer, more varied image assets for the pages to
// draw on — these three Pexels photos (hand-written notes, graduation day, a
// student at her laptop) give the comparison page figures where it had none.
const PHOTOS: Record<string, Photo> = {
  "what-they-are": { path: "/images/student-laptop-smiling.jpg", alt: "A student compares text on her laptop, smiling at the screen." },
  "gptzero-stronger": { path: "/images/handwritten-essay-notes.jpg", alt: "A hand writing notes with a pen on lined paper." },
  "when-to-use": { path: "/images/graduation-cap-toss.jpg", alt: "Graduates tossing their caps into the air on graduation day." },
};

export default function ComparePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections ?? [];
  const primaryCta = (content.ctas ?? []).find((c) => c.primary) ?? (content.ctas ?? [])[0];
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
            </p>
          )}
        </div>

        {sections.map((sec) => (
          <div className="wrap section" id={sec.id} key={sec.id}>
            <h2 className="measure-720">{sec.title}</h2>
            {sec.body && <p className="section-lede">{renderInline(sec.body)}</p>}
            {PHOTOS[sec.id] && <Figure photo={PHOTOS[sec.id]} />}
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
        ))}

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
