// Contact (/contact/): the form lands where the eye does — cream card
// directly under the headline — then what to write about, the one honest
// boundary (no connection to Turnitin), and how to write so a reply is
// possible. Retention is stated on the form itself, in the policy's words.

import { Fragment } from "react";
import { Section } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import ContactForm from "../../components/site/ContactForm";
import { uiStringsFor } from "../../lib/ui-strings";
import {
  PageHero,
  ItemBlocks,
  Prose,
  type DocContent,
} from "./doc";

type ContactContent = DocContent;

export function ContactPage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as ContactContent;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />

        <Section id="send" title={t.contactFormTitle} band>
          <ContactForm strings={t} />
        </Section>

        {c.sections.map((sec) => {
          switch (sec.id) {
            case "what-to-write-about":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <ItemBlocks items={sec.items} k={sec.id} />
                </Section>
              );
            case "what-we-cannot-help-with":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body} band>
                  <ItemBlocks items={sec.items} k={sec.id} />
                </Section>
              );
            case "how-to-write":
              return (
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body}>
                  <Prose text={sec.body} k={`${sec.id}-body`} />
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
      </main>
      <SiteFooter config={config} />
    </Fragment>
  );
}

export default ContactPage;
