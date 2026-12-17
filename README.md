# PokéForge AI

**Español** · [English](README.en.md)

**Crea criaturas Pokémon imaginarias a partir de una descripción libre y llévate su carta TCG coleccionable con holo interactivo.**

Antes: un buscador/formulario que consultaba PokeAPI y pintaba una imagen de Pollinations desde el navegador.
Ahora: un estudio de creación con IA en servidor (`FLUX.2` / `Nano Banana` / `Cloudflare Workers AI`), un motor determinista de stats y ataques, una carta TCG moderna interactiva (tilt 3D + lámina holográfica), inicio de sesión con GitHub, colección persistente, exportación a PNG de **1575 × 2200 px** y página pública para compartir cada carta.

- **App en vivo:** https://poke-api-9egb.vercel.app/
- **Repositorio:** https://github.com/Nol3/PokeApi_Globant
- **Portfolio:** https://nol3.vercel.app/#pokeforge
- **Caso de estudio:** https://nol3.vercel.app/pokeforge/caso-estudio/
- **Guía paso a paso (Neon + API keys en Vercel):** [`docs/GUIA-DESPLIEGUE-VERCEL.md`](docs/GUIA-DESPLIEGUE-VERCEL.md)

> En Vercel, sin claves de IA configuradas, la app arranca en **modo demo** (ilustración vectorial procedural generada en servidor) para que todo el flujo funcione de extremo a extremo. Al añadir `BFL_API_KEY`, `GEMINI_API_KEY` o las credenciales gratuitas de Cloudflare Workers AI (`CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`) empieza a ilustrar con IA real.

---

## Funcionalidades

| Área | Qué hace |
| --- | --- |
| **Estudio de creación** | Descripción libre (hasta 400 caracteres), nombre, 18 tipos elementales, 6 estilos de personalidad y 4 acabados de carta con distinta rareza. Botón «Sorpréndeme» con 10 ideas. |
| **Foto de referencia** | Sube una foto (JPG/PNG/WebP ≤ 12 MB): se reduce en el navegador a 1024 px, extrae hasta 5 colores dominantes y sugiere el tipo elemental. Con Nano Banana viaja como imagen de referencia; con FLUX.2 o demo inspira la paleta. La foto original no se guarda. |
| **Editor y variaciones** | Edita nombre, PS, categoría, habilidad, los dos ataques y el flavor (Zod + `PATCH` con token de creador invitado o sesión). «Otra ilustración» y «Otra tirada» regeneran arte o ficha conservando la identidad de la criatura. |
| **Sets de 4** | Un tema + nombre → 4 criaturas originales con estilo y acabado comunes, numeración 001–004 y página pública `/s/[id]`. Descarga ZIP con las 4 cartas PNG (1260×1760), las ilustraciones, `set.json` y `LEEME.txt`. |
| **Paquete de impresión** | ZIP con PNG a **300 DPI** con sangrado (825×1125), PNG de recorte (750×1050), hoja A4 con marcas de corte (PDF), dorso a 300 DPI y guía de impresión. Los PNG declaran su DPI con el chunk `pHYs`. |
| **Español / English** | Selector de idioma en la cabecera (cookie `pf_lang`): interfaz, metadatos, Open Graph, JSON-LD y datos estructurados en ES o EN, con `<html lang>` correcto. El botón «Sorpréndeme» también cambia de idioma. |
| **Sobre diario y misiones** | Un sobre al día por creador (cuenta o cookie de invitado `pf_actor`): rareza aleatoria con **probabilidades públicas** (55 % común, 25 % rara, 15 % épica, 5 % legendaria), carta guardada en la colección y 6 misiones de colección con barras de progreso. |
| **Perfil público, remix y dorso** | Perfil público `/u/[ownerId]` con estadísticas, OG y grid; «Remixar» cualquier carta (`/remix/[id]` precarga el estudio con tipo, estilo y acabado); página `/dorso` con el dorso oficial descargable en PNG 300 DPI. |
| **Chrome de carta bilingüe** | Las etiquetas fijas de la carta (`PS`/`HP`, `Habilidad`/`Ability`, `Debilidad`/`Weakness`, `Retirada`/`Retreat`, rareza) cambian con el idioma en la carta DOM, el export PNG de canvas, el ZIP de set, el paquete de impresión y el OG dinámico (`?lang=en`). El OG estático de portada tiene versión inglesa (`/og-image-en.jpg`). |
| **PWA instalable** | Manifest (`/manifest.webmanifest`) en modo `standalone`, iconos 192/512/maskable/apple-touch, atajos a «Sobre diario» y «Forjar», service worker con caché de estáticos y página sin conexión bilingüe; las APIs nunca se cachean. |
| **Activación y verificación** | `node scripts/activate-vercel.mjs --check` valida y prueba PostgreSQL; `--push` sube las variables a Vercel y redespliega; `node scripts/verify-production.mjs` comprueba durabilidad entre instancias (salud, generación, edición, sobre y misiones). Guía: `docs/ACTIVACION-VERCEL.md`. |
| **Motor de criatura** | HP, categoría, altura, peso, nº de Pokédex, habilidad, 2 ataques (coste, daño y descripción), debilidad, coste de retirada y flavor **deterministas** a partir de los datos del formulario. |
| **Ilustración con IA** | Adaptador `ImageProvider` en servidor con prioridad `FLUX.2` (Black Forest Labs) → `Nano Banana` (Gemini) → `Cloudflare Workers AI` (FLUX.1 schnell, cupo gratuito diario) → `demo` (SVG procedural). Si Cloudflare agota su cupo diario (HTTP 429), la generación cae automáticamente al modo demo procedural para no romper la app. Prompt enriquecido en inglés, saneado y visible en la UI. |
| **Carta TCG** | Componente único con container queries (`cqw`) que escala de miniatura a 420 px. Cuatro acabados: Holo Clásica, Ilustración Rara, Arte Especial (a sangre) y Secreta Dorada. Tilt 3D y brillo holo que siguen al puntero. |
| **Cuenta y colección** | GitHub OAuth (NextAuth). «Me gusta» persistente por usuario, pestañas *Me gusta / Mis creaciones*, galería y modal de detalle. Como invitado puedes crear, descargar y compartir; al pulsar ♥ se ofrece iniciar sesión. |
| **Descargas** | Carta completa en PNG 1575 × 2200 px dibujada en `<canvas>` (sin html2canvas ni marcas de agua) e ilustración original vía ruta same-origin (sin CORS del proveedor). |
| **Compartir** | Página `/c/[id]` con metadatos Open Graph/Twitter, botón de copiar enlace y CTA para crear la propia. |
| **Explorar** | Galería pública con las últimas creaciones (o cartas de ejemplo si aún no hay ninguna). |
| **Seguridad** | API keys solo en servidor, validación Zod, saneado de prompt y de marcas registradas, rate limit por IP/usuario, cabeceras de seguridad y CSP en la ruta de imágenes. |

## Stack

- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript 5.9** (estricto) · **Tailwind CSS 3.4**
- **next-auth 4.24** + `@auth/core` 0.34.3 (GitHub OAuth, JWT)
- **Zod 4** (validación compartida cliente/servidor) · **lucide-react**
- **PostgreSQL** (`pg`, esquema creado de forma idempotente) o almacén de ficheros local
- **FLUX.2** (BFL API), **Gemini / Nano Banana** y **Cloudflare Workers AI** vía `fetch` nativo; sin SDKs pesados
- **Vitest 5** (97 tests unitarios) · ESLint 9 (flat config) · `tsc --noEmit`

## Arquitectura

```
app/
  page.tsx                      Home (server) → HomeClient (estudio + colección + explorar)
  c/[id]/page.tsx               Página pública de una carta (metadata Open Graph)
  api/
    generate/route.ts           POST: valida → rate limit → prompt → criatura → proveedor → guarda
    creations/route.ts          GET: recent | mine | liked
    creations/[id]/route.ts     GET detalle
    creations/[id]/image/route.ts  GET binario same-origin (inline o ?download=1)
    creations/[id]/like/route.ts   POST / DELETE (requiere sesión)
    health/route.ts             GET: proveedor y persistencia activos (sin secretos)
    auth/[...nextauth]/route.ts
components/pokeforge/           TcgCard, CardSkeleton, CreationForm, CreationActions,
                                CardModal, CollectionSection, ExploreSection, SiteHeader…
lib/
  shared/pokemon.ts             Tipos, temas por elemento, estilos, acabados, debilidades
  prompt.ts                     Prompt enriquecido + limpieza de marcas + semilla estable
  creature.ts                   Generador determinista (mulberry32)
  validation.ts                 Esquemas Zod y saneado de texto
  card-render.ts                Exportación PNG de la carta con Canvas 2D
  download.ts                   Descargas blob y enlace de compartir
  server/
    auth.ts / session.ts        NextAuth + usuario actual
    store/                      CreationStore: implementación fichero + PostgreSQL
    image/                      ImageProvider: flux2, nano-banana, demo, selector
    rate-limit.ts / http.ts / view.ts
tests/                          97 tests unitarios (Vitest)
docs/INFORME-TRANSFORMACION.md  Auditoría, análisis competitivo, plan por fases
```

Flujo de generación:

1. El cliente envía `{ name, description, type, style, frame }` a `POST /api/generate`.
2. El servidor valida con Zod, aplica rate limit (8 creaciones / 10 min / IP por defecto) y comprueba la sesión.
3. `buildCreaturePrompt` limpia la descripción, sustituye referencias con marca registrada y construye el prompt visual; `generateCreature` calcula la ficha determinista.
4. El proveedor activo genera la ilustración (3:2 para marcos clásicos, vertical para arte a sangre). Se guarda en el almacén (imagen + metadatos) y se devuelve la vista pública + `imageDataUrl` para pintar la carta al instante.
5. La carta se renderiza en cliente; «Me gusta» hace `POST/DELETE /api/creations/[id]/like`; las descargas van contra `/api/creations/[id]/image` y el export PNG se compone en `<canvas>`.

## Empezar en local

Requisitos: Node.js ≥ 20.9 (probado con 24) y npm.

```bash
npm install
cp .env.example .env.local   # opcional: sin claves arranca en modo demo
npm run dev                  # http://localhost:3000
```

- **Sin claves:** proveedor `demo` (SVG procedural en servidor). Todo funciona: generar, carta, descargas, explorar y compartir.
- **Probar «Me gusta» y la colección sin OAuth:** añade `DEV_AUTH=1` a `.env.local` y reinicia; aparecerá el botón **«Demo local»** en la cabecera. Solo se registra con `NODE_ENV !== "production"`.
- **Con IA real:** define `BFL_API_KEY` (FLUX.2), `GEMINI_API_KEY`/`GOOGLE_API_KEY` (Nano Banana) o `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` (Cloudflare Workers AI, gratis) y, si quieres, `IMAGE_PROVIDER` para forzar uno.
- **Con persistencia real:** define `DATABASE_URL` (Neon, Supabase, Vercel Postgres, Railway…). Las tablas `pf_creations` y `pf_likes` se crean solas en el primer uso.

Comandos:

```bash
npm run dev         # servidor de desarrollo
npm run build       # build de producción
npm run start       # servidor de producción
npm run lint        # ESLint (flat config, Next 16)
npm run typecheck   # tsc --noEmit
npm test            # Vitest (97 tests)
```

## Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `GITHUB_ID`, `GITHUB_SECRET` | Para login | OAuth App de GitHub. Callback: `https://TU_DOMINIO/api/auth/callback/github` (y `http://localhost:3000/...` en local). |
| `NEXTAUTH_SECRET` | En producción | Secreto de firma de sesión (`openssl rand -base64 32`). |
| `NEXTAUTH_URL` | Recomendada | URL pública de la app (p. ej. `https://poke-api-9egb.vercel.app`). |
| `BFL_API_KEY` | IA (opción A) | API key de Black Forest Labs para FLUX.2. `BFL_MODEL` (defecto `flux-2-pro`). |
| `GEMINI_API_KEY` / `GOOGLE_API_KEY` | IA (opción B) | API key de Google AI Studio para Nano Banana. `NANO_BANANA_MODEL` (defecto `gemini-3-pro-image`; también `gemini-3.1-flash-image`, `gemini-nano-banana-2.1`, `gemini-nano-banana-3`…), `NANO_BANANA_SIZE` (`1K`/`2K`/`4K`). |
| `CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_API_TOKEN` | IA (opción gratis) | Credenciales de Cloudflare Workers AI (10 000 neuronas/día gratis en Workers Free). `CLOUDFLARE_MODEL` (defecto `@cf/black-forest-labs/flux-1-schnell`), `CLOUDFLARE_STEPS` (1–8). |
| `IMAGE_PROVIDER` | No | Fuerza `flux2`, `nano-banana`, `cloudflare` o `demo`. Sin definir: FLUX.2 → Nano Banana → Cloudflare → demo. |
| `DATABASE_URL` | Recomendada en producción | PostgreSQL. Sin ella se usa un almacén de ficheros; en Vercel cae en `/tmp` (efímero y por instancia). |
| `RATE_LIMIT_GENERATE` | No | Creaciones por IP cada 10 min (defecto 8). |
| `RATE_LIMIT_VARIATION` | No | Variaciones por IP cada 10 min (defecto 12). |
| `RATE_LIMIT_SETS` | No | Sets completos por IP cada 10 min (defecto 2). |
| `RATE_LIMIT_PACK` | No | Sobres diarios por IP cada 10 min (defecto 20). |
| `POKEFORGE_DATA_DIR` | No | Directorio del almacén de ficheros (defecto `./.data`; `/tmp/pokeforge-data` en Vercel). |
| `DEV_AUTH` | No | `1` activa el login de prueba «Demo local» solo en desarrollo. |

## API

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/generate` | Genera criatura + ilustración (con `reference` opcional). Body JSON validado. `201 { creation, editToken }`. Errores `400/422/429/502/503/504`. |
| `PATCH` | `/api/creations/:id` | Edita nombre, descripción, PS, categoría, habilidad, ataques y flavor. Requiere dueño autenticado o cabecera `x-edit-token`. `{ creation }`. |
| `POST` | `/api/creations/:id/variation` | `{ kind: "art" | "sheet" }`: otra ilustración (misma ficha) u otra tirada (nueva ficha). Requiere dueño o `x-edit-token`. |
| `POST` | `/api/sets/generate` | `{ theme, setName, style, frame }` → 4 criaturas con estilo/acabado comunes. `201 { set, creations, editTokens }`. |
| `GET` | `/api/pack` | Estado del sobre diario: `{ openedToday, creation, odds, resetAt }`. Fija la cookie httpOnly `pf_actor` en invitados. |
| `POST` | `/api/pack` | Abre el sobre de hoy (idempotente: si ya se abrió devuelve `alreadyOpened: true`). `201 { creation, editToken, tier, stars, roll, odds }`. |
| `GET` | `/api/missions` | Progreso de las 6 misiones de colección del actor: `{ missions, completed, total }`. |
| `GET` | `/api/creations?scope=recent\|mine\|liked&limit=12` | Lista creaciones (las privadas exigen sesión). |
| `GET` | `/api/creations/:id` | Detalle público + `likes`/`liked` según visitante. |
| `GET` | `/api/creations/:id/image[?download=1]` | Binario de la ilustración con `Cache-Control: immutable`. |
| `POST` / `DELETE` | `/api/creations/:id/like` | Añade/quita «Me gusta» (sesión obligatoria). `{ liked, likes }`. |
| `GET` | `/api/health` | `{ ok, provider, model, providerConfigured, persistence, persistenceDurable, demoMode }`. |

## Rendimiento, SEO y accesibilidad

- Lighthouse móvil: **100 / 100 / 100 / 100** (rendimiento, accesibilidad, buenas prácticas, SEO) con entrega de imágenes ya optimizada.
- Ilustraciones de ejemplo en WebP 384/768 con `srcset`, `sizes` y `loading="lazy"` (≈ −89 % de bytes en la portada); carta protagonista con `priority`.
- `og-image.jpg` 1200×630 propio y **OG dinámico por carta** en `/api/creations/:id/og`; `robots.txt`, `sitemap.xml`, JSON-LD `WebApplication` y canonical.
- 0 violaciones de axe en portada y modal; caché `immutable` para `/showcase/*`.

## Seguridad

- **Claves solo en servidor:** las API keys de imagen se leen en `lib/server/image`, que importa `server-only`; el cliente nunca las ve ni llama al proveedor.
- **Validación y saneado:** Zod 4 en servidor (y en el formulario), saneado de etiquetas/caracteres de control, patrón estricto de nombre y sustitución de términos con marca registrada en el prompt. Sin `dangerouslySetInnerHTML`; React escapa todo el contenido.
- **Rate limiting:** ventana fija en memoria por IP (generación) y por usuario (likes). En serverless es por instancia; para límites globales estrictos, sustituir por Upstash/Redis.
- **Sesión:** NextAuth JWT; los endpoints de colección y likes exigen `getServerSession`. El `secret` de desarrollo nunca se usa en producción.
- **Cabeceras:** `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; las imágenes se sirven con `CSP: default-src 'none'` y `Content-Disposition` seguro.
- **Descargas sin CORS:** la ilustración siempre se descarga desde el mismo origen (nunca desde la URL firmada del proveedor).
- **Contenido:** el prompt pide una criatura original, familiar y sin texto/logos; los proveedores aplican su propia moderación (`safety_tolerance: 2` en FLUX.2).

## Despliegue en Vercel

1. El repo está conectado a Vercel: cada push a `main` despliega producción.
2. Configura en *Project → Settings → Environment Variables*: `GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL=https://poke-api-9egb.vercel.app` y, para IA real, `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` (gratis) **o** `BFL_API_KEY` **o** `GEMINI_API_KEY`.
3. Para colección persistente, crea una base PostgreSQL (Neon/Supabase/Vercel Marketplace) y añade `DATABASE_URL`. No hace falta migrar a mano: el esquema se crea en el primer uso.
4. Verifica: `https://poke-api-9egb.vercel.app/api/health` debe indicar `"providerConfigured": true` (o `"demoMode": true` si aún no hay clave) y `"persistenceDurable": true` cuando `DATABASE_URL` esté presente.

> **Modo sin `DATABASE_URL` en Vercel:** las creaciones se guardan en `/tmp` de la instancia que atendió la petición. La vista previa y las descargas inmediatas funcionan (la respuesta incluye `imageDataUrl`), pero los «Me gusta» o enlaces `/c/[id]` pueden fallar si otra instancia atiende la petición. Configura `DATABASE_URL` para producción.

## Limitaciones conocidas

- El rate limit en memoria no es global entre instancias serverless.
- La ilustración de ejemplo (`public/showcase/*.jpg`) es arte de muestra estático; las tuyas se generan bajo demanda.
- El modo demo (`demo`) no es un modelo de difusión: es una ilustración vectorial procedural; la UI lo indica siempre.
- La generación real depende del saldo/cuota de la API key configurada.

## Documentación adicional

- [`docs/AUDITORIA-COMPETENCIA.md`](docs/AUDITORIA-COMPETENCIA.md): investigación de 14 competidores, matriz de capacidades, mediciones Lighthouse/axe y backlog priorizado (español).
- [`docs/GUIA-DESPLIEGUE-VERCEL.md`](docs/GUIA-DESPLIEGUE-VERCEL.md): guía paso a paso para conectar Neon (PostgreSQL) y las API keys de FLUX.2 / Nano Banana en Vercel.
- [`docs/INFORME-TRANSFORMACION.md`](docs/INFORME-TRANSFORMACION.md): auditoría del estado anterior, análisis competitivo, decisiones de arquitectura, plan por sprints y checklist de verificación (español).
- [`docs/TRANSFORMATION-REPORT.md`](docs/TRANSFORMATION-REPORT.md): el mismo informe en inglés.
- [`README.en.md`](README.en.md): README en inglés.

## Aviso legal

PokéForge es un proyecto de fans sin afiliación con Nintendo, Creatures Inc., GAME FREAK ni The Pokémon Company. Las criaturas e ilustraciones generadas son originales; los nombres y personajes de la franquicia no se utilizan en los prompts.
