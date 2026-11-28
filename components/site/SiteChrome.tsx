import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { EventReporter } from "./EventReporter";

// The site's shared chrome: a thin header (square brand mark + wordmark left,
// the nav links grouped close, Your Account far right) and a footer band one
// tone darker than the page. Every top-level page the site publishes is
// reachable from this header or the footer.

type ChromeProps = { route: Route; config: SiteConfig };

function normalized(path: string): string {
  const clean = (path || "/").split("#")[0].split("?")[0];
  if (clean === "" || clean === "/") return "/";
  return clean.endsWith("/") ? clean : `${clean}/`;
}

function isCurrent(href: string, route: Route): boolean {
  const target = normalized(href);
  const here = normalized(route.path);
  if (target === "/") return here === "/";
  return here === target;
}

function navHref(href: string): string {
  // "Home" points at the tool anchor on the home page so the link lands
  // where the visitor acts, never at a bare reload.
  return normalized(href) === "/" ? "/#check" : href;
}

/** Header: brand left, nav grouped close, sign-in and account far right. */
export function SiteHeader({ route, config }: ChromeProps) {
  const t = uiStringsFor(config.language || "en");
  const nav = config.nav ?? [];
  return (
    <header className="site-header">
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <div className="wrap hrow">
        <a className="brand" href={navHref(nav.find((item) => normalized(item.href) === "/")?.href ?? "/")}>
          {config.brandLogo ? <img src={config.brandLogo} alt="" width={28} height={28} /> : null}
          <span className="brand-name">{config.brandName}</span>
        </a>
        <nav className="links" aria-label="Primary">
          {nav.map((item) => (
            <a
              key={item.href}
              href={navHref(item.href)}
              aria-current={isCurrent(item.href, route) ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="who">
          <a className="nav-quiet nav-only" href="/api/auth/google/start" data-shipsite-google-login>
            {t.signIn}
          </a>
          <details className="menu">
            <summary className="menu-btn" aria-label={t.menuLabel}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <rect x="2" y="4" width="16" height="2.4" rx="1.2" fill="currentColor" />
                <rect x="2" y="9" width="16" height="2.4" rx="1.2" fill="currentColor" />
                <rect x="2" y="14" width="16" height="2.4" rx="1.2" fill="currentColor" />
              </svg>
            </summary>
            <div className="menu-panel">
              {nav.map((item) => (
                <a
                  key={item.href}
                  href={navHref(item.href)}
                  aria-current={isCurrent(item.href, route) ? "page" : undefined}
                >
                  {item.label}
                </a>
              ))}
              <a href="/api/auth/google/start" data-shipsite-google-login>{t.signIn}</a>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

/** Footer: the config's groups, the independence note, and the smallprint. */
export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          {groups.map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="smallprint">
          <span>© {year} {config.brandName}</span>
          {config.footerNote ? <span>{config.footerNote}</span> : null}
        </div>
      </div>
      <EventReporter />
    </footer>
  );
}
