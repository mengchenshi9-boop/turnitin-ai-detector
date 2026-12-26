// GPTZero vs Turnitin (/gptzero-vs-turnitin/)
// The deciding question before a submission: which detector to run, and
// what the difference actually is. Composition: the disagreement test (a
// verbatim public-domain excerpt any reader can run through both detectors
// and the site's own self-check), the deciding-facts table on the cream band
// (who can use it / where text goes / price, three columns), GPTZero's three
// real strengths, real false positives, billing pitfalls, the school gap,
// when-to-use-which — and the free browser self-check embedded right on the
// page.

import { Fragment } from "react";
import { Section, Closing } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import {
  PageHero,
  DataTable,
  ItemBlocks,
  FaqList,
  StepsList,
  renderBody,
  type DocContent,
} from "./doc";
import BrowserAiEstimate from "./tools/BrowserAiEstimate";

type CompareContent = DocContent;

export function GptzeroVsTurnitinPage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as CompareContent;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />

        {c.sections.map((sec) => {
          switch (sec.id) {
            case "disagreement-test":
              // The disagreement test: one verbatim public-domain excerpt,
              // labelled with its source, and the four steps that turn two
              // conflicting reports into something the reader can judge.
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  {sec.quote ? (
                    <figure className="source-quote">
                      <blockquote>{sec.quote.text}</blockquote>
                      <figcaption>
                        {sec.quote.source}
                        {sec.quote.sourceUrl ? (
                          <>
                            {" "}
                            <a
                              href={sec.quote.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Source
                            </a>
                          </>
                        ) : null}
                      </figcaption>
                    </figure>
                  ) : null}
                  {sec.steps ? <StepsList steps={sec.steps} k={sec.id} /> : null}
                  {sec.note ? <p>{renderBody(sec.note, `${sec.id}-note`)}</p> : null}
                </Section>
              );
            case "where-gptzero-stronger":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <div className="split-2">
                    <ItemBlocks items={sec.items} k={sec.id} />
                  </div>
                </Section>
              );
            case "free-self-check":
              // The page's own free self-check: the same on-device estimator
              // the homepage runs, embedded after the comparison so the
              // visitor can try it without leaving this page.
              return (
                <div key={sec.id} id="free-self-check-anchor" className="ss-anchor">
                  <Section id={sec.id} title={sec.title} lead={sec.body} band>
                    <BrowserAiEstimate strings={t} language="en" />
                  </Section>
                </div>
              );
            case "comparison-table":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body} band>
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                </Section>
              );
            case "when-to-use-which":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <div className="split-2">
                    <ItemBlocks items={sec.items} k={sec.id} />
                  </div>
                  <p>
                    {renderBody(
                      "Whichever detector you run, a flagged draft calls for revision, not panic: the guide [How to Lower a Turnitin AI Score (Honestly)](/how-to-lower-turnitin-ai-score/) walks through each step, with a free re-check after every edit.",
                      "related-lower-guide",
                    )}
                  </p>
                </Section>
              );
            case "faq":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <FaqList faq={c.faq} k="gptzero-vs-turnitin" />
                </Section>
              );
            default:
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  {sec.items ? <ItemBlocks items={sec.items} k={sec.id} /> : null}
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                </Section>
              );
          }
        })}

        <Closing
          id="check-now"
          title={t.closeBackTitle}
          line={t.closeSelfCheckLine}
          action={
            <a className="ss-cta-primary" href={c.ctas?.[0]?.href ?? "/#tool"}>
              {c.ctas?.[0]?.label ?? t.headerCta}
            </a>
          }
        />
      </main>
      <SiteFooter config={config} />
    </Fragment>
  );
}

export default GptzeroVsTurnitinPage;
