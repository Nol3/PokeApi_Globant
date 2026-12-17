# PokéForge AI

**Create imaginary Pokémon-style creatures from a free-form description and take home their collectible TCG card with interactive holo.**

Before: a form over PokeAPI that rendered an image from a third-party service in the browser.
Now: a creation studio with server-side AI (`FLUX.2` / `Nano Banana` / `Cloudflare Workers AI`), a deterministic stats and moves engine, an interactive modern TCG card (3D tilt + holographic foil), GitHub sign-in, a persistent collection, a **1575 × 2200 px** PNG export and a public share page for every card.

- **Live app:** https://poke-api-9egb.vercel.app/
- **Repository:** https://github.com/Nol3/PokeApi_Globant
- **Portfolio:** https://nol3.vercel.app/#pokeforge
- **Case study:** https://nol3.vercel.app/pokeforge/caso-estudio/ (Spanish)
- **Deployment guide:** [`docs/GUIA-DESPLIEGUE-VERCEL.md`](docs/GUIA-DESPLIEGUE-VERCEL.md) (Spanish)

> On Vercel, without any AI key configured, the app boots in **demo mode** (procedural vector illustration generated on the server) so the whole flow works end to end. Add `BFL_API_KEY`, `GEMINI_API_KEY`, or the free Cloudflare Workers AI credentials (`CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`) to illustrate with real AI.

---

## Features

| Area | What it does |
| --- | --- |
| **Creation studio** | Free-form description (up to 400 chars), name, 18 elemental types, 6 personality styles and 4 card finishes with different rarities. "Surprise me" button with 10 ideas. |
| **Reference photo** | Upload a photo (JPG/PNG/WebP ≤ 12 MB): downscaled in the browser to 1024 px, extracts up to 5 dominant colours and suggests the elemental type. Nano Banana receives it as a visual reference; FLUX.2 and demo use its palette. The original photo is never stored. |
| **Editor & variations** | Edit name, HP, category, ability, both moves and flavor (Zod + `PATCH` with guest creator token or session). "Another illustration" and "Another roll" regenerate art or sheet while keeping the creature's identity. |
| **4-card sets** | One theme + name → 4 original creatures sharing style and finish, numbered 001–004, with a public `/s/[id]` page. ZIP download with 4 card PNGs (1260×1760), illustrations, `set.json` and `LEEME.txt`. |
| **Print package** | ZIP with **300 DPI** bleed PNG (825×1125), trim PNG (750×1050), A4 sheet with crop marks (PDF), 300 DPI card back and print guide. PNGs declare DPI via the `pHYs` chunk. |
| **Spanish / English** | Language switcher in the header (cookie `pf_lang`): UI, metadata, Open Graph, JSON-LD and structured data in ES or EN, with the right `<html lang>`. The "Surprise me" button follows the language too. |
| **Daily pack & missions** | One pack per day per creator (account or guest cookie `pf_actor`): random rarity with **public odds** (55% common, 25% rare, 15% epic, 5% legendary), the card saved to the collection and 6 collection missions with progress bars. |
| **Public profile, remix & card back** | Public profile `/u/[ownerId]` with stats, OG and grid; "Remix" any card (`/remix/[id]` prefills the studio with type, style and finish); `/dorso` page with the official card back downloadable as a 300 DPI PNG. |
| **Bilingual card chrome** | Fixed card labels (`PS`/`HP`, `Habilidad`/`Ability`, `Debilidad`/`Weakness`, `Retirada`/`Retreat`, rarity) follow the active language in the DOM card, canvas PNG export, set ZIP, print package and dynamic OG (`?lang=en`). The static home OG also ships an English version (`/og-image-en.jpg`). |
| **Installable PWA** | Manifest (`/manifest.webmanifest`) in `standalone` mode, 192/512/maskable/apple-touch icons, shortcuts to "Daily pack" and "Forge", service worker caching static assets with a bilingual offline page; APIs are never cached. |
| **Activation & verification** | `node scripts/activate-vercel.mjs --check` validates and tests PostgreSQL; `--push` uploads env vars to Vercel and redeploys; `node scripts/verify-production.mjs` verifies cross-instance durability (health, generation, editing, pack and missions). Guide: `docs/ACTIVACION-VERCEL.md`. |
| **Creature engine** | HP, category, height, weight, Pokédex number, ability, 2 attacks (cost, damage, description), weakness, retreat cost and flavor text — all **deterministic** from the form values. |
| **AI illustration** | Server-side `ImageProvider` adapter with `FLUX.2` (Black Forest Labs) → `Nano Banana` (Gemini) → `Cloudflare Workers AI` (FLUX.1 schnell, daily free allowance) → `demo` (procedural SVG) priority. If Cloudflare hits its daily quota (HTTP 429), generation automatically falls back to the procedural demo mode so the app keeps working. Enriched, sanitized English prompt, visible in the UI. |
| **TCG card** | One component with container queries (`cqw`) that scales from thumbnail to 420 px. Four finishes: Classic Holo, Illustration Rare, Special Art (full-bleed) and Gold Secret. 3D tilt and holo glare follow the pointer. |
| **Account & collection** | GitHub OAuth (NextAuth). Persistent per-user likes, *Likes / My creations* tabs, gallery and detail modal. Guests can still create, download and share; pressing ♥ offers sign-in. |
| **Downloads** | Full card as a 1575 × 2200 px PNG drawn on `<canvas>` (no html2canvas, no watermarks) and the original illustration via a same-origin route (no provider CORS). |
| **Sharing** | `/c/[id]` page with Open Graph/Twitter metadata, copy-link button and a CTA to create your own. |
| **Explore** | Public gallery with the latest creations (or sample cards when there are none yet). |
| **Security** | Server-only API keys, Zod validation, prompt and trademark sanitization, per-IP/user rate limiting, security headers and CSP on the image route. |

## Stack

- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript 5.9** (strict) · **Tailwind CSS 3.4**
- **next-auth 4.24** + `@auth/core` 0.34.3 (GitHub OAuth, JWT)
- **Zod 4** (shared client/server validation) · **lucide-react**
- **PostgreSQL** (`pg`, idempotent schema bootstrap) or a local file store
- **FLUX.2** (BFL API), **Gemini / Nano Banana** and **Cloudflare Workers AI** via native `fetch`; no heavy SDKs
- **Vitest 5** (97 unit tests) · ESLint 9 (flat config) · `tsc --noEmit`

## Architecture

```
app/
  page.tsx                      Home (server) → HomeClient (studio + collection + explore)
  c/[id]/page.tsx               Public card page (Open Graph metadata)
  api/
    generate/route.ts           POST: validate → rate limit → prompt → creature → provider → store
    creations/route.ts          GET: recent | mine | liked
    creations/[id]/route.ts     GET detail
    creations/[id]/image/route.ts  GET same-origin binary (inline or ?download=1)
    creations/[id]/like/route.ts   POST / DELETE (session required)
    health/route.ts             GET: active provider and persistence (no secrets)
    auth/[...nextauth]/route.ts
components/pokeforge/           TcgCard, CardSkeleton, CreationForm, CreationActions,
                                CardModal, CollectionSection, ExploreSection, SiteHeader…
lib/
  shared/pokemon.ts             Types, per-element themes, styles, finishes, weaknesses
  prompt.ts                     Enriched prompt + trademark cleanup + stable seed
  creature.ts                   Deterministic generator (mulberry32)
  validation.ts                 Zod schemas and text sanitization
  card-render.ts                Card PNG export with Canvas 2D
  download.ts                   Blob downloads and share link
  server/
    auth.ts / session.ts        NextAuth + current viewer
    store/                      CreationStore: file and PostgreSQL implementations
    image/                      ImageProvider: flux2, nano-banana, demo, selector
    rate-limit.ts / http.ts / view.ts
tests/                          97 unit tests (Vitest)
docs/                           Transformation report (EN/ES) and Vercel deployment guide (ES)
```

Generation flow:

1. The client sends `{ name, description, type, style, frame }` to `POST /api/generate`.
2. The server validates with Zod, applies rate limiting (8 creations / 10 min / IP by default) and checks the session.
3. `buildCreaturePrompt` cleans the description, replaces trademarked references and builds the visual prompt; `generateCreature` computes the deterministic sheet.
4. The active provider generates the illustration (3:2 for classic frames, portrait for full-bleed art). It is saved to the store (image + metadata) and the public view + `imageDataUrl` are returned so the card paints immediately.
5. The card renders on the client; "Like" calls `POST/DELETE /api/creations/[id]/like`; downloads hit `/api/creations/[id]/image`, and the PNG export is composed on `<canvas>`.

## Run locally

Requirements: Node.js ≥ 20.9 (tested on 24) and npm.

```bash
npm install
cp .env.example .env.local   # optional: with no keys it runs in demo mode
npm run dev                  # http://localhost:3000
```

- **No keys:** `demo` provider (procedural SVG on the server). Everything works: generation, card, downloads, explore and share.
- **Test "Like" and the collection without OAuth:** add `DEV_AUTH=1` to `.env.local` and restart; a **"Demo local"** button appears in the header. Only registered when `NODE_ENV !== "production"`.
- **Real AI:** set `BFL_API_KEY` (FLUX.2), `GEMINI_API_KEY`/`GOOGLE_API_KEY` (Nano Banana), or `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` (Cloudflare Workers AI, free), and optionally `IMAGE_PROVIDER` to force one.
- **Real persistence:** set `DATABASE_URL` (Neon, Supabase, Vercel Postgres, Railway…). Tables `pf_creations` and `pf_likes` are created automatically on first use.

Commands:

```bash
npm run dev         # development server
npm run build       # production build
npm run start       # production server
npm run lint        # ESLint (flat config, Next 16)
npm run typecheck   # tsc --noEmit
npm test            # Vitest (97 tests)
```

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `GITHUB_ID`, `GITHUB_SECRET` | For sign-in | GitHub OAuth App. Callback: `https://YOUR_DOMAIN/api/auth/callback/github` (and `http://localhost:3000/...` locally). |
| `NEXTAUTH_SECRET` | In production | Session signing secret (`openssl rand -base64 32`). |
| `NEXTAUTH_URL` | Recommended | Public app URL (e.g. `https://poke-api-9egb.vercel.app`). |
| `BFL_API_KEY` | AI (option A) | Black Forest Labs API key for FLUX.2. `BFL_MODEL` (default `flux-2-pro`). |
| `GEMINI_API_KEY` / `GOOGLE_API_KEY` | AI (option B) | Google AI Studio API key for Nano Banana. `NANO_BANANA_MODEL` (default `gemini-3-pro-image`; also `gemini-3.1-flash-image`, `gemini-nano-banana-2.1`, `gemini-nano-banana-3`…), `NANO_BANANA_SIZE` (`1K`/`2K`/`4K`). |
| `CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_API_TOKEN` | AI (free option) | Cloudflare Workers AI credentials (10,000 Neurons/day free on Workers Free). `CLOUDFLARE_MODEL` (default `@cf/black-forest-labs/flux-1-schnell`), `CLOUDFLARE_STEPS` (1–8). |
| `IMAGE_PROVIDER` | No | Force `flux2`, `nano-banana`, `cloudflare` or `demo`. Unset: FLUX.2 → Nano Banana → Cloudflare → demo. |
| `DATABASE_URL` | Recommended in production | PostgreSQL. Without it a file store is used; on Vercel it lands in `/tmp` (ephemeral and per instance). |
| `RATE_LIMIT_GENERATE` | No | Creations per IP every 10 min (default 8). |
| `RATE_LIMIT_VARIATION` | No | Variations per IP every 10 min (default 12). |
| `RATE_LIMIT_SETS` | No | Full sets per IP every 10 min (default 2). |
| `RATE_LIMIT_PACK` | No | Daily packs per IP every 10 min (default 20). |
| `POKEFORGE_DATA_DIR` | No | File-store directory (default `./.data`; `/tmp/pokeforge-data` on Vercel). |
| `DEV_AUTH` | No | `1` enables the "Demo local" test login in development only. |

Step-by-step instructions for Neon + AI keys on Vercel: [`docs/GUIA-DESPLIEGUE-VERCEL.md`](docs/GUIA-DESPLIEGUE-VERCEL.md) (Spanish).

## API

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/generate` | Generates creature + illustration (optional `reference` photo). Validated JSON body. `201 { creation, editToken }`. Errors `400/422/429/502/503/504`. |
| `PATCH` | `/api/creations/:id` | Edits name, description, HP, category, ability, moves and flavor. Requires authenticated owner or `x-edit-token` header. `{ creation }`. |
| `POST` | `/api/creations/:id/variation` | `{ kind: "art" | "sheet" }`: another illustration (same sheet) or another roll (new sheet). Requires owner or `x-edit-token`. |
| `POST` | `/api/sets/generate` | `{ theme, setName, style, frame }` → 4 creatures sharing style/finish. `201 { set, creations, editTokens }`. |
| `GET` | `/api/pack` | Daily pack state: `{ openedToday, creation, odds, resetAt }`. Sets the httpOnly `pf_actor` cookie for guests. |
| `POST` | `/api/pack` | Opens today's pack (idempotent: returns `alreadyOpened: true` if already opened). `201 { creation, editToken, tier, stars, roll, odds }`. |
| `GET` | `/api/missions` | Collection mission progress for the actor: `{ missions, completed, total }`. |
| `GET` | `/api/creations?scope=recent\|mine\|liked&limit=12` | Lists creations (private scopes require a session). |
| `GET` | `/api/creations/:id` | Public detail + `likes`/`liked` for the current viewer. |
| `GET` | `/api/creations/:id/image[?download=1]` | Illustration binary with `Cache-Control: immutable`. |
| `POST` / `DELETE` | `/api/creations/:id/like` | Adds/removes a like (session required). `{ liked, likes }`. |
| `GET` | `/api/health` | `{ ok, provider, model, providerConfigured, persistence, persistenceDurable, demoMode }`. |

## Performance, SEO and accessibility

- Mobile Lighthouse: **100 / 100 / 100 / 100** (performance, accessibility, best practices, SEO) with image delivery fully optimized.
- Sample illustrations shipped as 384/768 WebP with `srcset`, `sizes` and `loading="lazy"` (≈ −89 % hero-gallery image bytes); lead card marked `priority`.
- Dedicated 1200×630 `og-image.jpg` plus a **dynamic per-card OG image** at `/api/creations/:id/og`; `robots.txt`, `sitemap.xml`, `WebApplication` JSON-LD and canonical URL.
- Zero axe violations on home and modal; `immutable` cache headers for `/showcase/*`.

## Security

- **Server-only keys:** image API keys are read in `lib/server/image`, which imports `server-only`; the client never sees them and never calls the provider.
- **Validation & sanitization:** Zod 4 on the server (and in the form), HTML/control-character cleanup, strict name pattern and trademark-term replacement in the prompt. No `dangerouslySetInnerHTML`; React escapes all content.
- **Rate limiting:** in-memory fixed window per IP (generation) and per user (likes). On serverless it is per instance; for strict global limits, swap in Upstash/Redis.
- **Session:** NextAuth JWT; collection and like endpoints require `getServerSession`. The development `secret` is never used in production.
- **Headers:** `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; images are served with `CSP: default-src 'none'` and a safe `Content-Disposition`.
- **CORS-free downloads:** the illustration is always downloaded from the same origin (never from the provider's signed URL).
- **Content:** the prompt asks for an original, family-friendly creature without text/logos; providers apply their own moderation (`safety_tolerance: 2` on FLUX.2).

## Deploying to Vercel

1. The repo is connected to Vercel: every push to `main` deploys production.
2. In *Project → Settings → Environment Variables* set `GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL=https://poke-api-9egb.vercel.app` and, for real AI, `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` (free) **or** `BFL_API_KEY` **or** `GEMINI_API_KEY`.
3. For persistent collections, create a PostgreSQL database (Neon/Supabase/Vercel Marketplace) and add `DATABASE_URL`. No manual migration: the schema is created on first use.
4. Verify: `https://poke-api-9egb.vercel.app/api/health` should report `"providerConfigured": true` (or `"demoMode": true` if no key yet) and `"persistenceDurable": true` once `DATABASE_URL` is set.

> **No-`DATABASE_URL` mode on Vercel:** creations are stored in the `/tmp` of the instance that served the request. Previews and immediate downloads work (the response includes `imageDataUrl`), but likes or `/c/[id]` links may fail if another instance handles the request. Configure `DATABASE_URL` for production.

## Known limitations

- The in-memory rate limit is not global across serverless instances.
- The sample art (`public/showcase/*.jpg`) is static showcase artwork; your own illustrations are generated on demand.
- `demo` mode is not a diffusion model: it is a procedural vector illustration, and the UI always says so.
- Real generation depends on the balance/quota of the configured API key.

## Further documentation

- [`docs/AUDITORIA-COMPETENCIA.md`](docs/AUDITORIA-COMPETENCIA.md): competitive research (14 products), capability matrix, Lighthouse/axe measurements and prioritized backlog (Spanish).
- [`docs/TRANSFORMATION-REPORT.md`](docs/TRANSFORMATION-REPORT.md): audit of the previous state, competitive analysis, architecture decisions, sprint plan and verification checklist (English).
- [`docs/INFORME-TRANSFORMACION.md`](docs/INFORME-TRANSFORMACION.md): the same report in Spanish.
- [`docs/GUIA-DESPLIEGUE-VERCEL.md`](docs/GUIA-DESPLIEGUE-VERCEL.md): step-by-step Neon + API keys guide (Spanish).

## Legal notice

PokéForge is a fan project not affiliated with Nintendo, Creatures Inc., GAME FREAK or The Pokémon Company. All generated creatures and illustrations are original; franchise names and characters are not used in prompts.
