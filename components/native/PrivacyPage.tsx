// Privacy Policy (/privacy/): the legal document as a numbered sequence —
// one edge, one rhythm, the device-at-night figure carrying the on-device
// promise. Sections render in the copy's array order.

import { Fragment } from "react";
import { Section } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import {
  PageHero,
  Prose,
  ItemBlocks,
  Figure,
  type DocContent,
} from "./doc";

type PrivacyContent = DocContent;

export function PrivacyPage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as PrivacyContent;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />

        {/* Each section's body renders once: as the section lead, or as a
            paragraph beside its item blocks when a section has them. */}
        <div className="legal-doc">
          {c.sections.map((sec) => (
            <Section
              key={sec.id}
              id={sec.id}
              title={sec.title}
              lead={sec.items ? undefined : sec.body}
            >
              {sec.items ? <Prose text={sec.body} k={`${sec.id}-body`} /> : null}
              {sec.items ? <ItemBlocks items={sec.items} k={sec.id} /> : null}
              {sec.image ? <Figure img={sec.image} wide /> : null}
            </Section>
          ))}
        </div>
      </main>
      <SiteFooter config={config} />
    </Fragment>
  );
}

export default PrivacyPage;
