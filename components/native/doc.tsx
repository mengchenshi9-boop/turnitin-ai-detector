// Shared primitives for the inner pages. Each page composes its own
// skeleton from these — no two pages share a layout; these are the
// sentence-level pieces (a body with links, a figure, a table, a FAQ,
// the hero band every page opens with). Server-safe: no hooks.

import { Fragment, type ReactNode } from "react";

export type Img = { src: string; alt: string; credit?: string; sourceUrl?: string };
export type Step = { title: string; body: string; image?: Img };
export type Item = { title: string; body: string };
export type TableRow = { cells: string[]; sourceUrl?: string };
export type TableSpec = {
  caption: string;
  columns: string[];
  rows: TableRow[];
  lastCheckedAt?: string;
};
export type DocSection = {
  id: string;
  title: string;
  body?: string;
  steps?: Step[];
  items?: Item[];
  table?: TableSpec;
  image?: Img;
  /** A verbatim excerpt with its named source (public-domain reference text). */
  quote?: { text: string; source: string; sourceUrl?: string };
  /** One closing note after the section's steps or items. */
  note?: string;
  /** One-line tool invitation, verbatim from the owner (may be zh-CN). */
  toolLine?: string;
};
export type DocContent = {
  title: string;
  description?: string;
  h1?: string;
  heroText?: string;
  /** One short tool hint, rendered once directly under the h1. */
  heroHint?: string;
  lastUpdated?: string;
  ctas?: { label: string; href: string; primary?: boolean }[];
  sections: DocSection[];
  faq?: { question: string; answer: string }[];
  schema?: unknown;
};

/** Copy bodies carry [markdown links](url); render them as anchors. */
export function renderBody(text: string, keyPrefix: string): ReactNode[] {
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
      <a
        key={`${keyPrefix}-${i++}`}
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function Figure({ img, wide }: { img: Img; wide?: boolean }) {
  return (
    <figure className={wide ? "content-fig fig-wide" : "content-fig"}>
      <img src={img.src} alt={img.alt} loading="lazy" />
      <figcaption>
        {img.credit
          ? img.sourceUrl
            ? (
                <a href={img.sourceUrl} target="_blank" rel="noopener noreferrer">
                  Photo: {img.credit}
                </a>
              )
            : <>Photo: {img.credit}</>
          : null}
      </figcaption>
    </figure>
  );
}

/** One paragraph of body copy, links resolved. */
export function Prose({ text, k }: { text?: string; k: string }) {
  if (!text) return null;
  return <p>{renderBody(text, k)}</p>;
}

/** Lead paragraph(s) for a section — the section's own body. */
export function Lead({ text, k }: { text?: string; k: string }) {
  if (!text) return null;
  return <p className="ss-lead">{renderBody(text, k)}</p>;
}

/** The approved hero of an inner page: h1, one lead, the page's CTAs. */
export function PageHero({ c }: { c: DocContent }) {
  const ctas = c.ctas ?? [];
  return (
    <div className="page-hero">
      <div className="shell page-hero-inner">
        <h1 className="page-hero-title">{c.h1 ?? c.title}</h1>
        {c.heroHint ? <p className="page-hero-hint">{c.heroHint}</p> : null}
        {c.heroText ? <p className="page-hero-lead">{c.heroText}</p> : null}
        {c.lastUpdated ? (
          <p className="page-hero-updated">
            Page last updated <time dateTime={c.lastUpdated}>{c.lastUpdated}</time>.
          </p>
        ) : null}
        {ctas.length ? (
          <div className="page-hero-ctas">
            {ctas.map((cta, i) =>
              cta.primary ? (
                <a key={i} className="ss-cta-primary" href={cta.href}>
                  {cta.label}
                </a>
              ) : (
                <a key={i} className="ss-cta-quiet" href={cta.href}>
                  {cta.label}
                </a>
              ),
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** A real data table (comparison, bands, evidence) with its check date. */
export function DataTable({ table, k }: { table: TableSpec; k: string }) {
  return (
    <Fragment>
      <div className="ss-scroll">
      <table>
        <caption>{table.caption}</caption>
        <thead>
          <tr>
            {table.columns.map((col) => (
              <th key={col} scope="col">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.cells.map((cell, j) => {
                const isLast = j === row.cells.length - 1;
                return j === 0 ? (
                  <th key={j} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={j}>
                    {renderBody(cell, `${k}-r${i}c${j}`)}
                    {isLast && row.sourceUrl ? (
                      <>
                        {" "}
                        <a
                          className="table-src"
                          href={row.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Source
                        </a>
                      </>
                    ) : null}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      {table.lastCheckedAt ? (
        <p className="table-note">
          Facts in this table last checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
        </p>
      ) : null}
    </Fragment>
  );
}

/** Title + body blocks (limits, rights, context lists). */
export function ItemBlocks({ items, k }: { items?: Item[]; k: string }) {
  if (!items?.length) return null;
  return (
    <Fragment>
      {items.map((item, i) => (
        <div key={i} className="limit-item">
          <h3>{item.title}</h3>
          <p>{renderBody(item.body, `${k}-item-${i}`)}</p>
        </div>
      ))}
    </Fragment>
  );
}

/** Numbered steps (plain 1, 2, 3 — the work's own order). */
export function StepsList({ steps, k }: { steps?: Step[]; k: string }) {
  if (!steps?.length) return null;
  return (
    <ol className="steps-grid">
      {steps.map((step, i) => (
        <li key={i} className="step">
          <h3>
            <span className="step-num" aria-hidden="true">
              {i + 1}
            </span>{" "}
            {step.title}
          </h3>
          <p>{renderBody(step.body, `${k}-step-${i}`)}</p>
          {step.image ? <Figure img={step.image} /> : null}
        </li>
      ))}
    </ol>
  );
}

/** The page's FAQ as title + answer pairs. */
export function FaqList({ faq, k }: { faq?: { question: string; answer: string }[]; k: string }) {
  if (!faq?.length) return null;
  return (
    <div className="faq-list">
      {faq.map((q, i) => (
        <div key={i} className="faq-item">
          <h3>{q.question}</h3>
          <p>{renderBody(q.answer, `${k}-faq-${i}`)}</p>
        </div>
      ))}
    </div>
  );
}
