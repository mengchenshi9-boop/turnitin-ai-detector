// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Chrome
  skipToContent: "Skip to content",
  menuLabel: "Menu",
  signIn: "Sign in",
  signOut: "Sign out",

  // Free browser estimate (browser-ai-estimate)
  draftLabel: "Paste your draft",
  draftPlaceholder: "Paste your essay, research paper or literature review here.",
  wordCount: "{words} of 8,000 words",
  deepScanWordCount: "{words} words",
  overLimitShort: "Over the 8,000-word limit",
  reliabilityHint: "Reliable from about 150 words; longer is steadier.",
  englishOnlyNote: "English only — the estimate is validated on English text; other languages still get a score, but read it as a rough guess.",
  privacyLine: "The pasted text is never sent anywhere and nothing is stored.",
  scanPrivacyLine: "One document per scan.",
  clearInput: "Clear",
  editDraft: "Edit draft",
  draftSummary: "Your draft: {words} words — analysed in your browser.",
  estimateButton: "Estimate AI score",
  estimateNotReady: "Paste your draft to begin",
  overLimit: "{words} words — that is over the 8,000-word limit. Trim the draft and run the estimate again.",
  hideDismissed: "Hide dismissed",
  emptyError: "Paste your draft above, then run the estimate.",
  examplesLabel: "Examples:",
  exampleFormulaic: "a formulaic AI-style paragraph",
  exampleHuman: "a human essay excerpt",
  exampleMixed: "a mixed draft",
  exampleCreditFormulaic: "Formulaic sample: a specimen of stock academic prose written for this site's examples (CC0).",
  exampleCreditHuman: "Human sample: a first-person anecdote written for this site's examples (CC0).",
  exampleCreditMixed: "Mixed sample: opens with an O. Henry excerpt (1910, public domain); closes with a formulaic specimen written for this site (CC0).",
  stageLoading: "Loading the analyser",
  stageChecking: "Checking sentence {done} of {total}",
  workingNote: "Running in your browser — nothing is sent anywhere.",
  scoreLabel: "Estimated AI score",
  bandLabel: "Risk band",
  checkedNote: "{words} words and {sentences} sentences checked, entirely in your browser.",
  shortNote: "This draft is under 150 words, so treat this result loosely.",
  gaugeLow: "Low",
  gaugeMedium: "Medium",
  gaugeHigh: "High",
  meansTitle: "What this number means",
  meansBody: "This percentage is an estimate of how much of your text patterns as AI-generated writing. It reads rhythm and word choice; it does not compare your text against a database, and nothing you pasted left this browser.",
  meansNotTitle: "What it does not mean",
  meansNotBody: "It is not proof that AI wrote anything, and it is not an official Turnitin score. Detectors flag patterns, honest human writing can land high, and no academic decision should rest on a number like this alone.",
  flaggedTitle: "Your most AI-like sentences",
  noneFlagged: "No single sentence stood out as strongly AI-like. That is common for prose that mixes voices — read the score as a whole-text estimate.",
  flagWhy: "Why",
  dismissOneLabel: "Dismiss this highlight",
  dismissAll: "Dismiss all",
  showDismissed: "Show dismissed highlights ({count})",
  dismissedNote: "{count} highlight(s) dismissed.",
  moreFlagged: "+{count} more flagged sentences — revise these first, then rerun.",
  upsellTitle: "Want paragraph-level detail?",
  upsellBody: "A Pro deep scan adds per-paragraph risk scores, a written interpretation guide and a stored report.",
  upsellButton: "Try a cloud deep scan",
  comparePlans: "Try a cloud deep scan",
  askAboutPro: "Ask about Pro",
  // The free allowance's upgrade prompt: shown when a draft passes the free
  // estimate's 8,000-word limit (the plan contract's free cap). Dismissible,
  // never blocking — the free estimate itself stays exactly as it is.
  limitUpsellTitle: "That draft is past the free estimate's 8,000-word limit",
  limitUpsellBody: "Pro reads long documents in one pass — the free estimate stays free, and it never needs an account.",
  limitUpsellCta: "See Pro plans",
  limitUpsellDismiss: "Dismiss",
  comingSoonNote: "Pro checkout opens at launch — nothing to buy today.",
  comingSoonCta: "Coming soon",
  headerCheckCta: "Check your draft",
  foreverFree: "forever",
  freeNote: "No card, no account — the estimate runs in your browser.",
  freeCta: "Check my essay free",
  proPlanName: "Pro",
  mostPopular: "Recommended",
  perMonthBilled: "/mo",
  billedMonthlyNote: "Billed monthly, cancel anytime.",
  proCtaMonthly: "Get Pro monthly — $9.99/mo",
  proCtaAnnual: "Get Pro yearly — $99/yr",
  copyReport: "Copy report",
  copied: "Copied",
  copyFail: "Copy failed — select the text manually.",
  recordedNote: "Recorded — this check's start, completion and export are counted in the site's own totals.",
  resetAction: "Check another draft",
  runtimeError: "Something went wrong while scoring — your text is still here. Press the button again; your draft never left this tab.",

  // Pro cloud deep scan (pro-cloud-deep-scan)
  deepScanTitle: "Cloud deep scan",
  deepScanLead: "For signed-in Pro subscribers: per-paragraph risk scores, an interpretation guide and a stored report.",
  deepScanDraftLabel: "Paste the document to deep scan",
  deepScanPlaceholder: "Paste your document — one document uses one deep scan.",
  deepScanButton: "Run cloud deep scan",
  deepScanFreeTitle: "Deep scan in your browser",
  deepScanFreeButton: "Run deep scan",
  deepScanFreeStage: "Scoring paragraphs in this tab",
  deepScanFreeNote: "This scan ran entirely in this tab. Pro adds a stored report and 100 cloud scans a month.",
  deepScanFreeError: "The scan could not run in this tab and nothing was sent anywhere. Paste the text again and try.",
  deepScanExampleLabel: "Try a sample document",
  deepScanExampleCredit: "Sample: O. Henry’s “The Gift of the Magi” (1910, out of copyright), plus a formulaic specimen and a first-person draft written for this site (CC0).",
  deepScanSectionTitle: "Deep scan",
  deepScanSectionLead: "The same read, paragraph by paragraph: each flagged paragraph is named, scored and explained in plain words. Like the estimate above, it runs entirely in this tab; Pro adds a stored report and a monthly cloud allowance.",
  deepScanPrivacy: "This scan runs on this site's server over an encrypted connection; the text is deleted once your report is saved.",
  scanStageSending: "Encrypting and sending your document",
  scanStageScoring: "Scoring paragraphs on the server",
  scanStageSaving: "Saving your report",
  scanWorkingNote: "One document uses one deep scan from your monthly allowance.",
  allowanceTitle: "Your scan allowance",
  allowanceRemaining: "{remaining} of {limit} deep scans left this month",
  allowanceSpent: "0 of {limit} deep scans left",
  allowanceResets: "Allowance resets {date}",
  planTitle: "Your plan",
  planFree: "Free",
  planProMonthly: "Pro monthly",
  planProAnnual: "Pro yearly",
  planNone: "No subscription",
  renews: "Renews {date}",
  manageBilling: "Manage subscription",
  deepScanWall: "Deep scans are part of Pro. Subscribe to run one — the free browser estimate stays available either way.",
  subscribeButton: "Get Pro",
  sessionLoading: "Checking your session…",
  sessionExpired: "Your session ended. Sign in again to continue.",
  signedInAs: "Signed in as {email}",
  reportsTitle: "Stored reports",
  reportsLead: "Your last 10 deep scan reports are stored here. Delete a report and it is gone.",
  reportsEmpty: "No stored reports yet — your first deep scan will appear here.",
  reportPct: "{pct}% AI-like",
  reportWords: "{words} words, {paragraphs} paragraphs",
  reportOpen: "Open",
  reportPdf: "Download PDF",
  reportDelete: "Delete",
  reportDeleted: "Report deleted.",
  deleteConfirm: "Delete this report?",
  deleteReportConfirm: "Delete this report? The stored copy is removed for good.",
  signInWithGoogle: "Sign in with Google",
  accountOutTitle: "Pro accounts open at launch",
  accountOutBody: "Your deep-scan allowance, stored reports and subscription will live here once sign-in and payments are connected. The free browser estimate needs no account — the estimate on the home page runs without one.",
  signinNotReadyTitle: "Sign-in is not set up yet",
  signinNotReadyBody: "This site signs visitors in with a Google account, and that client is not connected yet — nothing is wrong with your account; the owner still has to finish this setup. Nothing here needs signing in today: the estimate and the deep scan both run free on this page.",
  deepScanEmptyError: "Paste your document above, then run the deep scan.",
  deepScanNotReady: "Paste your document to begin",
  exportPdf: "Download PDF",
  reportMeta: "{words} words · {paragraphs} paragraphs",
  overallLabel: "Overall estimate",
  paragraphLine: "Paragraph {index} — risk {pct}% ({band})",
  paragraphListTitle: "Paragraph by paragraph",
  loadingReport: "Loading report…",
  reportFrom: "Report from {date}",
  moreParagraphs: "+{count} more paragraphs — the overall score above covers the whole document.",
  paragraphLabel: "Paragraph {index}",
  riskLabel: "Risk",
  flaggedInPara: "{count} flagged sentence(s)",
  guideTitle: "How to read this report",
  guideOverall: "The overall score is the share of the document that patterns as AI-generated. Under 35 is a low band, 35–64 medium, 65 and above high.",
  guideHigh: "Paragraphs at 70% or above read the most machine-like — rewrite those in your own voice first, then rerun.",
  guideMedium: "Medium-risk paragraphs mix human and formulaic patterns; check the flagged sentences inside them.",
  guideLow: "Low-risk paragraphs read like human writing — no change needed there.",
  guideKeep: "Keep this report and your drafts: if your work is ever questioned, your writing history is the best evidence of academic integrity.",
  exportPdfLabel: "Download this report as a PDF",
  scanFailed: "The deep scan failed and no scan was counted ({reason}). You can try again.",
  scanOverLimit: "That document is over the 8,000-word limit. Split it and scan the parts.",
  scanErrorNetwork: "The scan could not reach the server and nothing was counted. Check your connection and try again.",
  notSubscribed: "This account has no active Pro subscription.",

  // Contact form
  contactTitle: "Message the owner",
  contactMessageLabel: "Your message",
  contactMessagePlaceholder: "What you checked, the score you got, and what you expected.",
  contactEmailLabel: "The email address you paid or checked with",
  contactEmailPlaceholder: "you@university.edu",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactStatusIdle: "Messages go straight to the owner — a reply normally comes within a few days.",
  contactStatusSuccess: "Your message was sent — the owner normally replies within a few days.",
  contactEmptyError: "Write your message first.",
  contactEmailError: "Add the email address you used, so a reply can reach you.",
  contactSendError: "The message could not be sent. Try again in a moment.",
  contactNameLabel: "Your name (optional)",
  contactNamePlaceholder: "Alex",
  contactSent: "Message sent",

  // Pricing
  billingMonthly: "Monthly",
  billingAnnual: "Annual",
  billingHintMonthly: "Showing the monthly plan — the yearly plan works out cheaper per month.",
  billingHintAnnual: "Showing the yearly plan — the same Pro, $20.88 a year cheaper than paying monthly.",
  perMonth: "/mo",
  priceBigMonthly: "$9.99",
  priceBigAnnual: "$8.25",
  billedYearly: "billed yearly",
  annualPriceNote: "≈ $8.25 a month — save 17% against paying monthly.",
  saveNote: "save 17% against the monthly plan",
  monthlyComparison: "$119.88 if paid monthly — the yearly plan costs $20.88 less.",
  recommended: "Recommended",
  freePrice: "$0",
  checkoutUnavailable: "Checkout opens on Stripe's hosted page. If it does not open, the owner has not connected payments yet — use the contact page and it will be sorted.",

  // Account misc
  accountSignedOutLead: "Sign in to see your remaining deep scans, reopen stored reports, and manage your Pro subscription.",
  googleSignInLabel: "Sign in with Google",
  errorGeneric: "Something went wrong loading your account. Reload the page to try again.",

  // Compare page (gptzero-vs-turnitin) chrome
  faqHeading: "Frequently asked questions",
  compareTeaser: "Deciding between the detectors themselves?",
  compareLinkLabel: "Read the GPTZero vs Turnitin comparison",

  // First screen: the estimate's limits and privacy promises as one short
  // line, so the explanation above the tool stays lean (owner orq_ra1es8316n;
  // carries the never-rewrite promise, owner orq_r1pbzhi13s).
  firstScreenHints: "Validated on English only — other languages get a rough score · runs in your browser; we never rewrite your text · reliable from about 150 words.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}

// deep-scan section shares the page wrap measure with every other home block (owner ask orq_r1ew0yxr9p)

// left-edge alignment note: deep-scan panel and /contact/ form share the other blocks' content edge (orq_r1ew0yxr9p, orq_r1nwd4n7um)
