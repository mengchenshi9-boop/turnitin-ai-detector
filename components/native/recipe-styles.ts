// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = `/* Self-hosted fonts (public/fonts/), loaded only when used. */
@font-face{font-family:'Public Sans';font-style:normal;font-weight:400;font-display:swap;src:url(/fonts/public-sans-400.woff2) format('woff2');}
@font-face{font-family:'Public Sans';font-style:normal;font-weight:600;font-display:swap;src:url(/fonts/public-sans-600.woff2) format('woff2');}
@font-face{font-family:'Public Sans';font-style:normal;font-weight:700;font-display:swap;src:url(/fonts/public-sans-700.woff2) format('woff2');}
@font-face{font-family:'Bitter';font-style:normal;font-weight:600;font-display:swap;src:url(/fonts/bitter-600.woff2) format('woff2');}
@font-face{font-family:'Bitter';font-style:normal;font-weight:700;font-display:swap;src:url(/fonts/bitter-700.woff2) format('woff2');}

:root{--background:#131C2A;--panel:#F6F1E4;--panel-alt:#E9E2CF;--surface:var(--panel);--surface-alt:var(--panel-alt);--text:#EDF1F5;--text-dim:#B9C1CE;--ink:#1C2433;--ink-soft:#43506B;--accent:#F2B33D;--accent-deep:#DD9C1E;--accent-press:#C7891A;--gold-ink:#8F6205;--accent-ink:var(--gold-ink);--accent-muted:#AD955F;--paper:#FFFFFF;--on-accent:#1C2433;--mark:rgba(242,179,61,.32);--radius:14px;--radius-small:10px;--radius-control:10px;--line:#5F6B7E;--line-soft:#B9B29C;--text-muted:var(--text-dim);--band:#1A2434;--card:#1A2434;--footer-bg:#0F1622;color-scheme:dark;}
body{background:var(--background);color:var(--text);font-family:'Public Sans',system-ui,sans-serif;line-height:1.6;font-size:16px;}
h1,h2,h3{font-family:'Bitter',Georgia,serif;font-weight:600;letter-spacing:-0.01em;text-wrap:balance;}
p,li{text-wrap:pretty;}
::selection{background:var(--accent);color:var(--on-accent);}

/* Base: the reset the look assumes (the page ships no utility framework). */
*,*::before,*::after{box-sizing:border-box;}
html{scroll-behavior:smooth;}
body{margin:0;}
h1,h2,h3,h4,p,figure,blockquote,dl,dd{margin-block:0;}
img,svg,video{display:block;max-inline-size:100%;}
main{display:block;}
#main{scroll-margin-block-start:72px;}
a{color:var(--text-dim);}
main a:not([class]){color:var(--accent-deep);text-decoration:underline;text-underline-offset:3px;}
main a:not([class]):hover{color:var(--accent);}
:focus-visible{outline:3px solid var(--text);outline-offset:2px;border-radius:4px;}
.ss-tool :focus-visible,.ss-closing :focus-visible,.menu-sheet :focus-visible,.site-footer :focus-visible{outline-color:var(--ink);}
.visually-hidden{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto;}}

/* Primary action: one amber fill, same shape and hue in every state. */
.ss-primary{background:var(--accent);color:var(--on-accent);border:2px solid var(--ink);border-radius:10px;min-height:48px;padding:0 24px;font-weight:600;font-size:16px;cursor:pointer;transition:background 160ms cubic-bezier(0.3,0,0.2,1),transform 120ms;}
.ss-primary:hover{background:var(--accent-deep);}
.ss-primary:active{background:var(--accent-press);transform:translateY(2px);}
.ss-primary:focus-visible{outline:2px solid var(--ink);outline-offset:2px;}
.ss-primary[aria-disabled='true']{background:var(--accent-muted);color:var(--on-accent);border-color:#5A5F6B;cursor:not-allowed;transform:none;}
.ss-primary[aria-disabled='true']:hover{background:var(--accent-muted);}

/* Quiet links (secondary actions) on the cream tool card. */
.ss-link{background:none;border:none;color:var(--ink-soft);text-decoration:underline;text-underline-offset:3px;font-size:15px;padding:12px 4px;cursor:pointer;transition:color 160ms,background 160ms;font-family:inherit;}
.ss-link:hover{color:var(--ink);background:var(--surface-alt);}
.ss-link:active{color:var(--ink);background:#DDD5BE;}
.ss-link:focus-visible{outline:2px solid var(--accent-deep);outline-offset:2px;}

/* Outline secondary button, one family with the fields. */
.ss-secondary{background:transparent;color:var(--ink);border:1.5px solid var(--ink);border-radius:10px;min-height:44px;padding:8px 18px;font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:background 160ms;}
.ss-secondary:hover{background:var(--surface-alt);}
.ss-secondary:active{background:#DDD5BE;}
.ss-secondary:focus-visible{outline:3px solid var(--accent-deep);outline-offset:2px;}

.ss-field-control{background:#FFFFFF;color:var(--ink);border:1.5px solid var(--line);border-radius:10px;min-height:48px;padding:12px 14px;font:inherit;font-size:16px;width:100%;box-sizing:border-box;}
.ss-field-control:hover{border-color:#3D4859;}
.ss-field-control:focus-visible{outline:3px solid var(--ink);outline-offset:2px;border-color:var(--accent-deep);box-shadow:0 0 0 2px rgba(221,156,30,.4);}
select.ss-field-control{appearance:none;padding-right:36px;background-image:none;}
textarea.ss-field-control{min-height:11rem;resize:vertical;line-height:1.55;}
input[type=range].ss-field-control{appearance:none;height:6px;border-radius:3px;background:#C9C2AE;border:none;padding:0;min-height:0;}
input[type=range].ss-field-control::-webkit-slider-thumb{appearance:none;width:22px;height:22px;border-radius:50%;background:var(--accent);border:2px solid var(--ink);}
input[type=checkbox],input[type=radio]{accent-color:var(--accent);width:18px;height:18px;}
.ss-tool{color-scheme:light;}

.ss-drop{border:1.5px dashed var(--line);border-radius:14px;background:#FFFFFF;color:var(--ink);padding:28px 20px;text-align:center;transition:border-color 160ms;}
.ss-drop:hover,.ss-drop.is-dragover{border-color:var(--accent-deep);border-style:solid;}

@keyframes result-in{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}
.result-panel[data-tool-output]{animation:result-in 240ms cubic-bezier(0.3,0,0.2,1);}
@media (prefers-reduced-motion:reduce){.result-panel[data-tool-output],html[data-state='result'] .ss-result{animation:none;}}

.ss-alert{background:#F4DFAE;color:var(--ink);border:2px solid var(--accent-press);border-radius:10px;padding:14px 16px;font-size:15px;margin-top:16px;}

.ss-tool{background:var(--surface);color:var(--ink);border-radius:14px;padding:20px;}
.ss-tool-note{font-size:14px;color:var(--ink-soft);} .ss-legend{font-size:14px;color:var(--ink-soft);}

/* ── Skip link and shell ─────────────────────────────────────────────── */
.skip-link{position:absolute;left:16px;top:-64px;z-index:100;background:var(--accent);color:var(--on-accent);font-weight:600;padding:12px 18px;border-radius:10px;text-decoration:none;transition:top 120ms;}
.skip-link:focus{top:12px;}
.shell{inline-size:min(1200px,100% - 2*var(--space-s-l,2rem));margin-inline:auto;}

/* ── Header: one dark bar, brand left, links grouped, action right ───── */
.site-header{position:sticky;top:0;z-index:30;background:rgba(19,28,42,.92);backdrop-filter:blur(10px);border-block-end:1px solid rgba(95,107,126,.28);box-shadow:0 8px 24px rgba(8,12,20,.35);}
.header-row{display:flex;align-items:center;gap:var(--space-s,1rem);min-height:64px;}
.brand{display:inline-flex;align-items:center;gap:10px;min-height:44px;text-decoration:none;}
.brand-img{border-radius:8px;}
.brand-name{font-family:'Bitter',Georgia,serif;font-weight:700;font-size:1.05rem;letter-spacing:-.01em;color:var(--text);white-space:nowrap;}
.header-links{display:flex;align-items:center;gap:var(--space-2xs-xs,.5rem);margin-inline-start:auto;}
.header-links a{color:var(--text-dim);font-size:15px;text-decoration:none;padding:10px 12px;min-height:44px;display:inline-flex;align-items:center;border-radius:8px;transition:color 150ms,background 150ms;}
.header-links a:hover{color:var(--text);background:rgba(242,179,61,.14);}
.header-links a[aria-current='page']{color:var(--accent);font-weight:600;}
.header-end{display:flex;align-items:center;gap:var(--space-2xs,.5rem);}
.header-guides{display:flex;}
.header-menu{position:relative;}
.header-menu>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 14px;border-radius:10px;color:var(--text-dim);font-size:15px;font-weight:600;transition:color 150ms,background 150ms;}
.header-menu>summary::-webkit-details-marker{display:none;}
.header-menu>summary:hover{color:var(--text);background:rgba(242,179,61,.14);}
.menu-glyph{display:inline-flex;}
.menu-sheet{position:absolute;top:calc(100% + 10px);right:0;z-index:40;display:flex;flex-direction:column;min-inline-size:15rem;padding:8px;background:var(--surface);color:var(--ink);border-radius:12px;box-shadow:0 16px 40px rgba(8,12,20,.45);}
.menu-sheet a{display:flex;align-items:center;min-height:44px;padding:8px 14px;border-radius:8px;color:var(--ink);font-size:15px;text-decoration:none;white-space:nowrap;transition:background 150ms;}
.menu-sheet a:hover{background:var(--surface-alt);}
.guides-sheet{min-inline-size:16.5rem;}
.header-cta{display:inline-flex;align-items:center;min-height:44px;padding:9px 18px;border-radius:10px;background:var(--accent);color:var(--on-accent);font-weight:600;font-size:15px;text-decoration:none;border:2px solid var(--ink);transition:background 150ms,transform 120ms;}
.header-cta:hover{background:var(--accent-deep);}
.header-cta:active{background:var(--accent-press);transform:translateY(1px);}
@media (max-width:47.99rem){.header-cta{display:none;}}
.header-cta:focus-visible{outline:3px solid var(--text);outline-offset:2px;}
@media (min-width:64rem){.header-menu:not(.header-guides-menu){display:none;}}
@media (max-width:63.99rem){.header-links,.header-guides{display:none;}.header-end{margin-inline-start:auto;}}

/* ── Hero and the real counter ───────────────────────────────────────── */
.ss-hero-lead,.ss-head .ss-lead{color:var(--text-dim);max-inline-size:70ch;text-wrap:balance;}
/* Reading prose keeps a 45–90 character line (QA A30): an 880px column ran ~95–111 characters
   a line at the 18px body size, so flow paragraphs — including item bodies in .limit-item and
   .faq-item — cap at 64ch (≈700px ≈ 87 characters at 18px). Tool internals, tables, point and
   step cards already sit in their own narrower columns and are excluded. */
.ss-body :where(p){max-inline-size:64ch;}
.ss-hero-intro>p{max-inline-size:64ch;}
.ss-body :where(.ss-tool,.ss-scroll,.ss-points,.step,.tier-body) :where(p){max-inline-size:none;}
.ss-count{margin:0;font-size:14px;color:var(--text-dim);font-variant-numeric:tabular-nums;}

/* ── Tool internals (on the cream card) ──────────────────────────────── */
.tool-head{display:flex;flex-direction:column;gap:3px;}
.tool-label{font-weight:600;font-size:15px;color:var(--ink);}
.tool-hint,.tool-note{font-size:14px;color:var(--ink-soft);}
.tool-tools{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2xs,.5rem) var(--space-s,1rem);}
.tool-count{font-size:14px;color:var(--ink-soft);font-variant-numeric:tabular-nums;}
.capability-actions{align-items:stretch;}
.tool-card textarea{inline-size:100%;background:var(--paper);color:var(--ink);border:1.5px solid var(--ink-soft);border-radius:10px;padding:10px 12px;}
.analyze-btn{inline-size:100%;}
@media (min-width:64rem){.capability-actions{align-items:flex-start;}.analyze-btn{inline-size:auto;min-inline-size:17rem;}}
.tool-progress{display:flex;flex-direction:column;gap:8px;margin-block-start:var(--ss-related,var(--space-s,1rem));}
.tool-stage{font-size:14px;color:var(--ink-soft);min-height:1.4em;}
.ss-progressbar{block-size:10px;border-radius:999px;background:#E3DBC4;overflow:hidden;}
.ss-progressbar-fill{block-size:100%;border-radius:999px;background:var(--ink);transition:inline-size 300ms cubic-bezier(0.3,0,0.2,1);}
.ss-error{margin-block-start:var(--ss-related,var(--space-s,1rem));}
.tool-result{margin-block-start:0.25rem;}
.result-panel{background:var(--paper);border-radius:12px;padding:10px 16px;display:flex;flex-direction:column;gap:0.625rem;}
.score-head{display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem 32px;}
.score-num{font-family:'Bitter',Georgia,serif;font-weight:700;font-size:clamp(2.7rem,6vw,3.3rem);line-height:1;color:var(--accent-ink);font-variant-numeric:tabular-nums;}
.score-swipe{display:inline-block;background:var(--mark);color:var(--ink);border-radius:999px;padding:4px 14px;font-size:15px;font-weight:600;}
.score-side{display:flex;flex-direction:column;gap:4px;justify-content:center;}
.result-label{font-size:13px;font-weight:600;letter-spacing:0;color:var(--ink-soft);}
.score-band{align-self:flex-start;border-radius:999px;padding:4px 14px;font-size:14px;font-weight:600;background:var(--surface-alt);color:var(--ink);}
.score-band[data-band='mixed']{background:#F4DFAE;color:var(--ink);}
.score-band[data-band='ai'],.score-band[data-band='high']{background:var(--ink);color:var(--surface);}
.score-meta{font-size:14px;color:var(--ink-soft);font-variant-numeric:tabular-nums;}
.score-note{font-size:14px;color:var(--ink-soft);}
.score-disclaimer{font-size:13px;color:var(--ink-soft);}
.marked-text{background:var(--paper);border:1.5px solid var(--surface-alt);border-radius:10px;padding:10px 14px;font-size:15px;line-height:1.5;max-block-size:9rem;overflow:auto;}
.marked-text mark{background:var(--mark);color:inherit;border-radius:3px;padding:0 2px;}
.marked-legend{font-size:13px;color:var(--ink-soft);}
.flagged-block{display:flex;flex-direction:column;gap:6px;}
.flagged-title{font-size:14px;font-weight:600;color:var(--ink);}
.flagged-list{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none;}
.flagged-sentence{background:#F4DFAE;border-inline-start:3px solid var(--accent-press);border-radius:8px;padding:7px 12px;font-size:15px;}
.pattern-list{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none;}
.pattern-list span{background:var(--surface-alt);color:var(--ink-soft);border-radius:999px;padding:2px 10px;font-size:13px;}
.flagged-none{font-size:14px;color:var(--ink-soft);}
.score-actions{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-s,1rem);}
.copy-status{font-size:13px;color:var(--ink-soft);min-height:1.2em;}
.tool-foot{display:flex;flex-direction:column;gap:2px;border-block-start:0;padding-block-start:0.25rem;}
.tool-samples{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2xs,.5rem);}
.samples-label{font-size:14px;font-weight:600;color:var(--ink);}
.samples-credit{width:auto;font-size:13px;color:var(--ink-soft);}

/* ── Sections below the tool ─────────────────────────────────────────── */
.ss-section h2,.ss-section h1{color:var(--text);}
.ss-section.ss-band{background:var(--band);}
.ss-band .ss-lead{color:var(--text-dim);}
.ss-closing.ss-band{background:var(--surface);color:var(--ink);}
.ss-closing.ss-band h2{color:var(--ink);}
.ss-closing.ss-band .ss-lead{color:var(--ink-soft);}
.ss-points>li{color:var(--text);}
.ss-cards>*{background:var(--card);border-radius:14px;padding:22px 24px;display:flex;flex-direction:column;gap:var(--ss-related,var(--space-s,1rem));}
.ss-cards h3{font-size:1.05rem;color:var(--text);}
.ss-cards p,.ss-cards li{color:var(--text-dim);font-size:15px;}
.steps-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(15rem,1fr));gap:var(--ss-group,var(--space-l,2rem));}
.step{background:var(--card);border-radius:14px;padding:22px 24px;display:flex;flex-direction:column;gap:10px;}
.step-num{font-weight:700;font-size:15px;color:var(--accent);font-variant-numeric:tabular-nums;}
.step p{color:var(--text-dim);font-size:15px;}
.limit-item{display:grid;grid-template-columns:minmax(9rem,14rem) minmax(0,1fr);gap:var(--space-xs,.75rem) var(--space-l,2rem);padding-block:var(--space-xs,.75rem);}
.limit-item strong{color:var(--text);font-size:15px;}
.limit-item span{color:var(--text-dim);font-size:15px;}
.table-note{font-size:14px;color:var(--text-dim);}
.ss-scroll table{border-collapse:collapse;inline-size:100%;font-size:15px;}
.ss-scroll th,.ss-scroll td{padding:10px 14px;text-align:start;border-block-end:1px solid rgba(95,107,126,.3);}
.ss-scroll th{font-weight:600;color:var(--ink-soft);font-size:14px;}
.ss-scroll td{color:var(--ink);}
.faq-list{display:flex;flex-direction:column;gap:var(--space-xs,.75rem);}
/* FAQ items are quiet open cards: the question is an h3, the answer a p. */
.faq-item{background:var(--card);border-radius:12px;padding:16px 18px;}
.faq-item h3{margin:0 0 8px;font-size:16px;font-weight:600;color:var(--text);line-height:1.45;}
.faq-item>p{margin:0;padding:0;color:var(--text-dim);max-inline-size:64ch;}
blockquote{border-inline-start:3px solid var(--accent);padding-inline-start:18px;color:var(--text-dim);}
code{font-size:14px;background:var(--card);border-radius:6px;padding:2px 6px;}
.ss-cta-primary{display:inline-flex;align-items:center;min-height:48px;padding:13px 26px;border-radius:10px;background:var(--accent);color:var(--on-accent);font-weight:600;font-size:16px;text-decoration:none;border:2px solid var(--ink);transition:background 150ms,transform 120ms;}
.ss-cta-primary:hover{background:var(--accent-deep);}
.ss-cta-primary:active{background:var(--accent-press);transform:translateY(2px);}
.ss-cta-quiet{color:var(--text-dim);font-size:15px;text-decoration:underline;text-underline-offset:3px;padding:12px 4px;}
.ss-cta-quiet:hover{color:var(--text);}
/* On a cream band the quiet CTA takes the page's ink, not the ground-level grey. */
.ss-band .ss-cta-quiet{color:var(--ink-soft);}
.ss-band .ss-cta-quiet:hover{color:var(--ink);}

/* ── Footer: darker step of the page ground ──────────────────────────── */
.site-footer{background:var(--footer-bg);padding-block:var(--space-xl,3rem) var(--space-l,2rem);}
.footer-grid{display:grid;grid-template-columns:minmax(14rem,1.4fr);gap:var(--ss-group,var(--space-l,2rem)) var(--space-l,2rem);}
@media (min-width:48rem){.footer-grid{grid-template-columns:minmax(14rem,1.4fr) repeat(2,minmax(10rem,1fr));}}
.footer-brand{display:flex;flex-direction:column;align-items:flex-start;gap:10px;}
.footer-brand-row .brand-name{font-size:1rem;}
.footer-note{font-size:14px;color:var(--text-dim);max-inline-size:34ch;}
.footer-smallprint{font-size:13px;color:var(--text-dim);}
.footer-col{display:flex;flex-direction:column;align-items:flex-start;gap:10px;}
.footer-title{font-family:inherit;font-size:14px;font-weight:600;color:var(--text-dim);}
.footer-col a{color:var(--text-dim);font-size:15px;text-decoration:none;padding:4px 0;min-height:28px;display:inline-flex;align-items:center;transition:color 150ms;}
.footer-col a:hover{color:var(--text);text-decoration:underline;text-underline-offset:3px;}
.footer-legal{display:flex;flex-wrap:wrap;gap:var(--space-xs,.75rem) var(--space-l,2rem);align-items:center;margin-block-start:var(--ss-group,var(--space-l,2rem));}
.footer-credit{font-size:13px;color:var(--text-dim);}

/* ── Phone ───────────────────────────────────────────────────────────── */
@media (max-width:47.99rem){.ss-tool{padding:18px;}.result-panel{padding:16px;}.score-head{gap:14px 20px;}.limit-item{grid-template-columns:minmax(0,1fr);}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:0.01ms!important;animation-iteration-count:1!important;transition-duration:0.01ms!important;}}

/* ── Inner pages ─────────────────────────────────────────────────────── */

/* Page hero: h1, one lead, the page's CTAs on the site ground. */
.page-hero{padding:56px 0 10px;}
.page-hero-title{font-size:clamp(2.05rem,4vw,2.8rem);line-height:1.13;max-width:34ch;margin:0 0 16px;text-wrap:balance;}
.page-hero-hint{font-size:15px;line-height:1.55;font-weight:600;color:var(--ink,#1d2733);max-width:64ch;margin:0 0 14px;padding:10px 14px;background:var(--surface-alt,#f0e9d8);border-radius:8px;}
.page-hero-lead{font-size:1.06rem;line-height:1.65;color:var(--text-dim);max-width:min(var(--ss-reading,44rem),var(--ss-lead,880px),100%);margin:0 0 22px;text-wrap:balance;}
.page-hero-updated{font-size:13.5px;color:var(--text-dim);margin:-12px 0 22px;}
.page-hero-ctas{display:flex;flex-wrap:wrap;gap:12px;align-items:center;}
/* Desktop: the quiet CTA sits on the page's shared second column line (the
   same 14rem label column + gap the section bodies use), not wherever the
   primary button happens to end. */
@media (min-width:64rem){.page-hero-ctas{display:grid;grid-template-columns:minmax(9rem,14rem) auto;column-gap:var(--space-l,2.25rem);align-items:center;justify-items:start;}}
.ss-closing-action{display:flex;flex-wrap:wrap;gap:var(--ss-related,1rem);align-items:center;}
@media (min-width:64rem){.ss-closing-action{display:grid;grid-template-columns:minmax(9rem,14rem) auto;column-gap:var(--space-l,2.25rem);align-items:center;justify-items:start;}}

/* Tables anywhere in main (comparison, evidence, bands): real tables on cream. */
main table{width:100%;border-collapse:separate;border-spacing:0;background:var(--surface);color:var(--ink);border-radius:var(--radius);overflow:hidden;font-size:15.5px;}
main table caption{caption-side:top;text-align:left;color:var(--ink-soft);font-size:14px;padding:0 0 10px;font-family:'Public Sans',system-ui,sans-serif;}
main table th,main table td{padding:12px 16px;text-align:left;vertical-align:top;border:0;}
main table thead th{background:var(--surface-alt);color:var(--ink);font-family:'Public Sans',system-ui,sans-serif;font-size:13px;font-weight:700;}
main table tbody th{font-weight:600;color:var(--ink);}
main table tbody tr+tr th,main table tbody tr+tr td{border-top:1px solid var(--line-soft);}
.table-note{font-size:13.5px;color:var(--text-dim);margin-top:10px;}
/* Narrow phones: the row-label column keeps its words on one or two lines
   and the table scrolls in .ss-scroll instead of crushing the labels. */
@media (max-width:47.99rem){.ss-scroll table{min-inline-size:42rem;}main table tbody th{min-inline-size:13rem;}}
/* Links on cream surfaces read dark amber, not the ground-level amber. */
main table a:not([class]),main .tier a:not([class]),main .contact-form a:not([class]),main .legal-doc a:not([class]){color:var(--accent-ink);text-decoration:underline;text-underline-offset:3px;}
main table a:not([class]):hover,main .tier a:not([class]):hover,main .contact-form a:not([class]):hover,main .legal-doc a:not([class]):hover{color:var(--ink);}

/* Tier cards: the five plans from the pricing contract. */
.tier-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;}
.tier{background:var(--surface);color:var(--ink);border-radius:var(--radius);padding:22px 20px;display:flex;flex-direction:column;gap:10px;}
.tier-featured{border:2px solid var(--accent);}
.tier-badge{align-self:flex-start;background:var(--accent);color:var(--on-accent);font-size:13px;font-weight:700;letter-spacing:0.03em;border-radius:999px;padding:4px 12px;margin:0;}
.tier-name{font-size:1.25rem;line-height:1.25;margin:0;}
.price{font-size:2.05rem;font-weight:700;font-family:'Bitter',Georgia,serif;line-height:1.05;margin:0;}
.price-per{font-size:0.9rem;font-weight:600;color:var(--ink-soft);font-family:'Public Sans',system-ui,sans-serif;}
.tier-body{font-size:15px;line-height:1.55;color:var(--ink-soft);flex:1;}
.tier-body p+p{margin-top:8px;}
.tier-cta{margin-top:auto;display:flex;align-items:center;justify-content:center;text-align:center;}
@media (max-width:64rem){.tier-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media (max-width:47.99rem){.tier-grid{grid-template-columns:1fr;}}

/* Contact form: the cream card the visitor fills in. */
.contact-form{background:var(--surface);color:var(--ink);border-radius:var(--radius);padding:24px;display:grid;gap:14px;max-width:36rem;}
.contact-field{display:grid;gap:6px;}
.contact-field>span{font-size:14px;font-weight:600;color:var(--ink);}
.contact-field input,.contact-field textarea{font:inherit;color:var(--ink);background:#FFFFFF;border:1.5px solid var(--ink-soft);border-radius:var(--radius-control);padding:11px 12px;min-height:44px;width:100%;}
.contact-field textarea{min-height:132px;resize:vertical;}
.contact-field input:hover,.contact-field textarea:hover{border-color:var(--ink);}
.contact-field input:focus-visible,.contact-field textarea:focus-visible{outline:3px solid var(--accent-deep);outline-offset:1px;}
.contact-field input[aria-invalid='true'],.contact-field textarea[aria-invalid='true']{border-color:#B3261E;}
.contact-actions{display:flex;flex-wrap:wrap;align-items:center;gap:12px;}
.contact-send{background:var(--accent);color:var(--on-accent);min-height:48px;border:2px solid var(--ink);border-radius:var(--radius-control);padding:0 22px;font-weight:600;font-size:16px;font-family:inherit;cursor:pointer;transition:background 160ms cubic-bezier(0.3,0,0.2,1),transform 120ms;}
.contact-send:hover{background:var(--accent-deep);}
.contact-send:active{background:var(--accent-press);transform:translateY(2px);}
.contact-send[aria-disabled='true']{background:var(--accent-muted);color:var(--on-accent);border-color:#5A5F6B;cursor:not-allowed;transform:none;}
.contact-send[aria-disabled='true']:hover{background:var(--accent-muted);}
.contact-send[aria-busy='true']{background:var(--accent-deep);cursor:progress;}
.contact-status{margin:0;font-size:14.5px;color:var(--ink-soft);flex:1;min-width:14rem;}
.contact-status[data-state='sent']{color:#1D5E36;font-weight:600;}
.contact-status[data-state='error'],.contact-status[data-state='missing']{color:#93261B;font-weight:600;}
.contact-note{font-size:13.5px;color:var(--ink-soft);margin:0;}

/* Document layouts: terms' index column, privacy's numbered sections,
   the comparison page's split lists, the evidence page's extras. */
.doc-cols{display:grid;grid-template-columns:15rem minmax(0,1fr);gap:44px;align-items:start;}
.doc-main{display:grid;}
.doc-index{position:sticky;top:80px;display:grid;gap:2px;}
.doc-index h2{font-size:13px;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-dim);font-family:'Public Sans',system-ui,sans-serif;margin:0 0 8px;}
.doc-index a{color:var(--text-dim);text-decoration:none;padding:5px 2px;font-size:14.5px;}
.doc-index a:hover{color:var(--accent);}
.legal-doc{counter-reset:legal;}
.legal-doc>h2{counter-increment:legal;}
.legal-doc>h2::before{content:counter(legal) ". ";color:var(--accent-deep);}
.split-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(15rem,1fr));gap:16px;}
/* An item in a split cell has no room for a side title column: stack it, or the body collapses to a sliver. */
.split-2 .limit-item{grid-template-columns:minmax(0,1fr);}
.evidence-extras{display:grid;gap:12px;margin-top:16px;}
@media (max-width:47.99rem){.doc-cols{grid-template-columns:minmax(0,1fr);}.doc-index{position:static;}}

/* Free-first launch states: the paid tiers' "coming soon" note and ask link
   on the pricing page, and the free check's monthly quota line and plans
   pointers in the tool. */
.tier-soon{display:grid;gap:10px;justify-items:start;}
.soon-pill{margin:0;display:inline-flex;align-items:center;padding:7px 14px;border-radius:999px;background:color-mix(in srgb, var(--accent) 18%, var(--surface));color:var(--ink);font-size:14px;font-weight:600;}
.tool-plans-link{margin:12px 0 0;}
.score-quota{margin:16px 0 0;font-size:13.5px;color:var(--ink-soft);}`;
