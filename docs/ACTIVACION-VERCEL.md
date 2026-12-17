# Activación de producción en Vercel

Objetivo: que PokéForge deje de ser efímero (hoy `persistence: "file"`, `demoMode: true`) y pase a tener **PostgreSQL durable**, **proveedor de IA real** y las claves de sesión correctas. Son dos recursos de terceros que requieren tu cuenta; todo lo demás está automatizado.

## Requisitos (una sola vez)

1. **Neon** (plan gratuito vale para empezar):
   - Crea un proyecto en [neon.tech](https://neon.tech) (región EU Central, la más cercana a España).
   - Copia la **connection string** con `sslmode=require` (la variante *pooled* `...-pooler...` funciona bien con `pg`).
   - No hace falta ejecutar SQL: la app crea `pf_creations`, `pf_likes` y las columnas nuevas (`reference`, `set_meta`, `edit_token_hash`, `variation_salt`, `source`, `owner_name`) de forma perezosa e idempotente en la primera petición.
2. **Proveedor de IA real** (elige uno):
   - **Cloudflare Workers AI (gratis, sin tarjeta)**: crea una cuenta en [dash.cloudflare.com](https://dash.cloudflare.com), ve a **Workers AI → Use REST API → Create a Workers AI API Token** y copia el **Account ID** y el **API Token** (permisos *Workers AI Read* y *Workers AI Edit*). Rellena `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` e `IMAGE_PROVIDER=cloudflare`. Cupo gratuito: 10 000 neuronas/día (≈170 imágenes FLUX.1 schnell; se reinicia a las 00:00 UTC).
   - **FLUX.2** (acabado superior): `BFL_API_KEY`.
   - **Nano Banana**: `GEMINI_API_KEY` o `GOOGLE_API_KEY`. Si hay foto de referencia, la app elige Nano Banana automáticamente. Ojo: la generación de imágenes requiere facturación activada en Google (el nivel gratuito tiene cuota 0 para estos modelos).
3. **Vercel**: token en [vercel.com/account/tokens](https://vercel.com/account/tokens) (`VERCEL_TOKEN`). Si el proyecto está en un equipo, añade `VERCEL_TEAM_ID`.
4. **GitHub OAuth** (si aún no está en Vercel): crea una OAuth App en GitHub con callback `https://poke-api-9egb.vercel.app/api/auth/callback/github` y anota `GITHUB_ID` y `GITHUB_SECRET`.

## Pasos

```bash
cp .env.activation.example .env.activation   # rellena los valores reales (está en .gitignore)
node scripts/activate-vercel.mjs --check     # valida formato y prueba la conexión a PostgreSQL
node scripts/activate-vercel.mjs --push     # con VERCEL_TOKEN dentro de .env.activation o en el entorno
```

`--push` lee `VERCEL_TOKEN` de `.env.activation` (o del entorno) y hace, sin mostrar secretos:

1. Localiza el proyecto `poke-api` en Vercel.
2. Crea o actualiza con `PATCH` cada variable de `.env.activation` en `production`, `preview` y `development`.
3. Redespliega la última producción lista y espera a `READY` (hasta 6 minutos).
4. Ejecuta `node scripts/verify-production.mjs` automáticamente.

Opciones útiles: `--dry-run` (enseña qué subiría sin llamar a la API), `--skip-db-check`, `--skip-redeploy`, `--project <nombre>`, `--team <id>`.

## Verificación de durabilidad

```bash
node scripts/verify-production.mjs              # producción (exige postgres + IA real)
node scripts/verify-production.mjs --with-variation   # añade una variación real de ficha (coste extra)
```

Qué comprueba:

- `/api/health`: `persistence: "postgres"`, `persistenceDurable: true`, `providerConfigured: true`, `demoMode: false`.
- Genera **1 criatura real** (coste mínimo) como invitado y la lee **6 veces** seguidas para cruzar instancias serverless; luego la edita con `x-edit-token` y confirma que el `PATCH` sin token se rechaza.
- Página compartida `/c/[id]`, OG dinámico ES/EN, `/dorso`, manifest PWA, service worker y OG estático inglés.
- Abre el **sobre diario** con la cookie de invitado y lo relee 4 veces: debe devolver `openedToday: true` y la **misma** carta en todas.
- `/api/missions` debe reflejar la misión «Primer sobre» completada.

Antes de activar, este script sale con código 1 y explica exactamente qué falta (es lo esperado hoy). Para un smoke local contra el servidor de desarrollo sin postgres/IA real: `node scripts/verify-production.mjs --base http://localhost:3600 --allow-nondurable`.

## Después de activar

- Vuelve a pasar Lighthouse (`/` móvil) y comprueba en Vercel que `/api/health` ya responde `postgres` y el proveedor real.
- El plan gratuito de Neon suspende la base tras un tiempo de inactividad; la primera petición del día puede tardar ~1 s en despertarla.
- Coste orientativo: cada criatura/variación consume una generación del proveedor; el sobre diario consume una por usuario y día. Los límites por IP se controlan con `RATE_LIMIT_*`.
- Si rotas `NEXTAUTH_SECRET`, las sesiones abiertas se invalidan (los usuarios vuelven a entrar).
