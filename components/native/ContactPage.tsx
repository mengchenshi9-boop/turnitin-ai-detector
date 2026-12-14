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

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// "2026-12-11" → "December 11, 2026". Formatted from the string's own
// parts so the static build shows the same date in every timezone.
function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? `${MONTHS[m - 1]} ${d}, ${y}` : iso;
}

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
  const updated = (route as { lastModified?: string }).lastModified;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />
        {/* Strategy commits show_last_updated: the date the page was last
            reviewed, as a real <time> element. */}
        {updated ? (
          <p className="table-note">
            Page last updated <time dateTime={updated}>{formatDate(updated)}</time>
          </p>
        ) : null}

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
                <Section key={sec.id} id={sec.id} title={sec.title} lead={sec.body} />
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
