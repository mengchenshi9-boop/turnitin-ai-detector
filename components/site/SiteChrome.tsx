// The site's shared header and footer, styled after the approved home
// comp (dark navy ground, cream card, amber accent, Bitter for the
// wordmark, Public Sans for everything else).
//
// Chrome contract kept:
// - exports SiteHeader and SiteFooter, each page renders them;
// - SiteHeader accepts an optional currentPath prop and calls usePathname,
//   so aria-current is correct wherever it renders;
// - config.nav is typed as { label: string; href: string }[] — no invented
//   nav type aliases;
// - nav links come from config.nav with aria-current on the active one;
// - the brand mark renders config.brandLogo when one is set, otherwise the
//   comp's own SVG mark;
// - footer groups come from config.footerGroups, the note from
//   config.footerNote;
// - a styled bar, spaced links, and a phone menu at 375px (styled
//   <details>, so the menus need no script beyond the router hook).

"use client";

import { usePathname } from "next/navigation";
import { SiteEvents } from "../SiteEvents";
import { uiStringsFor } from "@/lib/ui-strings";

const t = uiStringsFor("en");

function BrandMark({ size = 34 }: { size?: number }) {
  // The comp's mark: a cream rounded square, dark text lines, one amber swipe.
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 34 34"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1" y="1" width="32" height="32" rx="8" fill="var(--surface)" stroke="var(--line-soft)" strokeWidth="1" />
      <rect x="7" y="9" width="20" height="2.6" rx="1.3" fill="var(--ink)" />
      <rect x="7" y="14.4" width="13" height="2.6" rx="1.3" fill="var(--ink)" opacity="0.85" />
      <rect x="7" y="19.8" width="17" height="2.6" rx="1.3" fill="var(--ink)" opacity="0.7" />
      <rect x="7" y="25" width="20" height="3.4" rx="1.7" fill="var(--accent)" />
    </svg>
  );
}

export function SiteHeader({
  config,
  route,
  currentPath,
}: {
  config: {
    brandName?: string;
    brandLogo?: string | null;
    nav?: { label: string; href: string }[];
    footerGroups?: { title?: string; links: { label: string; href: string }[] }[];
  };
  route?: { path: string };
  currentPath?: string;
}) {
  const pathname = usePathname();
  const path = currentPath ?? route?.path ?? pathname ?? "/";
  const nav = config.nav ?? [];
  const guides =
    config.footerGroups?.find((group) => group.title?.toLowerCase() === "guides")?.links ?? [];
  const isActive = (href: string) => path === href || (href !== "/" && path.startsWith(href));
  const brandHref = "/";
  return (
    <header className="site-header">
      <SiteEvents />
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <div className="shell header-row">
        <a className="brand" href={brandHref} aria-label={`${config.brandName ?? "Turnitin AI Detector"} — home`}>
          {config.brandLogo ? (
            <img src={config.brandLogo} alt="" width={34} height={34} className="brand-img" />
          ) : (
            <BrandMark />
          )}
          <span className="brand-name">{config.brandName ?? "Turnitin AI Detector"}</span>
        </a>
        <nav className="header-links" aria-label={t.navLabel}>
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-end">
          <nav className="header-guides" aria-label={t.guidesNavLabel}>
            <details className="header-menu header-guides-menu">
              <summary>
                <span className="menu-word">{t.guidesLabel}</span>
                <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" focusable="false">
                  <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </summary>
              <div className="menu-sheet guides-sheet">
                {guides.map((item) => (
                  <a key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>
                    {item.label}
                  </a>
                ))}
              </div>
            </details>
          </nav>
          <a className="header-cta" href="/#tool">
            {t.headerCta}
          </a>
          <details className="header-menu">
            <summary aria-label={t.menuOpen}>
              <span className="menu-glyph" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="menu-word">{t.menuWord}</span>
            </summary>
            <div className="menu-sheet">
              {nav.map((item) => (
                <a key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>
                  {item.label}
                </a>
              ))}
              <a href="/#tool">{t.headerCta}</a>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({
  config,
}: {
  config: {
    brandName?: string;
    footerGroups?: { title?: string; links: { label: string; href: string }[] }[];
    footerNote?: string | null;
  };
}) {
  const groups = config.footerGroups ?? [];
  return (
    <footer className="site-footer">
      <SiteEvents />
      <div className="shell footer-grid">
        <div className="footer-brand">
          <div className="brand footer-brand-row">
            <BrandMark size={30} />
            <span className="brand-name">{config.brandName ?? "Turnitin AI Detector"}</span>
          </div>
          {config.footerNote ? <p className="footer-note">{config.footerNote}</p> : null}
          <p className="footer-smallprint">{t.footerSmallprint}</p>
        </div>
        {groups.map((group, i) => (
          <nav className="footer-col" key={group.title ?? i} aria-label={group.title ?? undefined}>
            {group.title ? <h2 className="footer-title">{group.title}</h2> : null}
            {group.links.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
        ))}
      </div>
      <div className="shell footer-legal">
        <span>{t.footerDisclaimer}</span>
        <span className="footer-credit">
          {t.footerCreditPrefix}{" "}
          <a href="https://shipsite.ai" rel="noopener noreferrer">
            ShipSite
          </a>
        </span>
      </div>
    </footer>
  );
}

export default function SiteChrome() {
  return null;
}
