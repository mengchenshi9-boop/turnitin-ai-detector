// Refunds and Cancellations (/refund/): the buyer's two questions — what
// the refund policy covers, and how to cancel — answered as blocks, with
// what each paid plan covers beside them, and the page ends at the contact
// form, where a refund request actually happens.

import { Fragment } from "react";
import { Section, Closing } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import {
  PageHero,
  ItemBlocks,
  type DocContent,
} from "./doc";

type RefundContent = DocContent;

export function RefundPage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as RefundContent;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />

        {c.sections.map((sec) => {
          switch (sec.id) {
            case "refund-policy":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body} band>
                  <ItemBlocks items={sec.items} k={sec.id} />
                </Section>
              );
            case "how-to-cancel":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <ItemBlocks items={sec.items} k={sec.id} />
                </Section>
              );
            case "plans-covered":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <ItemBlocks items={sec.items} k={sec.id} />
                </Section>
              );
            default:
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  {sec.items ? <ItemBlocks items={sec.items} k={sec.id} /> : null}
                </Section>
              );
          }
        })}

        <Closing
          id="refund-contact"
          title={t.closeBackTitle}
          line={t.closeBackLine}
          action={
            <a className="ss-cta-primary" href={c.ctas?.[0]?.href ?? "/contact/"}>
              {c.ctas?.[0]?.label ?? t.headerCta}
            </a>
          }
        />
      </main>
      <SiteFooter config={config} />
    </Fragment>
  );
}

export default RefundPage;
