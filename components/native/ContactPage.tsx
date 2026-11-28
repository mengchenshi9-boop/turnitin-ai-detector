import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { renderInline } from "../../lib/md-inline";
import { uiStringsFor } from "../../lib/ui-strings";
import { ContactForm } from "./tools/ContactForm";
import type { NativeRouteProps } from "./registry";

export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections ?? [];
  const [whatToWrite, cannotHelp] = sections;
  const dateModified = (content.schema as { dateModified?: string } | undefined)?.dateModified;

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <div className="wrap section page-head">
          <h1>{content.h1}</h1>
          <p className="lede">{renderInline(content.heroText)}</p>
          {dateModified && (
            <p className="table-note">
              Updated <time dateTime={dateModified}>{new Date(dateModified + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time>
            </p>
          )}
        </div>

        <div className="wrap section">
          <div className="form-shell">
            <ContactForm strings={t} />
          </div>
        </div>

        <div className="wrap section" id={whatToWrite?.id}>
          {whatToWrite?.title ? <h2 className="measure-720">{whatToWrite.title}</h2> : null}
          <div className="what-grid">
            {(whatToWrite?.items ?? []).map((it, i) => (
              <div className="what-card" key={i}>
                <h3>{it.title}</h3>
                <p>{renderInline(it.body)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="wrap section reading" id={cannotHelp?.id}>
          {cannotHelp?.title ? <h2>{cannotHelp.title}</h2> : null}
          {cannotHelp?.body ? <p>{renderInline(cannotHelp.body)}</p> : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
