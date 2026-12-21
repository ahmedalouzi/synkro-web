import type { BillingItem, PlanId } from './billing';

/** Site-wide settings. Public values come from NEXT_PUBLIC_* env vars (see .env.example), except the download URL. */
export const site = {
  name: 'Atomvs',
  tagline: 'The AI code editor for mobile apps',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://www.atomvs.com',
  /** The public repo the desktop app is released to (the source repo is private). */
  releasesRepo: 'ahmedalouzi/atomvs-releases',
  /**
   * Fallbacks only: the Download buttons use the latest release's installer, looked up by
   * latestWindowsDownload() (src/lib/latest-release.ts), and fall back to these when there is no published
   * release yet or GitHub cannot be reached. The releases list, not /releases/latest, which is a 404 until the
   * first release is published. Never the private source repo.
   */
  downloadWindows: 'https://github.com/ahmedalouzi/atomvs-releases/releases',
  windowsInstallerName: 'Atomvs-Setup-0.1.0.exe',
  /** Where /beta-feedback sends answers (by email; there is no feedback endpoint yet). */
  feedbackEmail: 'support@atomvs.com',
};

export type { PlanId };

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  /** US$ per month, billed monthly (excludes applicable taxes). */
  monthly: number;
  /** AI credits included each month. */
  credits: number;
  /** One-time welcome credits for new verified accounts (valid 14 days). */
  welcomeCredits?: number;
  /** Roughly how many apps those credits build. */
  apps: string;
  models: string;
  /** Tab completions allowance per calendar month. */
  tabCompletions: string;
  /**
   * Cloud Android builds per rolling 24 hours. Must match PLAN_POLICIES.dailyBuilds on the server
   * (packages/agent/src/models/usage-limits.ts in the Synkro repo): Free 3, Pro 10, Pro+ 20.
   */
  apkPerDay: number;
  whenOut: string;
  /** Apps built on this plan show the "Made with Atomvs" badge. */
  badge: boolean;
  /** Which planet the card wears (public/textures/planets). */
  planet: 'moon' | 'saturn' | 'jupiter';
  highlight?: 'popular' | 'max';
}

export interface CreditPack {
  id: BillingItem;
  name: string;
  price: number;
  credits: number;
  validity: string;
  note: string;
}

/**
 * The plan policy shown on /pricing. It must match the server's plan policy
 * (packages/agent/src/models/usage-limits.ts in the Synkro repo), docs/plans/STRIPE.md, and the Terms.
 */
export const plans: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Everything you need to build your first apps.',
    monthly: 0,
    credits: 100,
    welcomeCredits: 250,
    apps: '2–3 apps',
    models: 'Fast model',
    tabCompletions: '2,000 / month',
    apkPerDay: 3,
    whenOut: 'Pauses until your credits refresh',
    badge: true,
    planet: 'moon',
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For people who build every day.',
    monthly: 25,
    credits: 5000,
    apps: '~100 apps',
    models: 'Every model',
    tabCompletions: 'Unlimited',
    apkPerDay: 10,
    whenOut: 'Keeps going on the fast model (50 credits/day)',
    badge: false,
    planet: 'saturn',
    highlight: 'popular',
  },
  {
    id: 'pro_plus',
    name: 'Pro+',
    tagline: 'Maximum power for teams and serious builders.',
    monthly: 50,
    credits: 12000,
    apps: '~250 apps',
    models: 'Every model, strongest first',
    tabCompletions: 'Unlimited',
    apkPerDay: 20,
    whenOut: 'Keeps going on the fast model (50 credits/day)',
    badge: false,
    planet: 'jupiter',
    highlight: 'max',
  },
];

export const creditPack: CreditPack = {
  id: 'credits_500',
  name: '500 credits',
  price: 5,
  credits: 500,
  validity: 'Valid for 12 months',
  note: 'Available on every plan, Free included.',
};

export const nav = [
  { href: '/pricing', label: 'Pricing' },
  { href: '/docs', label: 'Docs' },
  { href: '/download', label: 'Download' },
];
