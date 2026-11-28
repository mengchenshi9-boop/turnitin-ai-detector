import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderInline } from "../../lib/md-inline";
import { BrowserAiEstimate, EXAMPLE_CREDITS } from "./tools/BrowserAiEstimate";
import { DeepScanPanel } from "./tools/DeepScanPanel";
import { RealCounts } from "./tools/RealCounts";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "../../lib/content";

type Photo = { path: string; alt?: string; role?: string; sectionId?: string | null };

const CREDITS: Record<string, string> = {
  "/images/page-margin-marked-proof.png": "Photo: kaboompics via Pexels",
  "/images/how-it-works-paste.jpg": "Photo: SHVETS production via Pexels",
  "/images/limits-false-positive.jpg": "Photo: Tara Winstead via Pexels",
  "/images/privacy-device-at-night.jpg": "Photo: Abdelrahman Ahmed via Pexels",
};

function StepList({ section }: { section: PageSection }) {
  const steps = section.steps ?? [];
  if (!steps.length) return null;
  return (
    <ol className="steps">
      {steps.map((st, i) => (
        <li className="step" key={st.title}>
          <span className="step-num" aria-hidden="true">{i + 1}</span>
          <div>
            <h3>{st.title}</h3>
            <p>{renderInline(st.body)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function SectionTable({ section }: { section: PageSection }) {
  const table = section.table;
  if (!table) return <p>{renderInline(section.body)}</p>;
  return (
    <div
      className="table-box"
      role="region"
      aria-label={table.caption || section.title || "Guide table"}
      tabIndex={0}
    >
      <table className="data">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>{table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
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
  );
}

function Figure({ photo, className }: { photo?: Photo; className?: string }) {
  if (!photo) return null;
  return (
    <figure className={`section-media${className ? ` ${className}` : ""}`}>
      <img src={photo.path} alt={photo.alt ?? ""} loading="lazy" />
      {CREDITS[photo.path] ? <figcaption className="img-credit">{CREDITS[photo.path]}</figcaption> : null}
    </figure>
  );
}

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections ?? [];
  const photos: Photo[] = ((config as { assetPlan?: Photo[] }).assetPlan ?? []).filter(
    (a) => /\.(png|jpe?g)$/i.test(a.path ?? ""),
  );
  const strip = photos.find((a) => a.role === "hero-subject") ?? photos[0];
  const howImg = photos.find((a) => a.sectionId === "how-it-works");
  const limitsImg = photos.find((a) => a.sectionId === "limitations");
  const privacyImg = photos.find((a) => a.sectionId === "privacy");

  const sec = (i: number): PageSection | undefined => sections[i];
  const howItWorks = sec(0);
  const result = sec(1);
  const limitations = sec(2);
  const privacy = sec(3);
  const notAffiliated = sec(4);
  const faqIntro = sec(5);

  const dateModified = (content.schema as { dateModified?: string } | undefined)?.dateModified ?? "";

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <div className="wrap stage">
          <div className="stage-main">
            <div className="hero-home">
              <h1>{content.h1}</h1>
              <p className="lede">{renderInline(content.heroText)}</p>
            </div>
            <BrowserAiEstimate strings={t} pricingHref="/pricing/" />
            <p className="example-credits" data-shipsite-example-credit>{EXAMPLE_CREDITS}</p>
          </div>
          {strip ? (
            <aside className="margin-strip">
              <div className="strip-frame">
                <img src={strip.path} alt={strip.alt ?? ""} />
              </div>
              {CREDITS[strip.path] ? <p className="strip-caption">{CREDITS[strip.path]}</p> : null}
            </aside>
          ) : null}
        </div>

        {howItWorks ? (
          <div className="wrap section" id="how-it-works">
            <div className="pair">
              <div>
                <div className="section-head">
                  <h2>{howItWorks.title}</h2>
                  {howItWorks.body ? <p>{renderInline(howItWorks.body)}</p> : null}
                </div>
                <StepList section={howItWorks} />
              </div>
              <Figure photo={howImg} />
            </div>
          </div>
        ) : null}

        {result ? (
          <div className="wrap section" id="result">
            <div className="section-head">
              <h2>{result.title}</h2>
              {result.body ? <p>{renderInline(result.body)}</p> : null}
            </div>
            <SectionTable section={result} />
          </div>
        ) : null}

        {limitations ? (
          <div className="wrap section" id="limitations">
            <div className="pair flip">
              <Figure photo={limitsImg} />
              <div>
                <div className="section-head">
                  <h2>{limitations.title}</h2>
                  {limitations.body ? <p>{renderInline(limitations.body)}</p> : null}
                </div>
                <div className="item-list">
                  {(limitations.items ?? []).map((it) => (
                    <div className="item" key={it.title}>
                      <h3>{it.title}</h3>
                      <p>{renderInline(it.body)}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {privacy ? (
          <div className="wrap section" id="privacy">
            <div className="pair">
              <div>
                <div className="section-head">
                  <h2>{privacy.title}</h2>
                </div>
                <p>{renderInline(privacy.body)}</p>
              </div>
              <Figure photo={privacyImg} />
            </div>
          </div>
        ) : null}

        <div className="wrap section" id="proof">
          <div className="quiet-note proof-strip">
            <h2>{t.proofTitle}</h2>
            <RealCounts estimatesLabel={t.proofEstimates} scansLabel={t.proofScans} />
            <p>{t.proofMethod}</p>
            <p>{t.proofPromise}</p>
            <p>{t.proofLanguage}</p>
          </div>
        </div>

        {notAffiliated ? (
          <div className="wrap section" id="not-affiliated">
            <div className="quiet-note">
              {notAffiliated.title ? <h2>{notAffiliated.title}</h2> : null}
              {notAffiliated.body ? <p>{renderInline(notAffiliated.body)}</p> : null}
            </div>
          </div>
        ) : null}

        {faqIntro ? (
          <div className="wrap section" id="faq-intro">
            <div className="section-head">
              <h2>{faqIntro.title}</h2>
              {faqIntro.body ? <p>{renderInline(faqIntro.body)}</p> : null}
            </div>
            <div className="faq-list">
              {(content.faq ?? []).map((f) => (
                <details key={f.question}>
                  <summary>{f.question}</summary>
                  <p>{renderInline(f.answer)}</p>
                </details>
              ))}
            </div>
            {(content.ctas ?? []).length ? (
              <div className="ctas-row faq-ctas">
                {content.ctas.map((c) =>
                  c.primary ? (
                    <a className="btn" key={c.label} href={c.href}>{c.label}</a>
                  ) : (
                    <a className="btn-secondary" key={c.label} href={c.href}>{c.label}</a>
                  ),
                )}
              </div>
            ) : null}
            {dateModified ? (
              <p className="table-note">
                Updated <time dateTime={dateModified}>{new Date(dateModified + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time>
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="wrap section" id="deep-scan">
          <div className="section-head">
            <h2>{t.deepScanSectionTitle}</h2>
            <p>{t.deepScanSectionLead}</p>
          </div>
          <DeepScanPanel strings={t} pricingHref="/pricing/" portalHref="/api/pay/portal" heading={false} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
