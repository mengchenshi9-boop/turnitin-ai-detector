// About This Site (/about/)
// The trust page: who runs the site, how its estimate is made, what the
// score means and what this site will not do. Same family as the accuracy
// page: hero, cream-banded cards, prose sections, back to the tool.

import { Fragment, type ReactNode } from "react";
import { Section, Closing } from "../../components/Layout";
import { SiteHeader, SiteFooter } from "../../components/site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { PageHero, ItemBlocks, renderBody, type DocContent } from "./doc";

type AboutContent = DocContent;

// The copy names the site's own routes by path ("/pricing/"); render each as
// the working link to that page, words unchanged.
const PATH_RE = /(\/(?:[a-z0-9-]+\/)*[a-z0-9-]*\/?)/g;
function withRouteLinks(nodes: ReactNode[]): ReactNode[] {
  return nodes.map((node, i) => {
    if (typeof node !== "string") return node;
    const parts = node.split(PATH_RE);
    if (parts.length === 1) return node;
    return parts.map((part, j) =>
      j % 2 === 1 && part !== "/" ? (
        <a key={`${i}-${j}`} href={part}>
          {part}
        </a>
      ) : (
        <Fragment key={`${i}-${j}`}>{part}</Fragment>
      ),
    );
  });
}

export function AboutPage({
  route,
  content,
  config,
}: {
  route: import("../../lib/content").Route;
  content: import("../../lib/content").PageContent;
  config: import("../../lib/content").SiteConfig;
}) {
  const t = uiStringsFor("en");
  const c = content as unknown as AboutContent;

  return (
    <Fragment>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <PageHero c={c} />

        {c.sections.map((sec) => (
          <Section
            key={sec.id}
            id={sec.id}
            title={sec.title}
            lead={sec.body}
            band={sec.id === "what-the-score-means" || sec.id === "how-the-estimate-is-made"}
          >
            {sec.items ? <ItemBlocks items={sec.items} k={sec.id} /> : null}
            {!sec.items ? <p>{withRouteLinks(renderBody(sec.body ?? "", sec.id))}</p> : null}
          </Section>
        ))}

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

export default AboutPage;
