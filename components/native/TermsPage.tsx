// Terms of Use (/terms/): the long document gets an index — "On this page"
// beside the sections (sticky on a desktop, plain list on a phone), every
// link landing on its section's own anchor. Sections render in the copy's
// array order.

import { Fragment } from "react";
import { Section } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import {
  PageHero,
  Prose,
  ItemBlocks,
  type DocContent,
} from "./doc";

type TermsContent = DocContent;

export function TermsPage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as TermsContent;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />

        <div className="doc-cols">
          <nav className="doc-index" aria-label={t.onThisPage}>
            <h2>{t.onThisPage}</h2>
            {c.sections.map((sec) => (
              <a key={sec.id} href={`#${sec.id}`}>
                {sec.title}
              </a>
            ))}
          </nav>
          <div className="doc-main">
            {c.sections.map((sec) => (
              <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                {sec.body ? <Prose text={sec.body} k={`${sec.id}-body`} /> : null}
                {sec.items ? <ItemBlocks items={sec.items} k={sec.id} /> : null}
              </Section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </Fragment>
  );
}

export default TermsPage;
