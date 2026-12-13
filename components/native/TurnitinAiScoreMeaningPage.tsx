// What Your Turnitin AI Score Means (/turnitin-ai-score-meaning/)
// The reading-a-score question: what the percentage says, the band table,
// the honest ways to lower a score, and the context around official
// results. Composition: an explainer with the marked-margin figure, then
// the band table on the cream band, the honest-method steps, and the page
// ends back at the tool.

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
  Figure,
  type DocContent,
} from "./doc";

type ScoreContent = DocContent;

export function TurnitinAiScoreMeaningPage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as ScoreContent;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />

        {c.sections.map((sec) => {
          switch (sec.id) {
            case "score-as-range":
              // The reworked opener: read the number as a range, with the
              // marked-margin figure beside it.
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <ItemBlocks items={sec.items} k={sec.id} />
                  {sec.image ? <Figure img={sec.image} wide /> : null}
                </Section>
              );
            case "score-bands":
              // The band table, low / middle / high, on the cream band.
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body} band>
                  {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                </Section>
              );
            case "next-step-band-by-band":
              // Band-by-band interpretation: one concrete action per band.
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <StepsList steps={sec.steps} k={sec.id} />
                </Section>
              );
            case "recheck-revised-free":
              // Hands the visitor to the homepage browser estimator.
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body} band>
                  <ItemBlocks items={sec.items} k={sec.id} />
                </Section>
              );
            case "faq":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <FaqList faq={c.faq} k="score-meaning" />
                </Section>
              );
            default:
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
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

export default TurnitinAiScoreMeaningPage;
