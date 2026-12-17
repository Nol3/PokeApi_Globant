# Informe de transformación — PokéForge AI

> Proyecto: `Nol3/PokeApi_Globant` · Deformación de la PokeAPI de Globant en un creador de criaturas con IA y cartas TCG.
> Fecha: diciembre de 2026. Este documento separa **hechos auditados** de **propuestas nuevas** y resume las siete fases del encargo. Versión en inglés: [`TRANSFORMATION-REPORT.md`](TRANSFORMATION-REPORT.md). Guía de despliegue: [`GUIA-DESPLIEGUE-VERCEL.md`](GUIA-DESPLIEGUE-VERCEL.md).

---

## Fase 1 — Auditoría técnica, UX/UI y de seguridad

### Hechos auditados (estado anterior, commit `38f88fd`)

**Stack y dependencias**
- Next.js `^16.0.0` (App Router, Turbopack) con **React 18.2** y `@types/react` 18; `eslint` 10 y `eslint-config-next` 16 convivían con el script `next lint`, eliminado en Next 16.
- `@auth/core: ^0.34.3` y `next-auth: ^4.24.14` (el peer real de `next-auth` 4.24.15 exige `@auth/core` exactamente `0.34.3`).
- Dependencias muertas: `@shadcn/ui`, axios, 8 paquetes `@radix-ui/*`, `react-hook-form`, `@hookform/resolvers`, `next-themes`, `tailwindcss-animate`. Había UI duplicada (`app/components/ui/card.tsx` y `components/ui/card.tsx`), dos ficheros `use-toast`, `components.json` y un `jsconfig.json` que pisaba el alias de `tsconfig`.
- Sin `node_modules` instalable con `npm install` limpio sin avisos de peers (React 18 frente a Next 16); sin tests, sin CI, README obsoleto (hablaba de `cd ex00`, carpeta que ya no existe).

**Generación de imágenes**
- `lib/pollinations.ts` construía una **URL pública de Pollinations en el cliente** (`image.pollinations.ai/prompt/...`, modelo `sdxl`, 512×512) y hacía `HEAD` desde el navegador. No había gestión de errores real, ni reintentos, ni control de costes/abuso, ni ocultación del prompt; la imagen dependía de un tercero sin SLA y se mostraba directamente desde su dominio.
- El prompt estaba en inglés pero los descriptores de tipo/estilo eran listas sueltas; no había dirección artística de carta TCG ni defensa frente a personajes con marca registrada.

**Autenticación y datos**
- `lib/auth.ts`: GitHub OAuth con `redirect_uri` calculado a mano, `secret` con fallback literal `"your-secret-key-here"` y sin exponer `id` de usuario en sesión.
- **Cero persistencia**: no existía forma de guardar creaciones, «me gusta», historial ni colección. La sesión solo servía para mostrar “Cerrar sesión”.

**Descarga y UX**
- Descarga con `fetch(imageUrl)` + `blob()` desde el cliente: dependía de CORS de Pollinations y no gestionaba fallos; solo bajaba la ilustración 512×512, sin carta compuesta.
- UI mínima (tarjeta shadcn genérica con spinner y texto de error), sin estados temáticos, sin accesibilidad cuidada (labels escasos), sin responsive específico para la carta, sin modos de carga ni microinteracciones.
- El formulario era nombre + tipo + estilo; no había descripción libre ni ficha de criatura (stats, ataques, rareza).

**Riesgos de seguridad detectados**
1. Secreto JWT débil por defecto si faltaba la variable de entorno.
2. Llamadas a terceros desde el navegador (sin control de cuota ni de contenido).
3. Sin validación de entrada centralizada ni límites de tamaño.
4. Sin rate limiting; cualquiera podía automatizar generaciones ilimitadas contra el proveedor.
5. Sin cabeceras de seguridad (`X-Frame-Options`, `nosniff`, `Referrer-Policy`).

### Propuestas nuevas aplicadas

| Problema | Solución implementada |
| --- | --- |
| Stack roto/inflado | React 19.3 + Next 16.5 + TypeScript 5.9; `next-auth` 4.24.15 + `@auth/core` 0.34.3; poda de 12 dependencias y de toda la UI duplicada; `eslint.config.mjs` plano con `eslint-config-next` 16. |
| Generador obsoleto | Adaptador `ImageProvider` en servidor con FLUX.2, Nano Banana y proveedor `demo`; claves fuera del cliente; descarga de la imagen y re-servido desde almacén propio. |
| Sin cuentas útiles | Sesión JWT con `user.id`; tablas `pf_creations` y `pf_likes`; «Me gusta», «Mis creaciones», «Explorar» y `/c/[id]`. |
| Descarga frágil | Ruta same-origin `/api/creations/:id/image` + export PNG de la carta a 1575×2200 en `<canvas>`. |
| Sin tests ni calidad | 37 tests Vitest, `tsc --noEmit`, ESLint, build de producción verificado y prueba E2E en navegador real documentada. |
| Seguridad | Zod 4, saneado de HTML/controles/marcas, rate limit, cabeceras de seguridad, CSP de imágenes, secreto solo de desarrollo. |

---

## Fase 2 — Análisis competitivo y diferenciación

### Categorías de referencia (evaluación cualitativa)

| Categoría | Ejemplos representativos | Fuerte | Débil |
| --- | --- | --- | --- |
| Apps oficiales de cartas | Pokémon TCG Pocket / Pokémon TCG Live | Componente social y pulido de carta real | No permiten crear criaturas propias ni usar IA generativa |
| Generadores de cartas “card maker” | Webs y apps de crear cartas personalizadas con imagen propia | Plantillas de carta y export básico | Sin generación de criatura, sin stats coherentes, sin cuenta/colección; a menudo con marcas de agua o baja resolución |
| Generadores de personajes con IA | Chatbots de imágenes (Midjourney, DALL·E/Gemini, Flux en playgrounds) | Calidad de imagen | Sin formato TCG, sin atributos, sin persistencia ni marco; prompts largos y técnicas |
| Creadores lúdicos de criaturas | juegos tipo “fuse monsters”, generadores de fichas | Diversión y compartir | Arte limitado o reutilizado; poca calidad de carta coleccionable |

**Conclusión:** nadie cubre bien la cadena completa *idea libre → ilustración IA → ficha coherente → carta TCG real → cuenta/colección → export impecable*.

### 5 mejoras diferenciales implementadas

1. **Doble entrada creativa:** prompt libre + constructor de tipo, personalidad y acabado; el motor determinista convierte la idea en PS, habilidad, dos ataques, debilidad y flavor coherentes con el tipo.
2. **Cuatro acabados TCG con personalidad visual:** Holo Clásica, Ilustración Rara, Arte Especial (a sangre) y Secreta Dorada; cada uno cambia marco, rareza, composición, dirección artística del prompt y tratamiento holográfico.
3. **Carta viva, no una imagen:** componente React con tilt 3D y brillo holo que sigue al puntero (`TcgCard`), container queries para escalar de miniatura a 420 px y respeto por `prefers-reduced-motion`.
4. **Export de carta real sin marca de agua:** render programático en Canvas 2D (1575×2200 px) con la misma jerarquía visual que la carta DOM; descarga de ilustración original por ruta propia del mismo origen.
5. **Cuenta + colección + compartir:** «Me gusta» persistente, galería personal, galería pública, página `/c/[id]` con Open Graph, y transparencia total del prompt enriquecido usado por el modelo.

---

## Fase 3 — Motor de IA actualizado

### Por qué sustituir Pollinations

- Era una URL pública construida en el cliente: sin API key oculta, sin control de modelo real, sin SLA, sin control de costes y expuesta a abuso.
- Calidad 512×512 SDXL insuficiente para arte de carta; sin dirección artística TCG.
- Dependía de CORS del tercero para descargar; cualquier cambio de política rompía la app.
- No había persistencia ni forma de auditar qué prompt recibió el modelo.

### Arquitectura del adaptador (servidor)

```
POST /api/generate
  ├─ Zod + rate limit + sesión opcional
  ├─ buildCreaturePrompt()      → inglés, saneado, sin marcas registradas
  ├─ generateCreature()         → ficha determinista
  └─ getImageProvider()
        ├─ flux2       BFL_API_KEY           /v1/{BFL_MODEL} → polling_url → descarga
        ├─ nano-banana GEMINI_API_KEY        models/{NANO_BANANA_MODEL}:generateContent
        └─ demo        sin clave             SVG procedural determinista (fallback)
```

- **Interfaz única** `ImageProvider { id, label, model, configured, generate(req) }`; `ImageProviderError` con códigos (`provider_not_configured`, `provider_rejected`, `provider_timeout`, `provider_http_error`…).
- **Selección** (`lib/server/image/select.ts`): `IMAGE_PROVIDER` explícito o, si no, `BFL_API_KEY` → `GEMINI_API_KEY`/`GOOGLE_API_KEY` → `demo` (testeado).
- **Dimensiones según acabado:** 1152×768 (3:2) para marcos clásicos; 832×1152 (vertical) para Arte Especial y Secreta Dorada. El adaptador de Gemini mapea a la proporción soportada más cercana (`3:2`, `3:4`).
- **Prompt enriquecido** (`lib/prompt.ts`): bloque de identidad, tipo en inglés con rasgos y entorno, dirección de estilo, dirección de acabado, paleta hexadecimal del tipo, iluminación, formato y una cláusula final de seguridad/originalidad (`No text, no letters, … no logos, no watermarks … original character design unrelated to any existing franchise`). Sustituye términos con marca registrada (`Pokémon`, `Pikachu`, `Charizard`…) por «original fantasy creature». Se muestra en la UI en «Ver prompt enriquecido».
- **Coste/latencia:** `latencyMs` se guarda y se muestra; `demo` responde en milisegundos, los proveedores reales suelen tardar segundos. El route fija `maxDuration = 60` en Vercel.
- **Protección:** la clave solo se lee en módulos `server-only`; los errores que llegan al cliente no incluyen cabeceras ni secretos.

---

## Fase 4 — Sistema de diseño Pokémon TCG moderna

- **Paleta:** fondo tinta `#060812` con halos índigo/fucsia/cian; **18 temas de tipo** con `base/light/deep/gradient`, icono, entorno, cues y textos de sabor (tabla `TYPE_THEMES`). Cada carta hereda sus variables CSS `--type-base/light/deep`.
- **Tipografía:** Outfit (display, 800 para nombres y daños) + Inter (texto) vía `next/font`; colofón en versalitas monoespaciadas.
- **Superficies:** paneles `glass` con blur y borde translúcido; botones primarios con degradado ámbar→rosa→violeta; foco visible `focus-visible`.
- **Carta TCG (`TcgCard` + `globals.css`):**
  - `container-type: inline-size` y todo el texto/espaciado en `cqw`; un componente sirve para miniaturas y para la vista previa.
  - Capas: marco por acabado (degradado de tipo, arcoíris iridiscente o dorado con filigrana), superficie interior, ventana de arte con borde, cabecera (nombre + PS + orbe de energía), panel de información (rareza, habilidad, ataques con orbes de coste, debilidad/retirada, flavor, colofón), lámina `tcg-foil` animada y `tcg-glare` que sigue al puntero.
  - Layouts: clásico (ventana 61 cqw), ilustración (64,5 cqw), arte especial a sangre con scrim inferior, dorado con marco dorado y arte embutido.
  - Orbes de energía con gradiente radial y el icono del tipo; estrellas de rareza; container query para ocultar descripciones largas por debajo de 250 px.
- **Estados:** `CardSkeleton` temático con la paleta del tipo y acabado elegidos + mensajes rotatorios («Invocando energía elemental…», «Aplicando la lámina holográfica…»); `animate-pop` al aparecer la carta; toasts propios con acción (p. ej. «Entrar con GitHub»).
- **Accesibilidad:** labels explícitos, `aria-pressed` en chips, `role=tablist/tab`, modal con `role=dialog`, `aria-modal`, cierre con Escape y bloqueo de scroll, `aria-live` en toasts y estados de carga, foco visible y respeto por `prefers-reduced-motion`.

---

## Fase 5 — Autenticación, «Me gusta» y descarga

### Flujo de autenticación

- `next-auth` v4 con `GithubProvider` y estrategia **JWT**; callback `session` expone `user.id` (provider id) en `Session`.
- Cabecera (`SiteHeader`): estado de sesión, avatar/nombre y «Cerrar sesión»; si no hay sesión, «Entrar con GitHub».
- **Invitado:** puede generar, ver la carta, descargar y abrir enlaces públicos. Al pulsar «Me gusta» aparece un toast explicativo con acción «Entrar con GitHub» que vuelve a la misma URL. En la colección se muestra un panel con CTA de login.
- **Desarrollo:** `DEV_AUTH=1` registra un `CredentialsProvider` «dev» **solo** si `NODE_ENV !== "production"`; el botón «Demo local» solo aparece en desarrollo.

### Modelo de datos

```sql
pf_creations (
  id text primary key,
  created_at timestamptz default now(),
  owner_id text,                -- id de GitHub (nullable: invitados)
  name, type, style, frame, description, prompt text,
  creature jsonb,               -- ficha determinista completa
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

- `CreationStore` con dos implementaciones: `PostgresCreationStore` (persistente, multi-instancia, crea el esquema de forma idempotente) y `FileCreationStore` (JSON + ficheros de imagen; útil en local; en Vercel usa `/tmp` y es efímero).
- Likes idempotentes (`ON CONFLICT DO NOTHING` / `INSERT OR IGNORE`), conteo anotado en cada consulta y `liked` calculado para el visitante actual.
- Las creaciones llevan `owner_id` (si había sesión) para «Mis creaciones»; cualquier creación es visible en «Explorar» y por enlace.

### Descargas fiables

- **Ilustración:** `fetch('/api/creations/:id/image')` (mismo origen; sin CORS del proveedor) → blob → `<a download>`; si la creación se acaba de generar se usa también su `imageDataUrl`.
- **Carta:** `renderCreationCardPng(creation, { scale: 2.5 })` dibuja en `<canvas>` (630×880 lógicos escalados ×2,5) marco, arte (recorte `cover` sesgado hacia arriba para conservar cabezas), scrims, textos con ajuste y elipsis, orbes, estrellas, estadísticas, flavor y colofón → `canvas.toBlob('image/png')` → 1575×2200 px.
- **Servidor de imágenes:** `Content-Type` real, `Content-Length`, `Cache-Control: public, max-age=31536000, immutable`, `Content-Disposition` inline o attachment con slug seguro, `nosniff` y CSP `default-src 'none'`.

---

## Fase 6 — Plan de migración por sprints y checklist

### Sprints ejecutados

| Sprint | Alcance | Estado |
| --- | --- | --- |
| 0 | Auditoría, poda de dependencias, actualización a React 19 / Next 16.5 / TS 5.9, ESLint plano, build base | ✅ |
| 1 | Dominio compartido: tipos/temas, validación Zod, prompt enriquecido, motor determinista, 37 tests unitarios | ✅ |
| 2 | Servidor: auth, almacenes fichero/Postgres, proveedores FLUX.2/Nano Banana/demo, rate limit, rutas API y health | ✅ |
| 3 | UI: sistema de diseño, `TcgCard`, skeleton, formulario, acciones, modal, colección, explorar, cabecera/pie, 404 | ✅ |
| 4 | Export Canvas 2D, descarga de ilustración, compartir, página `/c/[id]` con Open Graph, imágenes de ejemplo | ✅ |
| 5 | README, `.env.example`, informe, build de producción, prueba E2E real en navegador (desktop + móvil) | ✅ |
| 6 | Integración en el portfolio como spotlight debajo de los proyectos existentes + e2e/axe/bundle | ✅ |
| 7 (usuario) | Añadir `BFL_API_KEY`/`GEMINI_API_KEY` y `DATABASE_URL` en Vercel para IA real y persistencia durable | ⏳ requiere claves/cuenta |

### Checklist de verificación (resultados reales de esta iteración)

- [x] `npm install` limpio con React 19 y Next 16 (sin `--legacy-peer-deps`).
- [x] `npm run typecheck` — 0 errores.
- [x] `npm run lint` — 0 errores/avisos.
- [x] `npm test` — **37/37** tests (prompt, criatura, validación, almacén de ficheros, proveedores, rate limit).
- [x] `npm run build` — compila y prerenderiza `/`, `/icon.svg`; rutas API y `/c/[id]` dinámicas.
- [x] E2E en navegador real (Edge headless con Playwright, servidor `next dev` con `IMAGE_PROVIDER=demo`):
  - carga inicial con imágenes de ejemplo y sin overflow horizontal (1440 px y 390 px);
  - generación con formulario real (nombre Aurovyn, Hielo, Místico, Secreta Dorada) → carta renderizada y prompt visible;
  - «Me gusta» como invitado → toast con CTA de login (no rompe);
  - login local (`DEV_AUTH=1`) → «Me gusta» persistido (`Guardada · 1`), colección con la tarjeta;
  - modal de detalle, cierre con Escape;
  - descarga de carta PNG 1575×2200 (3,1 MB) y de ilustración SVG;
  - copiar enlace → `/c/[id]` con H1 correcto;
  - «Explorar» con creación real; sin errores de consola.
- [x] Portfolio: `tsc -b`, `vite build`, presupuesto de bundles (126,2 KiB JS / 9,0 KiB CSS gzip < 140/12), **17 pruebas Playwright** (e2e + axe, incluida la página del caso de estudio) en verde.

### Variables de entorno requeridas en Vercel

`GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` (ya existían para la auth anterior) · `BFL_API_KEY` **o** `GEMINI_API_KEY` (IA real) · `DATABASE_URL` (persistencia durable). Opcionales: `IMAGE_PROVIDER`, `BFL_MODEL`, `NANO_BANANA_MODEL`, `RATE_LIMIT_GENERATE`.

---

## Fase 7 — Integración destacada en el portfolio

**Hecho:** el portfolio (`Portfolio_Nol3`) mantiene intactos F1 Steward, TransPoker y las cuatro tarjetas existentes (incluida la antigua ficha de PokeAPI) y añade **PokéForge AI** como spotlight (`#pokeforge`) **justo debajo de la lista de proyectos**, antes del CTA de GitHub:

- Mismo lenguaje visual que los otros destacados (`TiltCard`, `spotlight`, borde degradado, franja superior, KPIs con `CountUp`, chips de stack, CTA y nota), con identidad propia ámbar→fucsia→violeta.
- **Vista previa interactiva:** carta TCG real renderizada por la app (Pyrofel, Ilustración Rara) con tilt 3D propio, brillo holo que sigue al puntero y una segunda carta dorada asomando detrás; animación de flotación; respeta `prefers-reduced-motion`.
- Copia bilingüe ES/EN en `translations.tsx` (mismos campos en ambos idiomas), 3 decisiones de ingeniería, KPIs (2 motores, 4 acabados, 1575×2200 px, 37 tests), stack y CTAs «Probar la app» y «Ver código en GitHub».
- Assets: `public/projects/pokeforge-card.png` (1050×1470) y `pokeforge-card-2.png`, capturados del componente real.
- Test e2e nuevo en `e2e/portfolio.spec.ts` que comprueba contenido, enlaces, imagen y **posición posterior** a las tarjetas existentes; axe y presupuesto de bundles en verde.
- **Caso de estudio:** página estática en `/pokeforge/caso-estudio/` con el mismo diseño que los casos existentes (acento ámbar), JSON-LD Article + FAQPage + BreadcrumbList, capturas reales (`studio.jpg`, `modal.jpg`, `explore.jpg`, `mobile.jpg`), límites honestos, métricas y FAQ; cubierta por `e2e/pokeforge.spec.ts` y por la suite de accesibilidad axe. `sitemap.xml` y `llms.txt` actualizados.

**Pendiente del usuario:** los cambios del portfolio y de la app quedan en `main` para autodespliegue en Vercel; las capturas finales de producción deben confirmarse tras el despliegue.


---

## Actualización posterior — funciones P0/P1 (17 dic 2026)

Tras la auditoría competitiva se implementaron y verificaron en local:

- **Foto de referencia → criatura** (`lib/image-reference.ts`, `reference` opcional en `POST /api/generate`): reducción a 1024 px y extracción de paleta/tipo sugerido en el navegador; Nano Banana envía la foto como `inline_data` y FLUX.2/demo usan su paleta. La imagen original no se persiste.
- **Editor de carta y variaciones** (`PATCH /api/creations/:id`, `POST /api/creations/:id/variation`): edición de nombre, PS, categoría, habilidad, ataques y flavor con Zod; autorización por dueño o token de invitado (`x-edit-token`, hash SHA-256 en el almacén); «Otra ilustración» y «Otra tirada» determinista con versión de URL (`?v=`).
- **Sets de 4 cartas** (`lib/sets.ts`, `POST /api/sets/generate`, `/s/[setId]`): tipos según el tema, mismo estilo y acabado, numeración `001–004`, página pública con OG y export ZIP (cartas 1260×1760, ilustraciones, `set.json`, `LEEME.txt`) sin dependencias externas (`lib/zip.ts`).
- **Paquete de impresión 300 DPI** (`lib/print-export.ts`, `lib/png-dpi.ts`, `lib/pdf-lite.ts`): PNG con sangrado 825×1125, recorte 750×1050, hoja A4 con marcas de corte, dorso y guía; chunk `pHYs` a 300 DPI verificado.
- **Calidad:** 73 tests unitarios en 12 archivos, `tsc` 0, ESLint 0, build con 19 rutas y E2E real en navegador (foto → generación → edición → variaciones → ZIP de impresión → set de 4 → ZIP del set → página del set → permisos 403 sin token → móvil sin overflow).


---

## Segunda iteración — i18n, sobre diario, misiones, perfil, remix y dorso (17 dic 2026)

- **i18n ES/EN** (`lib/i18n/dictionary.ts`, `lib/i18n/server.ts`, `components/pokeforge/I18nProvider.tsx`): cookie `pf_lang`, diccionario EN indexado por texto fuente (≈420 claves con respaldo a español), conmutador en cabecera, `<html lang>`, metadatos, Open Graph, Twitter y JSON-LD localizados; «Sorpréndeme» con ideas en inglés.
- **Sobre diario y misiones** (`lib/pack.ts`, `lib/missions.ts`, `app/api/pack/route.ts`, `app/api/missions/route.ts`, `components/pokeforge/DailySection.tsx`): odds públicas 55/25/15/5 verificadas sobre 10 000 resultados; un sobre por día UTC por actor; actor invitado con cookie httpOnly `pf_actor` y `ownerId` `guest:<uuid>`; misiones de tipos, acabados, forjador, sobre, set completo y foto de referencia; `POST /api/generate` y `/api/sets/generate` guardan `source` y `ownerName`.
- **Perfil público, remix y dorso** (`app/u/[ownerId]`, `app/remix/[id]`, `app/dorso`, `components/pokeforge/{ProfileView,CardBackView}.tsx`): perfil con OG y estadísticas; remix que precarga el estudio desde ejemplos o creaciones reales; dorso reutilizable (`renderCardBackCanvas`) descargable en PNG 300 DPI (750×1050, `pHYs` verificado con Pillow, versión ES/EN distinta).
- **Almacén:** nuevas columnas `source` y `owner_name` con migración idempotente en PostgreSQL y valores por defecto en el almacén de ficheros.
- **Calidad:** 86 tests en 15 archivos, 23 rutas de producción, `tsc` 0, ESLint 0; E2E real: cambio ES→EN→ES, odds y apertura idempotente del sobre, misiones 1/6→3/6, edición con token de invitado (200), perfil `/u/123456` con canonical y OG, 404 en perfiles de invitado, remix de ejemplo y real, descarga de dorso 300 DPI en ambos idiomas, set de 4 y móvil sin overflow, sin errores de consola.


---

## Tercera iteración — chrome bilingüe, animación del sobre, PWA y activación (17 dic 2026)

- **Chrome de carta bilingüe y OG** (`lib/card-chrome.ts`, `TcgCard`, `lib/card-render.ts`, `lib/{print-export,set-export}.ts`, `app/api/creations/[id]/og/route.tsx`, `public/og-image-en.jpg`): `HP`, `Ability`, `Weakness`, `Retreat`, rareza e ilustrador se dibujan en el idioma activo en DOM, canvas, ZIP de set, impresión y OG dinámico (`?lang=en` o cookie); metadatos `/c`, `/s`, `/u` añaden `?lang`.
- **Animación del sobre** (`DailySection.tsx`, `globals.css`): sobre sellado animado (mínimo 1,4 s antes de revelar), revelación 3D, destellos y etiqueta de rareza; `prefers-reduced-motion` desactiva animaciones sin cambiar el flujo.
- **PWA instalable** (`app/manifest.ts`, `public/sw.js`, `components/pokeforge/ServiceWorkerRegister.tsx`, `public/icons/*`, cabeceras en `next.config.js`): manifest standalone con iconos 192/512/maskable/apple y atajos; service worker con precaché estático, navegación network-first con copia de respaldo y página offline bilingüe; APIs excluidas de caché.
- **Activación y verificación** (`scripts/activate-vercel.mjs`, `scripts/verify-production.mjs`, `.env.activation.example`, `docs/ACTIVACION-VERCEL.md`): comprobación de entorno y conexión a PostgreSQL, subida de variables por API de Vercel con redespliegue y espera, y verificación de durabilidad entre instancias; smoke local 21/21.
- **Calidad:** 89 tests en 16 archivos, 24 rutas, `tsc` 0, ESLint 0; E2E: chrome ES/EN en DOM y PNG, OG ES≠EN por query y por cookie, apertura animada (1,56 s, `pf-pack-reveal`), reduced-motion, SW activo, offline en `/` y `/dorso`, móvil 390 sin overflow.


---

## Cuarta iteración — proveedor gratuito y activación en producción (17 dic 2026)

- **Cloudflare Workers AI (gratis)** (`lib/server/image/cloudflare.ts`, `lib/server/image/{select,index,types}.ts`): adaptador FLUX.1 [schnell] por REST síncrono con `CLOUDFLARE_ACCOUNT_ID`/`CLOUDFLARE_API_TOKEN` (10 000 neuronas/día, sin tarjeta); cuerpo `{ prompt, steps }`, decodificación base64/binaria, 429→cuota, 400→422. Tests nuevos en `tests/providers.test.ts` (selección, credenciales ausentes, petición/respuesta simulada, cuota, rechazo y sin imagen).
- **Scripts y docs**: `scripts/activate-vercel.mjs` valida y sube las variables de Cloudflare; `.env.example`, `.env.activation.example`, README ES/EN y guías actualizados; E2E local con un Cloudflare simulado (health `provider=cloudflare`, generate 201 e imagen servida).
- **Activación real completada**: proyecto Vercel `poke-api`, Neon `production` (`br-shiny-river-bgr3mh1i`), `IMAGE_PROVIDER=cloudflare`; `--push` redesplegó (`dpl_F1iMyDmsDcTsTHL42BGehCqM6bEd` READY) y `verify-production.mjs` pasó **21/21** con una criatura real generada por Cloudflare. `/api/health` en vivo: `provider: cloudflare`, `persistence: postgres`, `persistenceDurable: true`, `demoMode: false`.
- **Fallback por cuota**: `lib/server/image/fallback.ts` envuelve al proveedor Cloudflare y, ante un HTTP 429 (cupo diario agotado), genera la ilustración con el proveedor demo (SVG) y la guarda con `provider: "demo"`; los demás errores y proveedores no cambian. E2E local con Cloudflare simulado devolviendo 429: health `cloudflare`, generate 201 con SVG.
- **Limpieza**: eliminada `GEMINI_API_KEY` (cuota 0) de Vercel y de `.env.activation`.
- **Calidad:** 97 tests en 16 archivos, `tsc` 0, ESLint 0.
