import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderInline } from "../../lib/md-inline";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// /turnitin-ai-score-meaning/ — the SEO strategy's "what does one score mean"
// guide, rendered from content/turnitin-ai-score-meaning.json exactly as
// approved. Same family as the other native content pages (GuidePage,
// ComparePage): the shared header/footer, the recipe's page-head, sections
// and faq-list. Section bodies keep the copy's own paragraph breaks and
// "- " bullet blocks (sanitizeProse preserves them; Prose renders them).
// Pure content: no tool, no sign-in, no upload, no price.

function Prose({ text }: { text: string }) {
  return (
    <>
      {text.split("\n\n").map((block, i) => {
        if (/^- /m.test(block)) {
          const items = block
            .split("\n")
            .map((line) => line.replace(/^- /, "").trim())
            .filter(Boolean);
          return (
            <ul className="item-list" key={i}>
              {items.map((item, j) => (
                <li key={j}>
                  <p>{renderInline(item)}</p>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p className={i === 0 ? "section-lede" : undefined} key={i}>
            {renderInline(block)}
          </p>
        );
      })}
    </>
  );
}

export default function ScoreMeaningPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections ?? [];
  const ctas = content.ctas ?? [];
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
          {ctas.length > 0 && (
            <p className="head-link">
              {ctas.map((cta, i) => (
                <span key={i}>
                  {i > 0 && " · "}
                  <a className="link-quiet" href={cta.href}>{cta.label}</a>
                </span>
              ))}
            </p>
          )}
        </div>

        {sections.map((sec) => (
          <div className="wrap section" id={sec.id} key={sec.id}>
            <h2 className="measure-720">{sec.title}</h2>
            {sec.body && <Prose text={sec.body} />}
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
