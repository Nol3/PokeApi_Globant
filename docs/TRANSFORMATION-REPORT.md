# Transformation report — PokéForge AI

> Project: `Nol3/PokeApi_Globant` · From Globant's PokeAPI to an AI creature creator with collectible TCG cards.
> Date: December 2026. This document separates **audited facts** from **new proposals** and summarises the seven phases of the brief.
> Spanish version: [`INFORME-TRANSFORMACION.md`](INFORME-TRANSFORMACION.md).

---

## Phase 1 — Technical, UX/UI and security audit

### Audited facts (previous state, commit `38f88fd`)

**Stack and dependencies**
- Next.js `^16.0.0` (App Router, Turbopack) with **React 18.2** and `@types/react` 18; `eslint` 10 and `eslint-config-next` 16 coexisted with the `next lint` script, removed in Next 16.
- `@auth/core: ^0.34.3` and `next-auth: ^4.24.14` (`next-auth` 4.24.15's peer requires `@auth/core` exactly `0.34.3`).
- Dead dependencies: `@shadcn/ui`, axios, 8 `@radix-ui/*` packages, `react-hook-form`, `@hookform/resolvers`, `next-themes`, `tailwindcss-animate`. Duplicated UI (`app/components/ui/card.tsx` and `components/ui/card.tsx`), two `use-toast` files, `components.json` and a `jsconfig.json` overriding the `tsconfig` alias.
- No clean `npm install` without peer warnings (React 18 vs Next 16); no tests, no CI, outdated README (mentioned `cd ex00`, a folder that no longer existed).

**Image generation**
- `lib/pollinations.ts` built a **public Pollinations URL in the browser** (`image.pollinations.ai/prompt/...`, `sdxl` model, 512×512) and did a `HEAD` request from the client. No real error handling, retries, abuse/cost control or prompt privacy; the image depended on a third party with no SLA and was rendered from their domain.
- The prompt was in English but type/style descriptors were loose lists; no TCG art direction and no defence against trademarked characters.

**Authentication and data**
- `lib/auth.ts`: GitHub OAuth with a hand-computed `redirect_uri`, a literal fallback secret `"your-secret-key-here"` and no user `id` exposed in the session.
- **Zero persistence**: no way to save creations, likes, history or a collection. The session was only used to show "Sign out".

**Downloads and UX**
- Client-side download via `fetch(imageUrl)` + `blob()`: depended on Pollinations CORS and had no failure handling; only fetched the 512×512 illustration, no composed card.
- Minimal UI (generic shadcn card with spinner and error text), no themed states, weak accessibility (few labels), no card-specific responsive layout, no loading modes or micro-interactions.
- The form was name + type + style; no free description and no creature sheet (stats, attacks, rarity).

**Security risks found**
1. Weak default JWT secret when the env var was missing.
2. Third-party calls from the browser (no quota or content control).
3. No centralised input validation or size limits.
4. No rate limiting; anyone could automate unlimited generations against the provider.
5. No security headers (`X-Frame-Options`, `nosniff`, `Referrer-Policy`).

### New proposals implemented

| Problem | Implemented solution |
| --- | --- |
| Broken/bloated stack | React 19.3 + Next 16.5 + TypeScript 5.9; `next-auth` 4.24.15 + `@auth/core` 0.34.3; pruned 12 dependencies and all duplicated UI; flat `eslint.config.mjs` with `eslint-config-next` 16. |
| Outdated generator | Server-side `ImageProvider` adapter with FLUX.2, Nano Banana and a `demo` provider; keys never reach the client; the generated image is downloaded and re-served from our own store. |
| Useless account | JWT session exposing `user.id`; `pf_creations` and `pf_likes` tables; Likes, My creations, Explore and `/c/[id]`. |
| Fragile download | Same-origin route `/api/creations/:id/image` + card PNG export at 1575×2200 on `<canvas>`. |
| No tests/quality gates | 37 Vitest tests, `tsc --noEmit`, ESLint, verified production build and a real-browser E2E run documented below. |
| Security | Zod 4, HTML/control/trademark sanitization, rate limit, security headers, image CSP, dev-only fallback secret. |

---

## Phase 2 — Competitive analysis and differentiation

### Reference categories (qualitative assessment)

| Category | Representative examples | Strong | Weak |
| --- | --- | --- | --- |
| Official card apps | Pokémon TCG Pocket / Pokémon TCG Live | Social features and authentic card polish | No custom creatures or generative AI |
| "Card maker" generators | Custom card maker websites/apps using your own image | Card templates and basic export | No creature generation, no coherent stats, no account/collection; often watermarked or low resolution |
| General AI image generators | Image chatbots (Midjourney, DALL·E/Gemini, Flux playgrounds) | Image quality | No TCG format, no attributes, no persistence or frame; long technical prompts |
| Creature-making toys | "Fuse monsters" games, token generators | Fun and shareability | Limited or recycled art; little collectible-card quality |

**Conclusion:** nobody covers the full chain well: *free idea → AI illustration → coherent character sheet → real TCG card → account/collection → flawless export*.

### 5 implemented differentiators

1. **Dual creative input:** free prompt + type, personality and finish builder; the deterministic engine turns the idea into HP, ability, two attacks, weakness and flavor coherent with the type.
2. **Four TCG finishes with real visual identity:** Classic Holo, Illustration Rare, Special Art (full bleed) and Gold Secret; each changes frame, rarity, composition, prompt art direction and holo treatment.
3. **A living card, not an image:** React component with 3D tilt and pointer-following holo glare (`TcgCard`), container queries scaling from thumbnail to 420 px, and `prefers-reduced-motion` support.
4. **Real card export with no watermark:** programmatic Canvas 2D rendering (1575×2200 px) matching the DOM card hierarchy; original illustration download through a same-origin route.
5. **Account + collection + sharing:** persistent likes, personal gallery, public gallery, `/c/[id]` page with Open Graph, and full transparency of the enriched prompt sent to the model.

---

## Phase 3 — Updated AI image engine

### Why replace Pollinations

- A public URL built client-side: no hidden API key, no real model control, no SLA, no cost control, exposed to abuse.
- 512×512 SDXL quality insufficient for card art; no TCG art direction.
- Depended on third-party CORS for downloads; any policy change broke the app.
- No persistence and no way to audit which prompt the model received.

### Adapter architecture (server-side)

```
POST /api/generate
  ├─ Zod + rate limit + optional session
  ├─ buildCreaturePrompt()      → English, sanitized, no trademarked terms
  ├─ generateCreature()         → deterministic sheet
  └─ getImageProvider()
        ├─ flux2       BFL_API_KEY           /v1/{BFL_MODEL} → polling_url → download
        ├─ nano-banana GEMINI_API_KEY        models/{NANO_BANANA_MODEL}:generateContent
        └─ demo        no key required       deterministic procedural SVG (fallback)
```

- **Single interface** `ImageProvider { id, label, model, configured, generate(req) }`; `ImageProviderError` with codes (`provider_not_configured`, `provider_rejected`, `provider_timeout`, `provider_http_error`…).
- **Selection** (`lib/server/image/select.ts`): explicit `IMAGE_PROVIDER`, otherwise `BFL_API_KEY` → `GEMINI_API_KEY`/`GOOGLE_API_KEY` → `demo` (unit-tested).
- **Dimensions per finish:** 1152×768 (3:2) for classic frames; 832×1152 (portrait) for Special Art and Gold Secret. The Gemini adapter maps to the nearest supported aspect ratio (`3:2`, `3:4`).
- **Enriched prompt** (`lib/prompt.ts`): identity block, English type label with traits and environment, style direction, finish direction, type hex palette, lighting, format and a closing originality/safety clause (`No text, no letters, … no logos, no watermarks … original character design unrelated to any existing franchise`). Trademarked terms (`Pokémon`, `Pikachu`, `Charizard`…) are replaced with "original fantasy creature". The UI exposes it under "Ver prompt enriquecido".
- **Cost/latency:** `latencyMs` is stored and displayed; `demo` answers in milliseconds, real providers usually take seconds. The route sets `maxDuration = 60` on Vercel.
- **Protection:** the key is only read in `server-only` modules; client-facing errors contain no headers or secrets.

---

## Phase 4 — Modern Pokémon TCG design system

- **Palette:** ink background `#060812` with indigo/fuchsia/cyan glows; **18 type themes** with `base/light/deep/gradient`, icon, environment, cues and flavor snippets (`TYPE_THEMES`). Every card inherits `--type-base/light/deep` CSS variables.
- **Typography:** Outfit (display, 800 for names and damage) + Inter (body) via `next/font`; monospaced small-caps colophon.
- **Surfaces:** `glass` panels with blur and translucent border; primary buttons with amber→rose→violet gradient; visible `focus-visible`.
- **TCG card (`TcgCard` + `globals.css`):**
  - `container-type: inline-size` and all text/spacing in `cqw`; one component serves thumbnails and the live preview.
  - Layers: finish frame (type gradient, iridescent rainbow or gold filigree), inner surface, framed art window, header (name + HP + energy orb), info panel (rarity, ability, attacks with energy cost orbs, weakness/retreat, flavor, colophon), animated `tcg-foil` layer and pointer-following `tcg-glare`.
  - Layouts: classic (61 cqw art window), illustration (64.5 cqw), full-bleed special art with bottom scrim, gold with gold frame and inset art.
  - Energy orbs with radial gradient and type icon; rarity stars; container query hiding longer descriptions below 250 px.
- **States:** themed `CardSkeleton` using the selected type/finish palette + rotating messages ("Invocando energía elemental…", "Aplicando la lámina holográfica…"); `animate-pop` when the card appears; custom toasts with an action (e.g. "Entrar con GitHub").
- **Accessibility:** explicit labels, `aria-pressed` chips, `role=tablist/tab`, modal with `role=dialog`, `aria-modal`, Escape close and scroll lock, `aria-live` toasts and loading states, visible focus and `prefers-reduced-motion` support.

---

## Phase 5 — Authentication, likes and downloads

### Authentication flow

- `next-auth` v4 with `GithubProvider` and **JWT** strategy; `session` callback exposes `user.id` (provider id).
- Header (`SiteHeader`): session state, avatar/name and "Cerrar sesión"; otherwise "Entrar con GitHub".
- **Guest:** can generate, view the card, download and open public links. Pressing "Me gusta" shows an explanatory toast with an "Entrar con GitHub" action that returns to the same URL. The collection section shows a login panel with a CTA.
- **Development:** `DEV_AUTH=1` registers a "dev" `CredentialsProvider` **only** when `NODE_ENV !== "production"`; the "Demo local" button appears in development only.

### Data model

```sql
pf_creations (
  id text primary key,
  created_at timestamptz default now(),
  owner_id text,                -- GitHub id (nullable: guests)
  name, type, style, frame, description, prompt text,
  creature jsonb,               -- full deterministic sheet
  provider, model text, latency_ms int,
  image_mime text, image_data text  -- base64
);
pf_likes (
  user_id text,
  creation_id text references pf_creations(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, creation_id)
);
```

- `CreationStore` with two implementations: `PostgresCreationStore` (persistent, multi-instance, idempotent schema creation) and `FileCreationStore` (JSON + image files; useful locally; on Vercel it uses `/tmp` and is ephemeral).
- Idempotent likes (`ON CONFLICT DO NOTHING` / `INSERT OR IGNORE`), counts annotated on every query and `liked` computed for the current viewer.
- Creations carry `owner_id` (when signed in) for "My creations"; every creation is visible in Explore and by link.

### Reliable downloads

- **Illustration:** `fetch('/api/creations/:id/image')` (same origin; no provider CORS) → blob → `<a download>`; a freshly generated creation also exposes its `imageDataUrl`.
- **Card:** `renderCreationCardPng(creation, { scale: 2.5 })` draws on `<canvas>` (630×880 logical pixels scaled ×2.5): frame, art (cover crop biased upwards to keep heads), scrims, fitted/ellipsised text, orbs, stars, stats, flavor and colophon → `canvas.toBlob('image/png')` → 1575×2200 px.
- **Image server:** real `Content-Type`, `Content-Length`, `Cache-Control: public, max-age=31536000, immutable`, `Content-Disposition` inline or attachment with a safe slug, `nosniff` and `CSP: default-src 'none'`.

---

## Phase 6 — Sprint migration plan and checklist

### Sprints executed

| Sprint | Scope | Status |
| --- | --- | --- |
| 0 | Audit, dependency pruning, React 19 / Next 16.5 / TS 5.9 upgrade, flat ESLint, baseline build | ✅ |
| 1 | Shared domain: types/themes, Zod validation, enriched prompt, deterministic engine, 37 unit tests | ✅ |
| 2 | Server: auth, file/Postgres stores, FLUX.2/Nano Banana/demo providers, rate limit, API and health routes | ✅ |
| 3 | UI: design system, `TcgCard`, skeleton, form, actions, modal, collection, explore, header/footer, 404 | ✅ |
| 4 | Canvas 2D export, illustration download, sharing, `/c/[id]` page with Open Graph, sample images | ✅ |
| 5 | README (ES/EN), `.env.example`, report (ES/EN), deployment guide, production build, real-browser E2E (desktop + mobile) | ✅ |
| 6 | Portfolio spotlight below the existing projects + case study page + e2e/axe/bundle checks | ✅ |
| 7 (user) | Add `BFL_API_KEY`/`GEMINI_API_KEY` and `DATABASE_URL` in Vercel for real AI and durable persistence | ⏳ requires keys/account |

### Verification checklist (actual results from this iteration)

- [x] Clean `npm install` with React 19 and Next 16 (no `--legacy-peer-deps`).
- [x] `npm run typecheck` — 0 errors.
- [x] `npm run lint` — 0 errors/warnings.
- [x] `npm test` — **37/37** tests (prompt, creature, validation, file store, providers, rate limit).
- [x] `npm run build` — compiles and prerenders `/`, `/icon.svg`; API routes and `/c/[id]` dynamic.
- [x] Real-browser E2E (Edge headless + Playwright, `next dev` server with `IMAGE_PROVIDER=demo`):
  - initial load with sample images and no horizontal overflow (1440 px and 390 px);
  - generation from the real form (name Aurovyn, Ice, Mystical, Gold Secret) → card rendered and prompt visible;
  - "Like" as a guest → toast with a sign-in CTA (no crash);
  - local login (`DEV_AUTH=1`) → persisted like (`Guardada · 1`), card in the collection;
  - detail modal, Escape close;
  - card PNG download 1575×2200 (3.1 MB) and illustration SVG download;
  - copy link → `/c/[id]` with the right H1;
  - Explore with a real creation; zero console errors.
- [x] Production deployment verified: `/api/health`, `/`, `/api/auth/providers`, `POST /api/generate` (live "Lumyra" creation), `/c/[id]` and the live portfolio spotlight (asset HTTP 200, visible text, zero console errors).
- [x] Portfolio: `tsc -b`, `vite build`, bundle budget within limits (126.2 KiB JS / 9.0 KiB CSS gzip < 140/12), **17 Playwright tests** (e2e + axe, including the new `/pokeforge/caso-estudio/` page) green.

### Environment variables required on Vercel

`GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` (already present for the previous auth) · `BFL_API_KEY` **or** `GEMINI_API_KEY` (real AI) · `DATABASE_URL` (durable persistence). Optional: `IMAGE_PROVIDER`, `BFL_MODEL`, `NANO_BANANA_MODEL`, `RATE_LIMIT_GENERATE`.

Step-by-step guide (Spanish): [`GUIA-DESPLIEGUE-VERCEL.md`](GUIA-DESPLIEGUE-VERCEL.md).

---

## Phase 7 — Featured integration in the portfolio

**Done:** the portfolio (`Portfolio_Nol3`) keeps F1 Steward, TransPoker and all four existing cards untouched (including the old PokeAPI card) and adds **PokéForge AI** as a spotlight (`#pokeforge`) **right below the project list**, before the GitHub CTA:

- Same visual language as the other featured blocks (`TiltCard`, `spotlight`, gradient border, top accent line, `CountUp` KPIs, stack chips, CTA and note), with its own amber→fuchsia→violet identity.
- **Interactive preview:** a real TCG card rendered by the app (Pyrofel, Illustration Rare) with its own 3D tilt, pointer-following holo sheen and a second gold card peeking behind; floating animation; respects `prefers-reduced-motion`.
- Bilingual ES/EN copy in `translations.tsx` (matching keys in both languages), 3 engineering decisions, KPIs (2 engines, 4 finishes, 1575×2200 px, 37 tests), stack and CTAs: "Try the app", "View code on GitHub" and "Case study".
- Assets: `public/projects/pokeforge-card.png` (1050×1470) and `pokeforge-card-2.png`, captured from the real component.
- New e2e test in `e2e/portfolio.spec.ts` checking content, links, image and **position after the existing cards**.
- **Case study:** static page at `/pokeforge/caso-estudio/` matching the existing case-study design (amber accent), with Article + FAQPage + BreadcrumbList JSON-LD, real screenshots (`studio.jpg`, `modal.jpg`, `explore.jpg`, `mobile.jpg`), honest limits, metrics and a FAQ; covered by `e2e/pokeforge.spec.ts` and the axe accessibility suite.
- `public/sitemap.xml` and `public/llms.txt` updated with the new page.

**Remaining for the user:** both repos are on `main` for Vercel auto-deploy; production checks must be repeated after the deploy (CI run id, deployment status and live markers).


---

## Post-audit update — P0/P1 features (17 Dec 2026)

- **Reference photo → creature** (`lib/image-reference.ts`, optional `reference` in `POST /api/generate`): browser-side downscale to 1024 px plus palette and type suggestion; Nano Banana sends the photo as `inline_data`, FLUX.2/demo use its palette. The original photo is never stored.
- **Card editor and variations** (`PATCH /api/creations/:id`, `POST /api/creations/:id/variation`): edit name, HP, category, ability, both moves and flavor with Zod; owner or guest edit-token authorization (`x-edit-token`, SHA-256 hash in the store); deterministic "another roll" and "another illustration" with URL versioning (`?v=`).
- **4-card sets** (`lib/sets.ts`, `POST /api/sets/generate`, `/s/[setId]`): theme-driven types, shared style/finish, numbering `001–004`, public page with OG and ZIP export (1260×1760 card PNGs, illustrations, `set.json`, `LEEME.txt`) with a dependency-free ZIP writer (`lib/zip.ts`).
- **300 DPI print package** (`lib/print-export.ts`, `lib/png-dpi.ts`, `lib/pdf-lite.ts`): bleed PNG 825×1125, trim PNG 750×1050, A4 print sheet with crop marks, card back and guide; `pHYs` 300 DPI metadata verified with Pillow.
- **Quality:** 73 unit tests across 12 files, `tsc` 0, ESLint 0, 19-route production build and real-browser E2E (photo → generate → edit → variations → print ZIP → 4-card set → set ZIP → set page → 403 without token → mobile no overflow).


---

## Second iteration — i18n, daily pack, missions, profile, remix & card back (17 Dec 2026)

- **ES/EN i18n** (`lib/i18n/dictionary.ts`, `lib/i18n/server.ts`, `components/pokeforge/I18nProvider.tsx`): `pf_lang` cookie, EN dictionary keyed by Spanish source strings (~420 keys with Spanish fallback), header switcher, localized `<html lang>`, metadata, Open Graph, Twitter, JSON-LD and "Surprise me" ideas.
- **Daily pack & missions** (`lib/pack.ts`, `lib/missions.ts`, `app/api/pack/route.ts`, `app/api/missions/route.ts`, `components/pokeforge/DailySection.tsx`): public odds 55/25/15/5 verified over 10,000 rolls; one pack per UTC day per actor; guests get an httpOnly `pf_actor` cookie and `ownerId` `guest:<uuid>`; missions for types, finishes, count, pack, complete set and reference photo; generate and sets routes now persist `source` and `ownerName`.
- **Public profile, remix & card back** (`app/u/[ownerId]`, `app/remix/[id]`, `app/dorso`, `components/pokeforge/{ProfileView,CardBackView}.tsx`): profile with OG and stats; remix that prefills the studio from samples or real creations; reusable card back (`renderCardBackCanvas`) downloadable as 300 DPI PNG (750×1050, `pHYs` verified with Pillow, distinct ES/EN output).
- **Store:** new `source` and `owner_name` columns with idempotent PostgreSQL migration and defaults in the file store.
- **Quality:** 86 tests across 15 files, 23 production routes, `tsc` 0, ESLint 0; real-browser E2E: ES→EN→ES switch, odds and idempotent pack opening, missions 1/6→3/6, guest-token edit (200), `/u/123456` profile with canonical and OG, 404 for guest profiles, sample and real remix, 300 DPI card back download in both languages, 4-card set and mobile no-overflow, zero console errors.


---

## Third iteration — bilingual chrome, pack animation, PWA & activation (17 Dec 2026)

- **Bilingual card chrome & OG** (`lib/card-chrome.ts`, `TcgCard`, `lib/card-render.ts`, `lib/{print-export,set-export}.ts`, OG route, `public/og-image-en.jpg`): `HP`, `Ability`, `Weakness`, `Retreat`, rarity and illustrator follow the active language in DOM, canvas export, set ZIP, print package and dynamic OG (`?lang=en` or cookie); `/c`, `/s`, `/u` metadata append `?lang`. A matching English 1200×630 static OG image was composed from two rendered cards.
- **Pack opening animation** (`DailySection.tsx`, `globals.css`): animated sealed pack (minimum 1.4 s before reveal), 3D card reveal, sparkles and rarity badge; `prefers-reduced-motion` disables animations without altering the flow.
- **Installable PWA** (`app/manifest.ts`, `public/sw.js`, `ServiceWorkerRegister.tsx`, `public/icons/*`, `next.config.js` headers): standalone manifest with 192/512/maskable/apple icons and shortcuts; service worker with static precache, network-first navigation caching and a bilingual offline page; APIs never cached.
- **Activation & verification** (`scripts/activate-vercel.mjs`, `scripts/verify-production.mjs`, `.env.activation.example`, `docs/ACTIVACION-VERCEL.md`): env validation plus real PostgreSQL check, Vercel API env upsert with redeploy polling, and a durability verifier (cross-instance reads, token edit, pack re-reads, missions, OG); local smoke 21/21.
- **Quality:** 89 tests across 16 files, 24 routes, `tsc` 0, ESLint 0; E2E: ES/EN chrome in DOM and PNG export, OG differs by query and cookie, animated opening (1.56 s, `pf-pack-reveal`), reduced-motion, active SW, offline `/` and `/dorso`, mobile 390 no overflow.


---

## Fourth iteration — free provider and production activation (17 Dec 2026)

- **Cloudflare Workers AI (free)** (`lib/server/image/cloudflare.ts`, `select/index/types`): synchronous REST adapter for FLUX.1 [schnell] using `CLOUDFLARE_ACCOUNT_ID`/`CLOUDFLARE_API_TOKEN` (10,000 Neurons/day, no card); request body is `{ prompt, steps }`, base64/binary handling, 429 quota and 400→422 rejection mapping; 5 new provider tests.
- **Tooling & docs**: `activate-vercel.mjs` validates and pushes Cloudflare vars; `.env.example`, `.env.activation.example`, READMEs and guides updated; local E2E against a mocked Cloudflare endpoint (health `provider=cloudflare`, generate 201, image served).
- **Real activation completed**: Vercel project `poke-api`, Neon `production` branch (`br-shiny-river-bgr3mh1i`), `IMAGE_PROVIDER=cloudflare`; `--push` redeployed (`dpl_F1iMyDmsDcTsTHL42BGehCqM6bEd` READY) and `verify-production.mjs` passed **21/21** with one real Cloudflare-generated creature. Live `/api/health`: `provider: cloudflare`, `persistence: postgres`, `persistenceDurable: true`, `demoMode: false`.
- **Quota fallback**: `lib/server/image/fallback.ts` wraps the Cloudflare provider and, on HTTP 429 (daily quota exhausted), generates the illustration with the demo provider (SVG) and stores the creation with `provider: "demo"`; other errors and paid providers pass through. Local E2E with a mocked 429: health `cloudflare`, generate 201 with SVG.
- **Cleanup**: `GEMINI_API_KEY` (zero free quota) removed from Vercel and `.env.activation`.
- **Quality:** 97 tests across 16 files, `tsc` 0, ESLint 0.
