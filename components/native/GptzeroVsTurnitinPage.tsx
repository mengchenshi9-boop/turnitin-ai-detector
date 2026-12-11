// GPTZero vs Turnitin (/gptzero-vs-turnitin/)
// The deciding question before a submission: which detector to run, and
// what the difference actually is. Composition: the two verdict columns
// side by side (where GPTZero is stronger), the deciding-facts table on
// the cream band, when-to-use-which as paired guidance, FAQ, and the page
// ends back at the tool — checking your own draft is the move either way.

import { Fragment } from "react";
import { Section, Closing } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import {
  PageHero,
  DataTable,
  ItemBlocks,
  FaqList,
  renderBody,
  type DocContent,
} from "./doc";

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
            case "where-gptzero-stronger":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <div className="split-2">
                    <ItemBlocks items={sec.items} k={sec.id} />
                  </div>
                </Section>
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

export default GptzeroVsTurnitinPage;
