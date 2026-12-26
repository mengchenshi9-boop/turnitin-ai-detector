// The home page (/): the free on-device AI score estimate first — the
// approved first-screen comp, ported — then the approved sections of
// content/home.json in their array order, each composed for its own job:
// how-it-works as steps + the free-vs-deep table + the highlighter proof,
// limitations on a band with the false-positive figure, privacy, FAQ,
// the not-affiliated note, the closing, then the free-first record's
// sections (why it's free → where it runs → what it looks at → not
// Turnitin's score → who uses it → free FAQ → check your draft now),
// each handing back to the on-device tool.

import { Fragment, type ReactNode } from "react";
import { HeroTool, Section, Closing } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import BrowserAiEstimate from "./tools/BrowserAiEstimate";
import RealCounts from "./tools/RealCounts";
import { DataTable } from "./doc";
import { uiStringsFor } from "../../lib/ui-strings";
import type { PageContent, Route, SiteConfig } from "../../lib/content";

type Img = { src: string; alt: string; credit?: string; sourceUrl?: string };
type Step = { title: string; body: string; image?: Img };
type Item = { title: string; body: string };
type TableSpec = { caption: string; columns: string[]; rows: { cells: string[] }[]; lastCheckedAt?: string };
type HomeSection = {
  id: string;
  title: string;
  body?: string;
  steps?: Step[];
  items?: Item[];
  table?: TableSpec;
  image?: Img;
};
type HomeContent = {
  title: string;
  description?: string;
  h1?: string;
  heroText?: string;
  lastUpdated?: string;
  ctas?: { label: string; href: string; primary?: boolean }[];
  sections: HomeSection[];
  faq?: { question: string; answer: string }[];
  schema?: unknown;
};

/** Visible last-updated marker: "13 December 2026" from an ISO date. */
function lastCheckedLabel(iso: string | undefined): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Copy bodies carry [markdown links](url); render them as anchors. */
function renderBody(text: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const href = m[2];
    const external = /^https?:\/\//.test(href);
    parts.push(
      <a key={`${keyPrefix}-${i++}`} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function Figure({ img, wide }: { img: Img; wide?: boolean }) {
  return (
    <figure className={wide ? "content-fig fig-wide" : "content-fig"}>
      <img src={img.src} alt={img.alt} loading="lazy" />
      <figcaption>
        {img.credit
          ? img.sourceUrl
            ? <a href={img.sourceUrl} target="_blank" rel="noopener noreferrer">Photo: {img.credit}</a>
            : <>Photo: {img.credit}</>
          : null}
      </figcaption>
    </figure>
  );
}

/** Code-drawn data-flow figure for the where-it-runs section: the whole path
 *  the text takes, with the server leg struck out — the section's facts, drawn. */
function DataFlow() {
  return (
    <figure className="flow-fig">
      <div className="flow-track">
        <span className="flow-node"><strong>Your text</strong> pasted on this page</span>
        <span className="flow-arrow" aria-hidden="true">→</span>
        <span className="flow-node"><strong>This tab&rsquo;s classifier</strong> scores it on your device</span>
        <span className="flow-arrow" aria-hidden="true">→</span>
        <span className="flow-node"><strong>Your result</strong> on your screen</span>
      </div>
      <div className="flow-track">
        <span className="flow-node flow-cut">Our server — never contacted, nothing stored</span>
      </div>
      <figcaption>The chain stops at your own device: no upload, no queue, no copy on a server.</figcaption>
    </figure>
  );
}

/** Code-drawn sample of the result panel for the what-it-looks-at section —
 *  an illustration, clearly labelled, never a live-looking fake result. */
function SampleResult() {
  return (
    <figure className="sample-fig">
      <div
        className="sample-panel"
        role="img"
        aria-label="Illustration of the result panel: a whole-document estimate of 12 percent, with one example sentence marked as reading as your own writing and one marked as reading as AI-likely."
      >
        <div className="sample-score">
          <span className="sample-num">12%</span>
          <span className="sample-label">estimated AI share, whole document</span>
        </div>
        <ul className="sample-lines">
          <li className="sample-line" data-level="human">This sentence reads as your own writing.</li>
          <li className="sample-line" data-level="ai">This even, formal sentence reads as AI-likely.</li>
        </ul>
      </div>
      <figcaption>An illustration of the result panel — your estimate is computed on the text you paste, in your browser.</figcaption>
    </figure>
  );
}

/** Code-drawn band scale for the FAQ section: the tool's own score bands,
 *  drawn from the same thresholds the live result uses (bandFor() in
 *  lib/ai-estimate-core.mjs) so the eye has something to land on. */
function Bands() {
  const t = uiStringsFor("en");
  return (
    <figure className="band-fig">
      <div
        className="band-track"
        role="img"
        aria-label="Illustration of the tool's score bands: 0–34 percent low AI likelihood, 35–64 percent medium, 65–100 percent high."
      >
        <span className="band-seg" data-band="low"><strong>{t.bandLow}</strong>0–34%</span>
        <span className="band-seg" data-band="medium"><strong>{t.bandMedium}</strong>35–64%</span>
        <span className="band-seg" data-band="high"><strong>{t.bandHigh}</strong>65–100%</span>
      </div>
      <figcaption>The estimate bands the on-device tool reports — the same thresholds the live result uses.</figcaption>
    </figure>
  );
}

/** Code-drawn provenance figure for the not-affiliated section — the
 *  section's own facts, drawn: who this independent site is not connected
 *  to, and what it does not sell. */
function Affiliation() {
  return (
    <figure className="flow-fig">
      <div className="flow-track">
        <span className="flow-node"><strong>Turnitin AI Detector</strong> independent, run by its owner</span>
        <span className="flow-arrow" aria-hidden="true">×</span>
        <span className="flow-node"><strong>Turnitin, LLC</strong> not affiliated, endorsed or connected</span>
        <span className="flow-arrow" aria-hidden="true">×</span>
        <span className="flow-node"><strong>Any university</strong> not affiliated, endorsed or connected</span>
      </div>
      <div className="flow-track">
        <span className="flow-node flow-cut"><strong>Rewriting or disguise tools</strong> not sold here</span>
      </div>
      <figcaption>Who this independent site is not connected to, and what it does not sell.</figcaption>
    </figure>
  );
}

export function HomePage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor("en");
  const c = content as unknown as HomeContent;
  const ctas = c.ctas ?? [];

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <HeroTool id="estimate" title={c.h1 ?? c.title} lead={c.heroText}>
          <BrowserAiEstimate strings={t} />
          <RealCounts strings={t} />
        </HeroTool>

        {c.lastUpdated ? (
          <p className="table-note">
            Facts on this page last checked{" "}
            <time dateTime={c.lastUpdated}>{lastCheckedLabel(c.lastUpdated)}</time>.
          </p>
        ) : null}

        {c.sections.map((sec) => {
          switch (sec.id) {
            case "how-it-works":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  {sec.steps?.length ? (
                    <ol className="steps-grid">
                      {sec.steps.map((step, i) => (
                        <li key={i} className="step">
                          <h3>
                            <span className="step-num" aria-hidden="true">
                              {i + 1}
                            </span>{" "}
                            {step.title}
                          </h3>
                          <p>{renderBody(step.body, `${sec.id}-step-${i}`)}</p>
                          {step.image ? <Figure img={step.image} /> : null}
                        </li>
                      ))}
                    </ol>
                  ) : null}
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                  {sec.image ? <Figure img={sec.image} wide /> : null}
                </Section>
              );
            case "limitations":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body} band>
                  {sec.items?.map((item, i) => (
                    <div key={i} className="limit-item">
                      <h3>{item.title}</h3>
                      <p>{renderBody(item.body, `${sec.id}-item-${i}`)}</p>
                    </div>
                  ))}
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                  {sec.image ? <Figure img={sec.image} wide /> : null}
                </Section>
              );
            case "privacy":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  {sec.items?.map((item, i) => (
                    <div key={i} className="limit-item">
                      <h3>{item.title}</h3>
                      <p>{renderBody(item.body, `${sec.id}-item-${i}`)}</p>
                    </div>
                  ))}
                </Section>
              );
            case "faq":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <Bands />
                  <div className="faq-list">
                    {(c.faq ?? []).map((q, i) => (
                      <div key={i} className="faq-item">
                        <h3>{q.question}</h3>
                        <p>{renderBody(q.answer, `faq-${i}`)}</p>
                      </div>
                    ))}
                  </div>
                </Section>
              );
            case "not-affiliated":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title}>
                  {sec.items?.length
                    ? sec.items.map((item, i) => (
                        <div key={i} className="limit-item">
                          <h3>{item.title}</h3>
                          <p>{renderBody(item.body, `${sec.id}-item-${i}`)}</p>
                        </div>
                      ))
                    : <p>{sec.body ? renderBody(sec.body, `${sec.id}-body`) : null}</p>}
                  <Affiliation />
                </Section>
              );
            case "why-free":
            case "where-it-runs":
            case "what-it-looks-at":
            case "who-uses-it":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  {sec.items?.map((item, i) => (
                    <div key={i} className="limit-item">
                      <h3>{item.title}</h3>
                      <p>{renderBody(item.body, `${sec.id}-item-${i}`)}</p>
                    </div>
                  ))}
                  {sec.id === "where-it-runs" ? <DataFlow /> : null}
                  {sec.id === "what-it-looks-at" ? <SampleResult /> : null}
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                </Section>
              );
            case "not-turnitin-score":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title}>
                  <p>{sec.body ? renderBody(sec.body, `${sec.id}-body`) : null}</p>
                </Section>
              );
            case "free-faq":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title}>
                  <div className="faq-list">
                    {sec.items?.map((q, i) => (
                      <div key={i} className="faq-item">
                        <h3>{q.title}</h3>
                        <p>{renderBody(q.body, `${sec.id}-faq-${i}`)}</p>
                      </div>
                    ))}
                  </div>
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                </Section>
              );
            case "check-now":
              return (
                <Closing
                  key={sec.id}
                  id={sec.id}
                  title={sec.title}
                  line={sec.body}
                  action={<a className="ss-cta-primary" href="/#tool">{ctas[0]?.label}</a>}
                />
              );
            case "start-now":
              return (
                <Closing
                  key={sec.id}
                  id={sec.id}
                  title={sec.title}
                  line={sec.body}
                  action={
                    <Fragment>
                      <a className="ss-cta-primary" href="/#tool">
                        {ctas[0]?.label}
                      </a>
                      {ctas[1] ? (
                        <a className="ss-cta-quiet" href="/pricing/">
                          {ctas[1].label}
                        </a>
                      ) : null}
                    </Fragment>
                  }
                />
              );
            default:
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                </Section>
              );
          }
        })}

      </main>
      <SiteFooter config={config} />
    </Fragment>
  );
}
