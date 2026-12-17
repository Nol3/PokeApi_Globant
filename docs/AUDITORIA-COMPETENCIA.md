# Auditoría competitiva y de optimización — PokéForge AI

> **Fecha:** 17 de diciembre de 2026 · **Autor:** Alejandro Cárdenas Parejo (con asistencia de Hermes Agent)
> **Alcance:** investigar el mercado actual de generadores de criaturas/cartas TCG con IA, auditar PokéForge AI frente a ellos (producto, UX, rendimiento, SEO y accesibilidad) y aplicar una primera tanda de optimizaciones verificables.
> **Método:** extracción directa de las páginas oficiales de 14 productos y de las notas oficiales de Pokémon (todas las fuentes al final); auditoría propia con Lighthouse 13.8.0 (móvil, Edge headless), axe-core 4 sobre portada y modal, peticiones de red reales con Playwright y revisión del código del repositorio. No se crearon cuentas de pago en los competidores: sus funciones y precios son los que declaran públicamente a la fecha de esta auditoría.
> **Relacionados:** [`INFORME-TRANSFORMACION.md`](INFORME-TRANSFORMACION.md) · [`GUIA-DESPLIEGUE-VERCEL.md`](GUIA-DESPLIEGUE-VERCEL.md) · caso de estudio público: <https://nol3.vercel.app/pokeforge/caso-estudio/>.

---

## 1. Resumen ejecutivo

**Lo que ya jugamos en primera división.** PokéForge parte de una idea libre, genera una ficha completa y coherente (PS, habilidad, ataques, debilidad, flavor) y la monta sobre una carta TCG real con cuatro acabados, tilt 3D y holo; exporta un PNG de 1575×2200 px sin marca de agua y funciona de extremo a extremo en modo demo sin claves.[19] Frente a los líderes, eso es más de lo que ofrece la mayoría: casi todos son *prompt → imagen de carta* sin ficha jugable[3][14] o *plantilla + foto* con la IA como extra.[1][8]

**Las cuatro brechas que más pesan.**

1. **Foto o referencia del usuario → carta.** Es el caso de uso de regalo que domina el mercado: PokeCardGenerator, Mew Design y MakeACard permiten subir una foto (mascota, persona, dibujo) o usar una referencia.[1][3][8] Kapwing, Mintdreamer e Image2 también la usan como entrada principal.[9][12][14] PokéForge no acepta ninguna imagen todavía.
2. **Edición y variaciones.** Mew Design ofrece edición por chat («cambia la habilidad, el nombre o el marco»), Idyllic un canvas donde «cada palabra es editable» y Kenerate corrección de texto sobre la imagen.[3][5][7] Nuestra carta es inmutable una vez forjada: no se puede corregir un ataque ni pedir otra ilustración conservando la ficha.
3. **Sets, packs y consistencia.** Idyllic genera 4–6 cartas de un mismo tema con marco y numeración compartidos; Cardmaker.org habla de mazos de hasta 60 cartas con estilo bloqueado y export ZIP; Kenerate mantiene un estilo con hasta 14 cartas de referencia.[5][7][11] Nosotros sólo hacemos cartas sueltas.
4. **Impresión física y gamificación.** PokeCardGenerator vende la carta impresa (€11,50–€38,00)[2] y Mintdreamer imprime en cartón real.[9] MakeACard aplica una tirada de rareza con probabilidades públicas (50/30/10/7/3)[8] y TCG Pocket ha convertido las misiones de colección y las cartas *immersive* en su gancho principal.[15] Nuestra rareza la elige el usuario y no hay progreso de colección.

**La fricción más cara hoy no es una función: es la demo.** El despliegue público sigue en modo demo sin clave de IA (`demoMode: true`, `persistenceDurable: false`),[18] así que una criatura nueva se ilustra con SVG procedural mientras la portada y «Explorar» muestran cuatro ilustraciones estáticas de calidad muy superior.[19] El primer clic de un visitante compara dos niveles de acabado distintos. Añadir una clave real es una acción de configuración de 5 minutos y el mayor retorno inmediato de esta auditoría (ver [`GUIA-DESPLIEGUE-VERCEL.md`](GUIA-DESPLIEGUE-VERCEL.md)).

**Quick wins ya implementados en esta pasada** (detalle y mediciones en la sección 5):

- Imagen Open Graph propia 1200×630 para la portada y **OG dinámico por carta** en `/api/creations/:id/og` para que cada enlace `/c/[id]` se comparta con una tarjeta compuesta (nombre, tipo, PS, habilidad, ataques y CTA).
- `robots.txt`, `sitemap.xml` y JSON-LD `WebApplication`; canonical, `applicationName` y Twitter Card completos.
- Variantes WebP 384/768 con `srcset`/`sizes` para las ilustraciones de ejemplo, `priority` en la carta protagonista y caché `immutable` para `/showcase/*`: las imágenes de la portada pasan de ~478 KB a ~54 KB en móvil (≈ −89 %).
- Accesibilidad: 0 violaciones de axe en portada y modal (se corrigieron 4 nodos de `label-content-name-mismatch`, `aria-prohibited-attr` en el modal, un `banner` duplicado y un landmark no único).
- Lighthouse móvil tras los cambios: **100 / 100 / 100 / 100** con el aviso de entrega de imágenes ya resuelto.

**Seguimiento — implementado el mismo 17 de diciembre de 2026 (commits posteriores a esta auditoría):**

- **P0 · Foto o referencia → criatura:** subida con reducción a 1024 px en el navegador, extracción de paleta y tipo sugerido, prompt con cláusula de referencia; Nano Banana recibe la foto como `inline_data`, FLUX.2/demo usan la paleta; la foto original no se persiste.
- **P1 · Editor de carta y variaciones:** `PATCH /api/creations/:id` con validación Zod y autorización por dueño o token de invitado (`x-edit-token`), editor modal completo, «Otra ilustración» y «Otra tirada» determinista.
- **P1 · Sets de 4 cartas con ZIP:** `POST /api/sets/generate` (4 tipos según el tema, estilo/acabado comunes, numeración `001–004`), página pública `/s/[id]`, ZIP con cartas 1260×1760, ilustraciones, `set.json` y `LEEME.txt`.
- **P1 · Paquete de impresión 300 DPI:** ZIP con PNG con sangrado 825×1125, recorte 750×1050, hoja A4 con marcas de corte (PDF), dorso a 300 DPI y guía; chunk `pHYs` a 300 DPI verificado con Pillow.
- **Calidad:** 12 archivos de test / **73 tests** unitarios en verde (zip, png-dpi, pdf, sets, imagen de referencia, edit token y proveedores con foto), `tsc` 0, ESLint 0 y build de producción con 19 rutas.
- **Segunda iteración (mismo 17 de diciembre de 2026):**
  - **i18n ES/EN:** cookie `pf_lang`, diccionario de ~420 claves, selector en cabecera, metadatos/OG/JSON-LD en ambos idiomas y `<html lang>` dinámico (páginas dinámicas `ƒ`).
  - **Sobre diario y misiones:** `GET/POST /api/pack` con odds públicas (55/25/15/5 verificadas por test sobre los 10 000 resultados), un sobre por día y actor (cuenta GitHub o cookie de invitado `pf_actor`), y `GET /api/missions` con 6 retos calculados en servidor; sección `#sobre` con probabilidades visibles, carta revelada y barras de progreso.
  - **Perfil público, remix y dorso:** `/u/[ownerId]` con estadísticas, OG y grid; `/remix/[id]` que precarga el estudio; `/dorso` con canvas del dorso oficial y descarga PNG 300 DPI (750×1050); el dorso impreso usa el idioma activo.
  - **Calidad:** 15 archivos / **86 tests** unitarios (pack, misiones, i18n, actor, almacén con `source`/`ownerName`), E2E real de las 3 funciones + cambio de idioma + regresión del flujo anterior, 23 rutas de build, `tsc` 0 y ESLint 0.
- **Tercera iteración (mismo 17 de diciembre de 2026):**
  - **Chrome de carta bilingüe y OG:** `lib/card-chrome.ts` centraliza `PS/HP`, `Habilidad/Ability`, `Debilidad/Weakness`, `Retirada/Retreat`; se aplica en `TcgCard`, `card-render` (export PNG, set ZIP y paquete de impresión), `CardModal`/metadatos y el OG dinámico (`?lang=en` o cookie `pf_lang`); OG estático inglés `/og-image-en.jpg` (1200×630) con las dos cartas renderizadas.
  - **Animación de apertura del sobre:** sobre sellado con animación `pf-pack-shake` (~1,4 s mínimos), revelación 3D `pf-pack-reveal`, destellos, insignia de rareza y respeto a `prefers-reduced-motion` (verificado con Playwright: animación `none` pero el sobre se abre).
  - **PWA instalable:** `app/manifest.ts` (`standalone`, iconos 192/512/maskable/apple 180 generados, 2 atajos), `public/sw.js` (precaché de estáticos, navegación network-first con caché y página offline bilingüe, APIs siempre a red, cabeceras `no-cache` + `Service-Worker-Allowed`), registro solo en producción; E2E con service worker activo, recarga y ruta sin caché con red desactivada.
  - **Activación y verificación:** `scripts/activate-vercel.mjs` (check de `.env.activation` con prueba real de PostgreSQL, push de variables por API de Vercel y redespliegue con espera), `scripts/verify-production.mjs` (readiness y durabilidad: 6 lecturas cruzadas, PATCH con/sin token, sobre releído 4 veces, misiones, OG ES/EN), `.env.activation.example` y `docs/ACTIVACION-VERCEL.md`. Smoke local: 21/21.
  - **Calidad:** 16 archivos / **89 tests** unitarios, 24 rutas de build, `tsc` 0 y ESLint 0.
- **Cuarta iteración (mismo 17 de diciembre de 2026) — IA real sin coste y activación completa:**
  - **Proveedor Cloudflare Workers AI** (`lib/server/image/cloudflare.ts`): FLUX.1 [schnell] por REST síncrono (`/accounts/{id}/ai/run/@cf/…`, base64), con `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`; cupo gratuito 10 000 neuronas/día (≈170 imágenes, sin tarjeta). Orden de proveedores: FLUX.2 → Nano Banana → Cloudflare → demo; `IMAGE_PROVIDER=cloudflare` lo fuerza. Solo acepta `prompt` y `steps` (sin `seed`); los 400 (filtro de contenido) se mapean a 422 `provider_rejected`.
  - **Activación real en Vercel**: proyecto `poke-api`; `DATABASE_URL` (Neon, rama `production` `br-shiny-river-bgr3mh1i`), `NEXTAUTH_SECRET`/`NEXTAUTH_URL`, `CLOUDFLARE_ACCOUNT_ID`/`CLOUDFLARE_API_TOKEN` e `IMAGE_PROVIDER=cloudflare` subidas con `scripts/activate-vercel.mjs --push` (redespliegue `dpl_F1iMyDmsDcTsTHL42BGehCqM6bEd` READY); `verify-production.mjs` → **21/21** (salud con `provider=cloudflare`, `persistence=postgres`, `demoMode=false`, lectura cruzada 6×, PATCH con/sin token, sobre diario 4× y misiones).
  - **Fallback por cuota**: si Cloudflare responde 429 (cupo diario agotado), `withQuotaFallback` (`lib/server/image/fallback.ts`) regenera la ilustración con el proveedor demo procedural y la creación se guarda con `provider: "demo"`; otros errores (400/422, red) y proveedores de pago no se tapan.
  - **Calidad:** 97 tests en 16 archivos, `tsc` 0, ESLint 0.
- **Pendiente para la próxima iteración:** analítica, moderación de galería, más misiones/logros y activar las claves reales + `DATABASE_URL` en Vercel (el utillaje está listo; solo faltan las cuentas/claves del usuario).

**Dónde invertir después.** Tres apuestas en este orden: **(1)** foto/referencia → criatura, **(2)** editor de carta + «otra ilustración»/variaciones, **(3)** sets de 4–6 cartas con paquete de impresión (300 DPI, sangrado, dorso). A continuación, i18n ES/EN y una capa de colección (sobre diario con probabilidades + misiones de progreso de los 18 tipos). El plan por sprints está en la sección 7.

---

## 2. Panorama competitivo (diciembre 2026)

### 2.1 Generadores de cartas Pokémon con IA

| Producto | Propuesta y flujo | Modelo / precio | Qué copiar | Qué evitar |
| --- | --- | --- | --- | --- |
| **PokeCardGenerator** | Plantillas de Primera Generación, TCG Pocket, Scarlet & Violet y Sun & Moon; editas nombre, PS, ataques y arte; subes foto o generas ilustración con IA; descarga PNG o **pide la carta impresa**. Sin cuenta se crea, previsualiza, descarga e imprime; la cuenta sirve para guardar, editar, publicar en galería y tener dashboard.[1][2] | Gratis crear/descargar; la IA usa créditos; impresión: carta €11,50 · holo €24,80 · XL €26 · XL holo €38, dorso personalizado +€0,99; descuentos por volumen.[2] | Plantillas por era, galería comunitaria con revisión, impresión física con precios claros y cuenta para colección privada/pública.[1][2] | Depende de plantillas con logos oficiales; la IA es un extra de créditos y su propio directorio la marca como no ideal para «resultados AI impecables o créditos/impresiones reembolsables».[20] |
| **Mew Design** | Agente de diseño: describes criatura + stats + estilo; genera la carta completa; **Chat Edit** para cambiar nombre, ataques, marco o rareza; acepta bocetos, fotos de mascotas o referencias de color; exporta PNG/JPG/PDF.[3] | Freemium por créditos: gratis 50 créditos (~5–7 diseños); Hobby $5,69/mes; Pro $19,99; Mega $35,99; Max $64,99; descarga alta resolución y PDF de impresión desde Hobby.[4] | Edición conversacional, referencias visuales, export PDF de impresión, variedad de estilos holo/rainbow/vintage.[3][4] | Precio mensual y créditos; no está enfocado a colección ni a una ficha de juego determinista. |
| **Kenerate AI** | Describe criatura, marco original, nombre, PS y dos movimientos; modelos GPT Image 2.5 Sunburst y Nano Banana 2.1; **consistencia de estilo con hasta 14 cartas de referencia**; tamaño 3:4 (825×1125 con sangrado), sin marca de agua.[5] | 25 créditos de inicio; sin suscripción obligatoria; uso fan personal, sin marcos oficiales.[5] | Guía de prompt para texto legible, referencias para un set, specs de impresión explicadas.[5] | Sin plantillas ni colección; todo el peso recae en el prompt del usuario. |
| **Neta Studio** | «Constructor de mundos»: describes criatura o nombras una existente; escribe nombre, tipo, PS, habilidad, ataque, número de set y rareza; pinta la criatura, la recorta con **alfa real** y la separa del fondo para que el foil siga el tilt; dorso diseñado; **publica una página, no exporta**.[6] | Por mundo/créditos (no público en la página); pocos minutos por carta.[6] | Profundidad visual del tilt por capas, dorso de carta, página compartible como producto.[6] | Sin export ni impresión; lento; stats son sabor, no reglas.[6] |
| **Idyllic** | Un brief de tema (3 campos) → **set de 4–6 cartas** con personajes originales, PS, línea de tipo, 2–3 habilidades y número de set; Seedream 5 pinta y el layout pone el texto real; canvas editable con 144 fuentes; export 750×1050 o 1500×2100.[7] | Preview gratis; 36 créditos por 4 cartas en plan Plus; sin franquicias existentes.[7] | Flujo «un tema → un set», estadísticas tipográficas reales, tabla de specs de impresión (sangrado 2,75×3,75 in, zona segura), export grande.[7] | Empieza por el set y no por la criatura individual; sin ficha jugable profunda (2–3 habilidades, sin ataques con coste). |
| **MakeACard** | **Sube una foto** → GPT-5.6 Luna escribe nombre, tipo, PS, ataques, habilidad y flavor; GPT Image 2 crea arte original; tirada de rareza con probabilidades públicas (Común 50 %, Poco común 30 %, Rara 10 %, Holo 7 %, Secreta 3 %); holo y borde animado sólo en pantalla; PNG 750×1050 sin sangrado ni DPI; una carta a la vez.[8] | 1 carta gratis al día por identidad; 10 créditos INR 149; galería, guardar y compartir; impresión bajo pedido.[8] | Transparencia de probabilidades, rareza sorpresa, página de FAQ con límites reales, flujo foto→carta en menos de un minuto.[8] | Efectos holo no salen en el PNG; sin edición ni sets; resolución justa para impresión.[8] |
| **Mintdreamer** | Foto de persona/mascota + nombre, PS y movimiento; tipo elemental (4); **4 variaciones por ejecución** con Nano Banana Pro, Nano Banana 2 o Flux Kontext Pro; impresión en cartón real.[9] | Requiere plan Pro; desde 14 créditos por output; descuentos por fallos no cobrados.[9] | Variaciones múltiples por tirada, fotos como entrada, impresión física.[9] | Enfoque regalo/estudio genérico; poca carta jugable. |
| **Solvantis Tools** | Herramienta gratuita sin registro: arte IA (FLUX.2 klein 4B en Cloudflare Workers AI) o foto propia, nombre, PS, tipo, ATK/DEF/SPD, texto y 6 colores de marco; preview con holo al inclinar; PNG 750×1050; sin marca de agua.[10] | Gratis con cupo diario compartido para IA; fotos sin límite.[10] | Cero fricción (sin login), transparencia de modelo y límites, 750×1050 a 300 dpi.[10] | Una sola carta, sin cuenta ni colección, sin ataques TCG reales. |
| **Cardmaker.org** | «Card Maker Studio»: una carta o **mazos de hasta 60 cartas** con estilo bloqueado, PNG 4K y **export ZIP**; también tarot, invitaciones, etc.; créditos gratis al registrarse.[11] | Créditos; derechos comerciales para contenido original.[11] | Consistencia de set, export por lotes y specs de 63×88 mm con zona segura.[11] | Demasiado genérico (muchos tipos de «card»), enfoque en volumen. |
| **Kapwing (Kai)** | Sube una foto y la IA devuelve una carta estilo Pokémon con título, tipo, PS y ataques contextuales; editable después en el editor de Kapwing; colecciones en carpetas; PNG alta calidad.[12] | Freemium dentro de un editor de vídeo/imagen; requiere cuenta.[12] | Entrada por foto, contexto automático de título/stats, carpetas y edición posterior.[12] | Genérico y pesado; sin ficha ni specs de impresión. |
| **Image2** | Generador texto→imagen con GPT Image 2: tipos estándar, PS, movimientos, flavor y **eras/rarezas** (Base Set vintage, Scarlet & Violet, holo clásico, reverse holo, full art, rainbow rare); edición iterativa.[14] | Generaciones gratis y luego suscripción; sin colección.[14] | Catálogo de eras/rarezas como presets de estilo y edición localizada.[14] | Todo es imagen plana (texto generado por el modelo, riesgo de erratas). |
| **Summon Hero** | Crea cartas Pokémon/MtG/RPG con IA, stats mágicos, chat con la carta, jugar con ella en juegos y hoja de impresión; galería comunitaria.[13] | Gratis con límites; API de modelos antiguos (GPT-3.5/DALL·E 2 según la página).[13] | Galería pública como escaparate y utilidad lúdica de la carta.[13] | Stack y estética desfasados; las respuestas son públicas por defecto.[13] |

### 2.2 Referente oficial: Pokémon TCG Pocket y el 30.º aniversario

Pokémon TCG Pocket cumple dos años con una actualización que mueve su modelo: los sobres pasan de ciclos de ~4 semanas a **~6 semanas** para que coleccionar no resulte abrumador; las **cartas immersive** dejan de depender sólo de la suerte y se desbloquean con misiones de colección; llegan los **Community Decks** (mazos populares/de amigos clonables con tus cartas), los alquileres pasan a ser ilimitados y se mejoran intercambio y lista de deseos.[15] La versión 1.8.0 añadió la expansión *Dual Fusion* con Pokémon de **doble tipo** (Mega Mewtwo X ex Psíquico/Lucha, Mega Greninja ex Agua/Siniestro), más colecciones temáticas y revisión de amigos/intercambios.[16]

En paralelo, la expansión oficial **30th Celebration** introduce las *Futuristic rare*, cartas Full Art con estética **opalescente** firmadas por YOSHIROTTEN.[17] Es una señal de estilo directamente accionable: nuestro siguiente acabado puede ser una variante «Futurista/Opal» que sintonice con la conversación del año.

Lo que conviene copiar del oficial no es una función concreta sino su economía emocional: **colección con propósito** (misiones, progreso), **ritmo pausado** (un sobre al día, no una avalancha) y **efecto sorpresa** (inmersivos, rarezas).[15][16]

### 2.3 Qué dicen las quejas del mercado

En directorios y reseñas de terceros aparecen tres fricciones recurrentes: marcas de agua o dudas sobre su eliminación en imágenes de algunos generadores, resultados de IA que «no dibujan bien» la criatura y créditos/impresiones que no se reembolsan cuando el resultado no convence.[20] Nuestra arquitectura ya evita por diseño las dos primeras (texto renderizado con HTML/Canvas, nunca por el modelo; export limpio sin marca y con la ilustración original descargable). La tercera se cubre siendo explícitos con el modo demo y no cobrando nada.

---

## 3. Tendencias del mercado en 2026

1. **De la carta aislada al set.** Idyllic (un tema → 4–6 cartas), Cardmaker.org (mazos de 60 con estilo bloqueado) y Kenerate (hasta 14 referencias) compiten por la *consistencia de colección*.[5][7][11] El usuario ya no quiere «una carta bonita», quiere «mi expansión».
2. **La foto es la puerta de entrada.** La promesa «convierte a tu perro / a ti mismo / a tu hijo en carta» es el gancho de PokeCardGenerator, Kapwing y MakeACard.[1][12][8] También tiran de esa entrada Mintdreamer, Image2 y Mew Design.[9][14][3] Es también el caso de uso con disposición a pagar (regalo, impresión).
3. **Edición sin fricción.** Chat Edit (Mew), canvas con tipografía real (Idyllic), edición de texto sobre imagen (Kenerate): la primera generación es un borrador, no el entregable.[3][5][7]
4. **Impresión como producto.** PokeCardGenerator vende cartas físicas con tarifa pública y descuentos[2] y Mintdreamer y MakeACard ofrecen pedidos impresos.[9][8] Kenerate e Idyllic publican explícitamente las medidas de 63×88 mm, 300 ppp y sangrado.[5][7]
5. **Gamificación transparente.** MakeACard publica probabilidades de rareza y tiene simulador de sobres; Summon Hero permite jugar con la carta; TCG Pocket premia completar colecciones.[8][13][15]
6. **Compartir como producto.** Neta publica la carta como página con dorso diseñado.[6] Las galerías comunitarias de PokeCardGenerator, MakeACard y Summon Hero hacen de escaparate.[1][8][13] Nuestro `/c/[id]` con OG dinámico (implementado hoy) entra en esta liga, pero aún sin dorso ni perfil público.
7. **Estética 2026: opalescencia y doble tipo.** El 30.º aniversario trae cartas futuristas opalescentes y TCG Pocket introduce cartas de doble tipo.[16][17]
8. **La honestidad vende.** Las páginas que mejor convierten (MakeACard, Kenerate, Idyllic) dedican FAQ y notas legales explícitas a límites, tamaño real, uso fan no comercial y qué NO hace la herramienta.[5][7][8] Nuestra transparencia (modo demo visible, prompt auditable, límites en el caso de estudio) es una ventaja si se mantiene al día.

---

## 4. Matriz de capacidades

Leyenda: ✅ completo · ◐ parcial o limitado · ❌ ausente · — no aplica. Basado en las páginas oficiales citadas en la sección 2 y en la auditoría técnica propia de la sección 5; no se probaron cuentas de pago.

| Capacidad | **PokéForge** | PokeCardGen | Mew Design | Kenerate | Idyllic | MakeACard | Neta | TCG Pocket |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Idea libre → criatura original | ✅ | ◐ | ✅ | ✅ | ✅ (set) | ◐ (foto) | ✅ | ❌ |
| IA generativa real activa en producción | ◐ (código listo; hoy demo)[18] | ✅ (créditos)[1] | ✅[3] | ✅[5] | ✅[7] | ✅[8] | ✅[6] | — |
| Texto de carta sin erratas (no lo dibuja el modelo) | ✅ determinista[19] | ✅ plantilla[1] | ◐ IA + edición[3] | ◐ sobre imagen[5] | ✅ texto real[7] | ◐ IA compone[8] | ✅ texto impreso[6] | ✅ |
| Ficha jugable completa (PS, habilidad, 2 ataques con coste, debilidad, retirada) | ✅[19] | ◐ según plantilla[1] | ◐[3] | ◐ | ◐ | ◐ | ◐ | ✅ |
| 4+ acabados con identidad propia | ✅[19] | ✅ plantillas/era[1] | ✅ estilos[3] | ◐ | ◐ | ◐ rareza[8] | ◐ | ✅ |
| Holo / tilt 3D interactivo en pantalla | ✅[19] | ◐ | ◐ | ◐ | ◐ | ◐ (2 niveles)[8] | ✅ por capas alfa[6] | ✅ immersive[15] |
| Foto o referencia del usuario | ❌ | ✅[1] | ✅[3] | ✅[5] | ◐[7] | ✅[8] | ✅[6] | ❌ |
| Editar la carta después de generarla | ❌ | ✅[2] | ✅ chat edit[3] | ◐ | ✅ canvas[7] | ❌ | ◐ | ❌ |
| Sets / packs con consistencia | ❌ | ❌ | ◐ batch (Pro)[4] | ✅ refs[5] | ✅ 4–6[7] | ❌ | ◐ mundos[6] | ✅ sobres[15] |
| Export PNG alta resolución | ✅ 1575×2200[19] | ✅ a elegir[2] | ✅ (Hobby+)[4] | ✅ 1K–4K[5] | ✅ 1500×2100[7] | ✅ 750×1050[8] | ❌ | ❌ |
| Specs de impresión (300 dpi, sangrado, zona segura) | ❌ | ✅ | ◐ PDF impresión[4] | ✅[5] | ✅[7] | ◐ (sin bleed/DPI)[8] | ❌ | — |
| Página compartible con OG propio | ✅ (OG dinámico nuevo)[19] | ◐ galería[1] | ◐ | ❌ | ❌ | ◐ enlace[8] | ✅ página[6] | ✅ compartir[15] |
| Cuenta, colección y galería | ✅[19] | ✅[2] | ✅ assets[4] | ◐ | ◐ proyectos[7] | ◐[8] | ◐[6] | ✅ |
| Rareza sorpresa / gamificación | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ odds públicas[8] | ❌ | ✅ misiones[15] |
| Impresión física | ❌ | ✅ €11,50–€38[2] | ◐ vía PDF | — | — | ◐ bajo pedido[8] | ❌ | — |
| Gratis sin pagar por generar | ✅ demo; IA real = clave del dueño | ◐ plantillas sí, IA créditos[1] | ◐ 50 créditos[4] | ◐ 25 créditos[5] | ◐ preview[7] | ◐ 1/día[8] | ◐ | ❌ (f2p) |
| Interfaz multiidioma | ❌ sólo ES | ✅ EN/DE/FR…[2] | ✅ EN[3] | ✅ EN[5] | ✅ EN[7] | ✅ EN[8] | ✅ EN[6] | ✅ |

**Lectura de la matriz.** PokéForge gana o empata en la mitad «profunda» del producto (ficha determinista, texto sin erratas, 4 acabados con holo real, export grande, OG por carta) y pierde en toda la mitad «social y de entrada» (foto, edición, sets, impresión, gamificación, idioma). Las brechas de la mitad derecha son las que explican por qué un competidor con peor producto puede tener más tráfico: su funnel empieza por «sube la foto de tu perro» y termina en una impresión física.

---

## 5. Auditoría técnica propia y optimizaciones aplicadas

### 5.1 Medición (Lighthouse 13.8.0 móvil, Edge headless; axe-core en portada y modal)

| Métrica | Antes (producción, 15:00 UTC) | Después (build local, 15:08 UTC) | Después (producción, 15:15 UTC) |
| --- | --- | --- | --- |
| Lighthouse Performance / Accesibilidad / Buenas prácticas / SEO | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | **100 / 100 / 100 / 100** |
| Peso total de la portada | 803 KiB | 365 KiB | **364 KiB** (−55 %) |
| Bytes de ilustraciones de la portada | ~478 KB (4 JPG 768×768) | ~54 KB móvil / ~63 KB escritorio | **~54 KB móvil** (4 WebP 384) / ~63 KB escritorio (1×768 + 3×384) |
| `image-delivery-insight` | 0,5 · «368 KiB de ahorro» | 1 · sin aviso | **1 · sin aviso** |
| `label-content-name-mismatch` | 0 · 4 nodos | 1 · 0 nodos | **1 · 0 nodos** |
| axe-core portada | — | 0 violaciones | **0 violaciones** |
| axe-core con modal abierto | 3 violaciones (aria-prohibited-attr ×2, banner duplicado, landmark no único) | 0 violaciones | — (no re-medido en vivo) |
| FCP / LCP / TBT / CLS (móvil) | 1,1 s / 1,1 s / 10 ms / 0 | 0,8 s / 0,8 s / 50 ms / 0 | **1,0 s / 1,0 s / 40 ms / 0** |
| `og:image` portada · JSON-LD · canonical | ausente · ausente · ausente | 1200×630 · WebApplication · presente | **presentes** (verificado en HTML público) |
| `og:image` en `/c/[id]` | ilustración suelta declarada 1024×1024 | 1200×630 compuesto con carta, nombre, tipo, PS, habilidad, ataques y CTA | ruta activa (200, `image/png`); la rama con datos reales se verificó en local con creación SVG y raster. En vivo devolvió el fallback porque la creación demo cayó en otra instancia sin base de datos |
| `robots.txt` / `sitemap.xml` | 404 / 404 | 200 / 200 | **200 / 200** |
| Caché de `/showcase/*` | `max-age=0, must-revalidate` | `max-age=31536000, immutable` | **`max-age=31536000, immutable`** |
| Tests / tipos / lint / build | 37 ✓ / 0 / 0 / OK | 37 ✓ / 0 / 0 / OK | — (el build desplegado es el verificado) |

> Nota de honestidad: la puntuación Lighthouse ya era 100 antes de los cambios; las mejoras se ven en los detalles ponderados (peso, entrega de imágenes, accesibilidad fina) y en metadatos que Lighthouse no penaliza (OG, JSON-LD, sitemap). La última columna se midió contra la URL pública tras el despliegue `6b25a43` (deployment de producción `8636280759`), con el mismo Lighthouse 13.8.0 móvil; la fila del OG dinámico refleja lo observado en vivo: sin `DATABASE_URL`, una creación guardada en `/tmp` puede no existir en la instancia que sirve el enlace y la ruta responde con la imagen de marca de fallback.

### 5.2 Qué se cambió (archivos y por qué)

- **`app/layout.tsx`** — `og:image`/Twitter 1200×630 con `/og-image.jpg` (nuevo, 116 KB, generado con la carta real), `canonical`, `applicationName`, `creator`, `category`, `url` y JSON-LD `WebApplication` con autor, oferta gratuita y `featureList`. *Motivo:* la portada se compartía sin imagen; no había datos estructurados que ayudaran a buscadores y asistentes.
- **`app/robots.ts` y `app/sitemap.ts`** — permiten todo excepto `/api/`, declaran host y sitemap. *Motivo:* ambos devolvían 404.
- **`app/api/creations/[id]/og/route.tsx`** — `ImageResponse` (Satori) de 1200×630 por carta, con datos reales de la ficha, arte raster embebido como data URI (si existe) o panel degradado con la inicial para creaciones SVG de demo; respuesta `immutable`; fallback de marca para IDs inválidos/inexistentes. *Motivo:* un enlace `/c/[id]` compartido en redes mostraba sólo la ilustración cruda (y declaraba 1024×1024). Probado con creación demo (SVG) y con creación raster (JPG), y con IDs inválidos.
- **`components/pokeforge/TcgCard.tsx`** — props `priority` (eager + `fetchPriority=high`) y `imageSizes`; `srcSet` WebP 384/768 para `/showcase/*.jpg` con `loading="lazy"` por defecto; `<header class="tcg-header">` pasa a `<div>` (elimina un landmark `banner` espurio por carta, visible para axe al abrir el modal). *Motivo:* entrega de imágenes sobredimensionadas y landmark duplicado.
- **`components/pokeforge/CreationGrid.tsx`** — se elimina el `aria-label` que no incluía el texto visible de la tarjeta y se deja que el nombre accesible salga del contenido real; tamaños responsivos para miniaturas. *Motivo:* `label-content-name-mismatch` en los 4 botones de «Explorar».
- **`components/pokeforge/CardModal.tsx`** — `role="img"` en los grupos de orbes de coste con `aria-label`. *Motivo:* `aria-prohibited-attr` (span genérico con etiqueta).
- **`components/pokeforge/HomeClient.tsx`** — la carta protagonista recibe `priority` y `sizes` (LCP). 
- **`next.config.js`** — cabecera `Cache-Control: public, max-age=31536000, immutable` para `/showcase/:path*`.
- **`public/showcase/*-384.webp` y `*-768.webp`** — 8 variantes WebP (7,8–48,9 KB) generadas desde los JPG originales; **`public/og-image.jpg`** 1200×630.
- **`app/c/[id]/page.tsx`** — metadatos OG/Twitter apuntando al nuevo OG dinámico (1200×630).

### 5.3 Deuda técnica y riesgos que siguen abiertos

| Hallazgo | Impacto | Recomendación |
| --- | --- | --- |
| Producción sin clave de IA ni base de datos (`demoMode: true`, `persistenceDurable: false`)[18] | Credibilidad y retención: la demo vectorial no está a la altura de las muestras estáticas[19]; likes/enlaces pueden perderse entre instancias | Configurar `BFL_API_KEY` o `GEMINI_API_KEY` y `DATABASE_URL` (guía incluida); poner alerta de gasto |
| Sin suite E2E/CI versionada en el repo de la app | Regresiones de flujo (generar, like, modal, descargas) no se detectan automáticamente | Mover el script Playwright de verificación a `e2e/` y añadir GitHub Actions (`tsc`, `lint`, `test`, `build`, e2e con `demo`) |
| Rate limit en memoria por instancia | No frena abuso distribuido en serverless | Upstash Redis / Vercel KV con ventana deslizante; captcha opcional en producción abierta |
| Ilustraciones en base64 dentro de PostgreSQL (`image_data`) | Filas de 1–3 MB; listados y backups más lentos y caros | Mover binarios a Vercel Blob / S3 / R2 y guardar URL + hash; mantener ruta `/api/creations/:id/image` como proxy |
| Sin analítica de producto ni de coste | No se puede medir conversión ni coste por carta | Eventos mínimos (generate, time-to-card, like, download, share) + contador de latencia y coste por proveedor (`latencyMs` ya existe) |
| `unused-javascript` (21–55 KiB según corrida) y `legacy-javascript` (~14 KiB) | Menor; afecta a móviles lentos | Revisar si `ToastProvider`/iconos lucide completos entran en el chunk inicial; considerar `optimizePackageImports` |
| OG dinámico sin invalidación si se borra una carta | Enlaces antiguos seguirían mostrando la imagen cacheada | Aceptable (inmutable); si se añade borrado, usar `max-age` corto o purga |
| UI sólo en español | Pierde el tráfico EN mayoritario del nicho | i18n ES/EN con detección y `hreflang` (ver backlog) |
| Sin PWA/instalación ni compartir nativo | Menor fricción perdida en móvil | `manifest` + `share_target`/Web Share API |
| Proyecto de fans sin acuerdo con TPC | Riesgo legal si se monetiza o se usan marcas | Mantener política actual (criaturas originales, sin logos, aviso legal) y no vender cartas con marcas |

---

## 6. Backlog priorizado (impacto × esfuerzo)

| Prio | Iniciativa | Evidencia / por qué | Esfuerzo | KPI de éxito |
| --- | --- | --- | --- | --- |
| **P0** | Activar IA real y Postgres en Vercel | El mayor salto percibido con coste casi nulo; hoy `demoMode: true`[18] | S (config) | 100 % de generaciones con proveedor real; p50 < 15 s; 0 errores 5xx |
| **P0** | **Foto o referencia → criatura** | Entrada principal de 7 competidores[1][3][8][9][12][14]; caso de uso regalo | L | % de sesiones que suben foto; conversión a «Me gusta»/descarga; tiempo hasta carta |
| **P1** | **Editor de carta** (nombre, PS, habilidad, ataques, flavor) con validación Zod y `PATCH /api/creations/:id`; botón «restaurar valores deterministas» | Mew, Idylllic y PokeCardGenerator permiten editar[2][3][7]; hoy una carta es inmutable | M | % cartas editadas; descargas por carta; reducción de regeneraciones completas |
| **P1** | **Variaciones**: «Otra ilustración» (misma ficha, nuevo seed de imagen) y «Otra tirada» (nueva ficha, mismo prompt) | Kenerate desaconseja regenerar todo; Mew/Idyllic iteran sin perder la carta[3][7] | M | Regeneraciones por carta; % de sesiones que se quedan con la variante 1 frente a ≥2 |
| **P1** | **Sets de 4–6 cartas** con tema, estilo bloqueado, numeración `001/004` y export ZIP (PNG + sprite de hoja) | Idyllic, Cardmaker y Kenerate compiten aquí[5][7][11] | L | Sets creados por semana; descargas ZIP; cartas por usuario |
| **P1** | **Paquete de impresión**: PNG 825×1125 (sangrado 1/8 in), metadatos 300 DPI, dorso descargable y PDF A4 con guías de corte | Specs que publican los líderes[5][7]; PokeCardGenerator cobra por la carta física[2] | M | Descargas del paquete; clics en «pedir impresa» |
| **P1** | **i18n ES/EN** (UI, metadatos, prompts de ejemplo, hreflang) | Portfolio ya bilingüe; competidores EN-first[2][3][5][7][8] | M | % sesiones EN; posición en búsquedas EN |
| **P2** | **Sobre diario** con rareza aleatoria y probabilidades publicadas + **misiones de colección** (18 tipos, 4 acabados) con barra de progreso | MakeACard publica odds[8]; TCG Pocket premia completar colecciones[15] | M–L | Retención D1/D7; cartas por sesión; % de usuarios con ≥3 tipos |
| **P2** | **5.º acabado «Futurista Opal»** + criaturas de **doble tipo** | Tendencia oficial 30.º aniversario (opalescente)[17] y Dual Fusion[16] | M | Uso del acabado; compartidos de cartas opalescentes |
| **P2** | **Perfil público (`/@usuario`)**, tendencias, «remezclar» carta ajena y dorso de carta | Galerías comunitarias y páginas compartibles de Neta/PokeCardGenerator[1][2][6] | M–L | Enlaces compartidos/usuarios; nuevos usuarios por perfil |
| **P2** | **PWA instalable** + Web Share API + modo offline con ejemplos | Uso móvil intensivo del nicho | S–M | Instalaciones; compartidos nativos |
| **P2** | **Analítica + presupuesto** (eventos, coste por proveedor, alertas) | Sin datos hoy; riesgo de sorpresa en factura[4][8] | S | Panel semanal; coste medio por carta |
| **P3** | **Impresión física** con proveedor (Prodigi/Printful) o lista de espera | PokeCardGenerator y Mintdreamer ya venden[2][9] | L | Solicitudes de impresión; margen |
| **P3** | **Modo juego/batalla** con la ficha determinista y **API pública / BYOK** | Summon Hero juega con la carta[13]; atrae a creadores | XL | Partidas/semana; claves propias activas |

---

## 7. Plan de tres sprints (una semana cada uno)

### Sprint A — «Credibilidad y activación» (P0)
1. Configurar en Vercel `BFL_API_KEY` o `GEMINI_API_KEY` y `DATABASE_URL`; redeploy; verificar `/api/health` (`providerConfigured: true`, `persistenceDurable: true`, `demoMode: false`).[18]
2. Mover la verificación Playwright a `e2e/` + GitHub Actions; añadir test de `/api/creations/:id/og` y de cabeceras.
3. Analítica mínima (generate, first-card-time, like, download, share) y alerta de gasto del proveedor.
4. **MVP foto→criatura**: subida de 1 imagen (JPG/PNG/WebP ≤ 5 MB), análisis descriptivo → borrador de prompt editable con consentimiento explícito de uso; generación con el proveedor de imagen que acepte imagen de referencia (o paso visión→texto en su defecto). *Aceptación:* una foto de mascota produce una criatura original sin texto ni logos, con confirmación previa del prompt.

### Sprint B — «Edición, variaciones e impresión» (P1)
1. Editor inline con validación compartida (Zod) y persistencia por `PATCH`; control de autoría (dueño o invitado con token de creación) y auditoría de cambios.
2. «Otra ilustración» y «Otra tirada» sin salir del estudio; conservar historial de variantes.
3. Paquete de impresión (825×1125 con sangrado, 300 DPI, dorso, PDF A4 con guías) y página `/c/[id]/imprimir`.
4. i18n ES/EN de la UI y metadatos. *Aceptación:* editar una carta existente y descargar el paquete de impresión en Safari/Chrome/Edge; axe 0; Lighthouse ≥ 95.

### Sprint C — «Colección y viralidad» (P1–P2)
1. **Sets de 4** (tema + estilo compartido) con numeración, hoja de colección y ZIP; reutilizar el mismo motor determinista con semilla de set.
2. **Sobre diario** (1 tirada gratis al día, probabilidades públicas, animación de revelado) + misiones de progreso de tipos/acabados.
3. Perfil público `/@usuario`, «remezclar», dorso de carta y acabado Futurista Opal.
4. PWA instalable y Web Share API. *Aceptación:* crear un set de 4, compartir el perfil y completar una misión de 3 tipos; retención D1 medible.

---

## Sources

[1] https://www.pokecardgenerator.com — Poke Card Generator — home
[2] https://www.pokecardgenerator.com/faq — Poke Card Generator — FAQ
[3] https://mew.design/create/ai-pokemon-card-generator — Mew Design — AI Pokémon Card Generator
[4] https://mew.design/pricing — Mew Design — Pricing
[5] https://kenerateai.com/pokemon-card-maker — Kenerate AI — Pokémon Card Maker
[6] https://neta.art/use-cases/en/pokemon-card-generator — Neta Studio — Pokémon Card Generator
[7] https://idyllic.app/trading-cards — Idyllic — AI Trading Card Generator
[8] https://make-a-card.harikp.com — MakeACard — AI Pokémon-Style Trading Card Generator
[9] https://mintdreamer.com/apps/trading-card-maker — Mintdreamer — AI Trading Card Maker
[10] https://www.solvantisinc.com/tools/trading-card-maker — Solvantis — Custom Trading Card Maker
[11] https://cardmaker.org — Card Maker AI — Trading Card & TCG Generator
[12] https://www.kapwing.com/kai/create/pokemon-trading-card-generator — Kapwing — Pokemon Card Generator
[13] https://summonhero.com/create/pokemon-card — Summon Hero — Create a Pokemon Card with AI
[14] https://image2.app/ai-pokemon-card-maker — Image2 — AI Pokemon Card Maker
[15] https://pokemon.com/us/news/read-the-pokemon-tcg-pocket-october-2026-producer-letter — Pokémon — TCG Pocket October 2026 Producer Letter
[16] https://pokemonblog.com/2026/10/27/pokemon-tcg-pocket-update-1-8-0-adds-dual-fusion-packs-and-new-features — Pokémon TCG Pocket update 1.8.0 — Dual Fusion packs and new features
[17] https://tcg.pokemon.com/en-us/expansions/30th-celebration — Pokémon TCG: 30th Celebration
[18] https://poke-api-9egb.vercel.app/api/health — PokéForge AI — /api/health
[19] https://nol3.vercel.app/pokeforge/caso-estudio — PokéForge AI — caso de estudio
[20] https://i10x.ai/tools/poke-card-generator — i10X — Poke Card Generator (review)
