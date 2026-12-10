// The selling funnel's one browser delegate, from the plan
// (.shipsite/plan/owner-accounts.md, "The selling funnel"), unchanged in
// behaviour: it reports paywall_shown for every [data-shipsite-paywall]
// card that becomes visible and cta_click for every [data-shipsite-cta],
// and decorates same-origin CTA links with sfr/offer/variant/moment.
// Installed once, beside the site's event helper (FunnelDelegate.tsx).

type Track = (name: string, props?: Record<string, unknown>) => void;

type FunnelState = {
  version: string;
  ref: string;
  events: { name: string; props: Record<string, unknown>; at: string }[];
};

export function installShipsiteFunnel(track: Track): FunnelState | null {
  if (typeof window === "undefined" || typeof document === "undefined") return null;
  const w = window as typeof window & { __shipsiteFunnel?: FunnelState };
  if (w.__shipsiteFunnel) return w.__shipsiteFunnel;
  const MOMENTS = ["wait", "limit", "result", "export", "return", "page"];
  const TAG = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;
  const VARIANT = /^(?:[a-z0-9][a-z0-9_.-]{0,39}|[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7}(?:,[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7})*)$/;
  const ref = Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  const state: FunnelState = { version: "selling-funnel.v1", ref, events: [] };
  w.__shipsiteFunnel = state;
  function own(el: Element): Record<string, string> {
    const out: Record<string, string> = {};
    const moment = el.getAttribute("data-shipsite-moment");
    if (moment && MOMENTS.indexOf(moment) >= 0) out.moment = moment;
    const offer = el.getAttribute("data-shipsite-offer");
    if (offer && TAG.test(offer)) out.offer_id = offer;
    const variant = el.getAttribute("data-shipsite-variant");
    if (variant && variant.length <= 80 && VARIANT.test(variant)) out.variant = variant;
    return out;
  }
  function tagsOf(el: Element): Record<string, string> {
    const out = own(el);
    const wall = el.closest("[data-shipsite-paywall]");
    if (wall && wall !== el) {
      const wallProps = own(wall);
      for (const key in wallProps) if (!(key in out)) out[key] = wallProps[key];
    }
    return out;
  }
  function report(name: string, props: Record<string, string>) {
    const body: Record<string, unknown> = { ...props, ref };
    state.events.push({ name, props: body, at: new Date().toISOString() });
    try {
      track(name, body);
    } catch {
      // a throwing track helper must not break the funnel
    }
  }
  function decorate(a: Element) {
    const href = a.getAttribute("href");
    if (!a.getAttribute || !href) return;
    try {
      const url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      const t = tagsOf(a);
      url.searchParams.set("sfr", ref);
      if (t.offer_id) url.searchParams.set("offer", t.offer_id);
      if (t.variant) url.searchParams.set("variant", t.variant);
      if (t.moment) url.searchParams.set("moment", t.moment);
      const next = url.pathname + url.search + url.hash;
      if (href !== next) a.setAttribute("href", next);
    } catch {
      // an unparsable href is left alone
    }
  }
  function shown(el: Element): boolean {
    if (el.closest("[hidden]") || el.closest('[aria-hidden="true"]')) return false;
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity || 1) > 0;
  }
  const showing = new WeakSet<Element>();
  function scan() {
    document.querySelectorAll("[data-shipsite-paywall]").forEach((el) => {
      const now = shown(el);
      if (now && !showing.has(el)) {
        showing.add(el);
        report("paywall_shown", tagsOf(el));
      } else if (!now && showing.has(el)) {
        showing.delete(el);
      }
    });
    document.querySelectorAll("a[data-shipsite-cta]").forEach(decorate);
  }
  document.addEventListener(
    "click",
    (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const el = target ? target.closest("[data-shipsite-cta]") : null;
      if (!el) return;
      const a = el.closest("a[href]");
      if (a) decorate(a);
      report("cta_click", tagsOf(el));
    },
    true,
  );
  let pending = false;
  function later() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      scan();
    });
  }
  new MutationObserver(later).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["hidden", "class", "style", "open", "data-state", "aria-hidden"],
  });
  // A card that fades or grows in becomes visible after its last mutation: read it again when the motion ends.
  document.addEventListener("transitionend", later, true);
  document.addEventListener("animationend", later, true);
  window.addEventListener("load", later);
  scan();
  return state;
}
