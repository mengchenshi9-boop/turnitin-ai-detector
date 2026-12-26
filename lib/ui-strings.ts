// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: the tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) passes
// uiStringsFor(language) to its "use client" tool as a prop; the tool
// renders t.someKey. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Chrome
  skipToContent: "Skip to content",
  menuOpen: "Open menu",
  menuWord: "Menu",
  headerCta: "Check your text",
  footerSmallprint: "Scores are estimates, not official Turnitin results.",
  footerDisclaimer: "Independent site — not affiliated with Turnitin LLC.",
  footerCreditPrefix: "Site built with",

  // Tool frame
  toolRegionLabel: "AI score estimate",
  pasteLabel: "Paste your text here",
  pasteHint: "An essay, a chapter, a report — plain text is enough.",
  placeholder: "Paste your essay or report here…",
  wordCount: "{n} words",
  toolNote: "This estimate runs in your browser: your text is never uploaded or stored.",
  hintLine: "Runs in your browser — we never rewrite your text. English only; reliable from about 150 words.",

  // Primary action states (one shape, one hue)
  primaryNotReady: "Paste your text to analyze",
  primaryReady: "Analyze text",
  primaryWorking: "Analyzing…",

  // Progress
  stageReading: "Reading your text…",
  stageScoring: "Scoring sentence by sentence…",
  stageDone: "Done.",
  progressLabel: "Analyzing progress",

  // Result
  resultLabel: "Estimated AI score",
  bandLow: "Low AI likelihood",
  bandMedium: "Medium AI likelihood",
  bandHigh: "High AI likelihood",
  sentencesUnit: "sentences",
  flaggedTitle: "Sentences a detector would look at hardest",
  dismissedFlagged: "List hidden. The highlighted text above still shows every sentence.",
  dismissFlagged: "Hide list",
  showFlagged: "Show list",
  copyReport: "Copy a plain-text report",
  copied: "Copied — paste it anywhere.",
  copyFailed: "Copy failed — select the text manually.",

  // Errors (each rendered next to the control that caused it)
  errorNoWords: "Paste your text first — the box above is empty.",
  errorTooShort:
    "That is too little text to estimate. Paste at least 150 words — a paragraph or two — for a score you can trust.",
  errorTooLarge: "This is over the 3,000-word limit. Split it and check the part you care about.",
  overLimitPlansLink: "Get Pro — $9.99/mo · deep scans for long drafts, coming soon",
  quotaLine: "{used} of {total} free checks used this month",
  quotaExhausted: "You've used all {total} free checks for this month. The count resets next month.",
  quotaPlansLink: "Get Pro — $9.99/mo · deep scans coming soon",
  tierComingSoon: "Deep scans coming soon",
  // Paid plans are not purchasable yet (free-first launch), so each paid
  // card's CTA asks — but it leads with the entry price, never a price-less
  // label (conversion review orq_r1y7nelee7).
  tierAskPro: "Get Pro — $9.99/mo · coming soon",
  tierAskProYearly: "Get Pro — $99/yr · coming soon",
  tierAskScholar: "Get Scholar — $19.99/mo · coming soon",
  tierAskScholarYearly: "Get Scholar — $199/yr · coming soon",
  // Refund and cancellation terms beside each paid price: the refund copy's
  // own wording, one plain line linking /refund/ (orq_r1xno77g1i).
  tierRefundLead: "Cancel at any time — refund terms on our",
  tierRefundPage: "refunds and cancellations page",
  errorGeneric: "Something went wrong while scoring. Try again.",

  // Samples (real, credited texts; CC0/public domain)
  samplesLabel: "Try a real text:",
  sampleHumanLabel: "O. Henry, “The Gift of the Magi” (public domain)",
  sampleAiLabel: "AI-styled product blurb (illustrative)",
  samplesCredit: "“The Gift of the Magi” by O. Henry is in the public domain; the product blurb is illustrative, written for this site.",
  exampleResultNote: "Example result — scored on the credited sample text, not your draft.",

  // Real count (owner: the page shows the true number of completed estimates)
  estimatesCount: "{n} estimates completed on this site",
  estimatesCountOne: "1 estimate completed on this site",

  // The pricing page's real proof (orq_r1xno77g1i): checks completed in the
  // past 7 days, counted server-side from the site's own event record. The
  // zero line is the honest one — never a fabricated count.
  checks7d: "{n} real checks in the past 7 days",
  checks7dOne: "1 real check in the past 7 days",
  checks7dZero: "No checks completed here in the past 7 days yet — this count only ever shows checks actually completed on this site.",

  // Small links under the tool
  tryDeepScan: "Get Pro — $9.99/mo · see what deep scans add",
  clearLabel: "Clear",

  // Chrome nav labels
  navLabel: "Main",
  guidesLabel: "Guides",
  guidesNavLabel: "Guides",

  // Result panel extras
  legend: "Amber intensity marks likelihood; the list below names the pattern behind each flag.",
  scoreDisclaimer: "Our on-device estimate — not a Turnitin result.",
  shortNote: "Under 150 words — treat this estimate loosely; short samples swing widely.",

  // Result panel: the calm line when nothing was flagged
  flaggedNone: "Nothing on this pass stood out to the classifier.",

  // Closing band of the guide pages: back to the tool
  closeBackTitle: "Check your draft now",
  closeBackLine:
    "Paste a draft and see your estimated AI-writing share — free, in your browser, nothing uploaded.",
  // /gptzero-vs-turnitin/ only: its closing band sits under a section that
  // already carries the "paste, free, in your browser" claim, so the line
  // here points back at it instead of repeating it.
  closeSelfCheckLine:
    "The self-check above is ready — run it on whatever you are about to submit.",

  // Pricing page tier cards (the amounts are the pricing contract's own;
  // the copy's wording carries each plan's details)
  tierBadgeRecommended: "Recommended",
  tierPerMonth: "per month",
  tierPerYear: "per year",
  tierFreeCta: "Use the free check",
  tierCheckoutPro: "Start Pro — $9.99/mo",
  tierCheckoutProYearly: "Start Pro yearly — $99/yr",
  tierCheckoutScholar: "Start Scholar — $19.99/mo",
  tierCheckoutScholarYearly: "Start Scholar yearly — $199/yr",

  // Paywall moments on the home tool (offer = the pricing contract's entry
  // offer, Pro monthly; limit = the contract's free/paid word ceilings)
  paywallOfferButton: "Get Pro — $9.99/mo",
  paywallOfferTerms: "30 deep scans a month · cancel at any time",
  paywallOfferTitle: "Your estimate ran on your device. A deep scan adds paragraph-level detail.",
  paywallOfferBullet1: "Cloud deep scans on our server with paragraph-level scores",
  paywallOfferBullet2: "Up to 10,000 words per scan — more than 3× the free check",
  paywallOfferBullet3: "Saved reports you can reopen all month",
  paywallOfferWorkaround: "Your free estimate stays unlimited and never uploads your text.",
  paywallLimitTitle: "Your draft is {n} words — the free check runs up to 3,000",
  paywallLimitFreeLabel: "Free on-device check",
  paywallLimitPaidLabel: "Pro deep scan",
  paywallLimitWorkaround: "Trim your draft to 3,000 words and check it here — free, and it never leaves your device.",

  // Contact form (the form's controls, states and privacy line)
  contactFormTitle: "Send a message",
  contactName: "Your name (optional)",
  contactEmail: "Your email",
  contactMessage: "Your message",
  contactPlaceholderName: "Alex Chen",
  contactPlaceholderEmail: "you@university.edu",
  contactPlaceholderMessage: "One subject, with the details — the page, the text, what happened.",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactSent: "Message stored. We read every one and reply by email.",
  contactSendFailed: "It did not go through. Check the fields and try again.",
  contactMissing: "Add an email and a message first — those two are required.",
  contactPrivacyNote: "Used only to reply to you, and kept only as long as answering takes.",

  // Legal pages
  onThisPage: "On this page",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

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
