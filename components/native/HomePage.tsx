// The home page (/): the free on-device AI score estimate first — the
// approved first-screen comp, ported — then the approved sections of
// content/home.json in their array order, each composed for its own job:
// how-it-works as steps + the free-vs-deep table + the highlighter proof,
// limitations on a band with the false-positive figure, privacy, FAQ,
// the not-affiliated note, and the closing that ends back at the tool.

import { Fragment, type ReactNode } from "react";
import { HeroTool, Section, Closing } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import BrowserAiEstimate from "./tools/BrowserAiEstimate";
import RealCounts from "./tools/RealCounts";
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
  ctas?: { label: string; href: string; primary?: boolean }[];
  sections: HomeSection[];
  faq?: { question: string; answer: string }[];
  schema?: unknown;
};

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
                  {sec.table ? (
                    <Fragment>
                      <table>
                        <caption>{sec.table.caption}</caption>
                        <thead>
                          <tr>
                            {sec.table.columns.map((col) => (
                              <th key={col} scope="col">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sec.table.rows.map((row, i) => (
                            <tr key={i}>
                              {row.cells.map((cell, j) =>
                                j === 0 ? (
                                  <th key={j} scope="row">
                                    {cell}
                                  </th>
                                ) : (
                                  <td key={j}>{renderBody(cell, `${sec.id}-r${i}c${j}`)}</td>
                                ),
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {sec.table.lastCheckedAt ? (
                        <p className="table-note">
                          Facts in this table last checked{" "}
                          <time dateTime={sec.table.lastCheckedAt}>{sec.table.lastCheckedAt}</time>.
                        </p>
                      ) : null}
                    </Fragment>
                  ) : null}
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
                  <p>{sec.body ? renderBody(sec.body, `${sec.id}-body`) : null}</p>
                </Section>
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
                  <p>{sec.body ? renderBody(sec.body, `${sec.id}-body`) : null}</p>
                </Section>
              );
          }
        })}

      </main>
      <SiteFooter config={config} />
    </Fragment>
  );
}
