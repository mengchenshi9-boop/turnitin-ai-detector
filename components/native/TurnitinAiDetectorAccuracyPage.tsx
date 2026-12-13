// How Accurate Is the Turnitin AI Detector? (/turnitin-ai-detector-accuracy/)
// The evidence question: what Turnitin has said about its own accuracy, the
// false positives it has admitted, and what that means for a score in hand.
// Composition: the evidence table gets the cream band early (the page's
// proof), the methodology reads as numbered steps, and the page ends back
// at the tool — the visitor's next move is to run their own draft.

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
  renderBody,
  type DocContent,
} from "./doc";

type AccuracyContent = DocContent;

export function TurnitinAiDetectorAccuracyPage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as AccuracyContent;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />

        {c.sections.map((sec) => {
          switch (sec.id) {
            case "score-context":
              // The frozen key-context note beside the headline (site-config
              // places it as the hero's aside): rendered as its own anchored
              // section so #score-context jumps land.
              return (
                <div key={sec.id} id="score-context" className="ss-anchor">
                  <Section id={sec.id} title={sec.title} lead={sec.body}>
                    {sec.items ? <ItemBlocks items={sec.items} k={sec.id} /> : null}
                  </Section>
                </div>
              );
            case "official-claims":
              return (
                <div key={sec.id} id="official-evidence" className="ss-anchor">
                  <Section id={sec.id} title={sec.title} lead={sec.body} band>
                    {sec.table ? <DataTable table={sec.table} k={sec.id} /> : null}
                    <div className="evidence-extras">
                      <ItemBlocks items={sec.items} k={sec.id} />
                    </div>
                    {sec.image ? <Figure img={sec.image} wide /> : null}
                  </Section>
                </div>
              );
            case "false-positive-examples":
              return (
                <div key={sec.id} id="false-positives" className="ss-anchor">
                  <Section id={sec.id} title={sec.title} lead={sec.body}>
                    <ItemBlocks items={sec.items} k={sec.id} />
                    {sec.image ? <Figure img={sec.image} wide /> : null}
                  </Section>
                </div>
              );
            case "check-free":
              return (
                <div key={sec.id} id="our-methodology" className="ss-anchor">
                  <Section id={sec.id} title={sec.title} lead={sec.body} band>
                    <StepsList steps={sec.steps} k={sec.id} />
                    {sec.toolLine ? (
                      <p className="tool-note">{sec.toolLine}</p>
                    ) : null}
                    {sec.image ? <Figure img={sec.image} /> : null}
                  </Section>
                </div>
              );
            case "faq":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <FaqList faq={c.faq} k="accuracy" />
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

export default TurnitinAiDetectorAccuracyPage;
