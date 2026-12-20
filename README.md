# synkro-web

The Atomvs website (https://www.atomvs.com): landing page, pricing, docs, download, account, billing and beta feedback.
Deployed by Vercel from `main` (GitHub integration).
Next.js 14 (App Router) + Tailwind CSS. English only.

## Run locally

```bash
npm install
cp .env.example .env.local   # then edit the values
npm run dev                  # http://localhost:3000
```

Sign-in and the account pages need the Atomvs server (`SYNKRO_API_URL`; `.env.example` points at a local one on `http://localhost:8080`, the default is `https://api.atomvs.com`).

## Pages

| Path | What it is | Linked from the desktop app |
|---|---|---|
| `/` | Landing page | — |
| `/pricing` | Free, Pro, Pro+ & credit pack, FAQ | Upgrade to Pro (top bar, start page, settings) |
| `/download` | Installers (link set in `src/lib/config.ts`) | — |
| `/docs` | How to use Atomvs | Settings › Docs ↗ |
| `/account` | Sign in, plan and usage | Settings › Atomvs Account › Open ↗ |
| `/account/billing` | Subscription and invoices | Settings › Plan & Usage › Billing |
| `/beta-feedback` | Weekly beta feedback form (opens an email) | — |
| `/privacy`, `/terms` | Legal — **drafts**, fill in the `[brackets]` and have them reviewed | — |

In the desktop app, set `VITE_SYNKRO_WEB_URL` (in `apps/desktop/.env`) to this site's URL before building a release.

## How sign-in works

The browser never talks to the Atomvs server directly. `src/app/api/*` routes call the server from the site's
server side and keep the session in **httpOnly** cookies (`src/lib/session.ts`), so tokens are not readable by
page scripts and the API needs no CORS.

## Payments

Payments run through Stripe via the Atomvs server (`SYNKRO_API_URL`). The browser calls this site's API routes,
which forward requests server-side using the user's httpOnly session cookie and validate the returned Stripe URL:

- `POST /api/billing/checkout` (`{ item: 'pro' | 'pro_plus' | 'credits_500' }`) → `POST /v1/billing/checkout`
- `POST /api/billing/portal` → `POST /v1/billing/portal`

Stripe returns users to `https://atomvs.com/account/billing?checkout=success|cancel`. No Stripe keys or static
checkout URLs live in this repo.

Plan limits shown on `/pricing` mirror `PLAN_POLICIES` in the app repo (`synkro`)
(`packages/agent/src/models/usage-limits.ts`) and `docs/plans/STRIPE.md` — update them together.

## Deploy

Vercel: import the repo, set the environment variables from `.env.example`, deploy.
