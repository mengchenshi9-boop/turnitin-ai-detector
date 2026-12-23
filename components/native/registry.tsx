import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import { HomePage } from "./HomePage";
import { ContactPage } from "./ContactPage";
import { CookiesPage } from "./CookiesPage";
import { GptzeroVsTurnitinPage } from "./GptzeroVsTurnitinPage";
import { HowToLowerTurnitinAiScorePage } from "./HowToLowerTurnitinAiScorePage";
import { PricingPage } from "./PricingPage";
import { PrivacyPage } from "./PrivacyPage";
import { RefundPage } from "./RefundPage";
import { TermsPage } from "./TermsPage";
import { TurnitinAiDetectorAccuracyPage } from "./TurnitinAiDetectorAccuracyPage";
import { TurnitinAiScoreMeaningPage } from "./TurnitinAiScoreMeaningPage";
import { AboutPage } from "./AboutPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/gptzero-vs-turnitin/": GptzeroVsTurnitinPage,
  "/how-to-lower-turnitin-ai-score/": HowToLowerTurnitinAiScorePage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
  "/turnitin-ai-detector-accuracy/": TurnitinAiDetectorAccuracyPage,
  "/about/": AboutPage,
  "/turnitin-ai-score-meaning/": TurnitinAiScoreMeaningPage,
};

