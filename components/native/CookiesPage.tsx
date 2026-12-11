// Cookie Policy (/cookies/): the short, plain one — what the site sets
// (which is: as little as possible), what each thing is for, and how to
// clear it. It ends by handing the reader to the privacy policy, the
// document this one summarizes.

import { Fragment } from "react";
import { Section, Closing } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import {
  PageHero,
  ItemBlocks,
  Prose,
  type DocContent,
} from "./doc";

type CookiesContent = DocContent;

export function CookiesPage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as CookiesContent;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />

        {c.sections.map((sec) => {
          switch (sec.id) {
            case "what-we-set":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body} band>
                  <ItemBlocks items={sec.items} k={sec.id} />
                </Section>
              );
            case "clearing-cookies":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <ItemBlocks items={sec.items} k={sec.id} />
                </Section>
              );
            default:
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <Prose text={sec.body} k={`${sec.id}-body`} />
                  {sec.items ? <ItemBlocks items={sec.items} k={sec.id} /> : null}
                </Section>
              );
          }
        })}

        <Closing
          id="cookies-privacy"
          title={t.closeBackTitle}
          line={t.closeBackLine}
          action={
            <a className="ss-cta-primary" href={c.ctas?.[0]?.href ?? "/privacy/"}>
              {c.ctas?.[0]?.label ?? t.headerCta}
            </a>
          }
        />
      </main>
      <SiteFooter config={config} />
    </Fragment>
  );
}

export default CookiesPage;
