"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";

// The site's shared chrome: a thin header (square brand mark + wordmark left,
// the nav links grouped close, a quiet "check your draft" link far right) and
// a footer band one tone darker than the page. Every top-level page the site
// publishes is reachable from this header or the footer. The site launches
// free-first: no sign-in entry and nothing bought from the header; checkout
// and sign-in controls come back when the owner connects them.

type ChromeProps = { route: Route; config: SiteConfig; currentPath?: string };

function normalized(path: string): string {
  const clean = (path || "/").split("#")[0].split("?")[0];
  if (clean === "" || clean === "/") return "/";
  return clean.endsWith("/") ? clean : `${clean}/`;
}

function isCurrent(href: string, here: string): boolean {
  const target = normalized(href);
  if (target === "/") return here === "/";
  return here === target;
}

function navHref(href: string): string {
  // "Home" points at the tool anchor on the home page so the link lands
  // where the visitor acts, never at a bare reload.
  return normalized(href) === "/" ? "/#check" : href;
}

/** Header: brand left, nav grouped close, a quiet tool link far right. */
export function SiteHeader({ route, config, currentPath }: ChromeProps) {
  const t = uiStringsFor(config.language || "en");
  const nav = config.nav ?? [];
  const pathname = usePathname();
  const here = normalized(currentPath ?? pathname ?? route.path);

  // The site's own page-view beacon: the first page view of a browser tab (or
  // a view arriving from another host) is marked as an entrance, so the
  // owner's visit counts read from the site's own event record.
  useEffect(() => {
    try {
      let entrance = false;
      try {
        entrance = !sessionStorage.getItem("pv-entered");
      } catch {
        entrance = true;
      }
      try {
        const refHost = document.referrer ? new URL(document.referrer).host : "";
        if (refHost && refHost !== window.location.host) entrance = true;
      } catch {
        // opaque referrer: keep the tab flag
      }
      if (!entrance) return;
      try {
        sessionStorage.setItem("pv-entered", "1");
      } catch {
        // storage blocked: still count this view as an entrance
      }
      const path = normalized(window.location.pathname);
      const w = window as unknown as { __pvSent?: Set<string> };
      if (!w.__pvSent) w.__pvSent = new Set();
      if (w.__pvSent.has(path)) return;
      w.__pvSent.add(path);
      void fetch("/api/_site/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "page_view", path, props: { entrance: true } }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      // analytics never blocks the page
    }
  }, []);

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
              aria-current={isCurrent(item.href, here) ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="who">
          <a className="nav-quiet nav-only" href="/#check">{t.headerCheckCta}</a>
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
                  aria-current={isCurrent(item.href, here) ? "page" : undefined}
                >
                  {item.label}
                </a>
              ))}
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
          <a href="https://shipsite.ai">Made with ShipSite.ai</a>
        </div>
      </div>
    </footer>
  );
}
