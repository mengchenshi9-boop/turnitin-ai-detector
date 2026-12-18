// How to Lower a Turnitin AI Score (Honestly) (/how-to-lower-turnitin-ai-score/)
// The flagged-student's question: what actually moves a high AI score
// without bypass tools. Composition: why the score came out high, the
// honest fixes as item blocks, what never works, the free re-check loop
// (the page's named advantage) on the cream band, the instructor
// conversation, where to read next, and the page ends back at the tool.

import { Fragment } from "react";
import { Section, Closing } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import {
  PageHero,
  DataTable,
  ItemBlocks,
  StepsList,
  FaqList,
  Lead,
  type DocContent,
} from "./doc";
import BrowserAiEstimate from "./tools/BrowserAiEstimate";

export function HowToLowerTurnitinAiScorePage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as DocContent;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />

        {c.sections.map((sec) => {
          // Section bodies carry the copy agent's internal links, so they
          // render through Lead (markdown resolved), not Section's lead prop.
          const body = sec.body ? <Lead text={sec.body} k={sec.id} /> : null;
          switch (sec.id) {
            case "re-check-free-after-each-edit":
              // The page's named advantage: the free loop, on the band. The
              // on-device estimator sits right under the section body so the
              // visitor can paste and re-test after each rewrite step; the
              // step items follow below the tool.
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} band>
                  {body}
                  <BrowserAiEstimate strings={t} language="en" noPro />
                  <ItemBlocks items={sec.items} k={sec.id} />
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                </Section>
              );
            case "faq":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title}>
                  {body}
                  <FaqList faq={c.faq} k="how-to-lower" />
                </Section>
              );
            default:
              return (
                <Section key={sec.id} id={sec.id} title={sec.title}>
                  {body}
                  {sec.items ? <ItemBlocks items={sec.items} k={sec.id} /> : null}
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                  {sec.steps ? <StepsList steps={sec.steps} k={sec.id} /> : null}
                </Section>
              );
          }
        })}

        <Closing
          id="check-now"
          title={t.closeBackTitle}
          line={t.closeBackLine}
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

export default HowToLowerTurnitinAiScorePage;
