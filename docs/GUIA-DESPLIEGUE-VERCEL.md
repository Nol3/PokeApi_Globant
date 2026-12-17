# Guía paso a paso: Neon + API keys en Vercel

> **Atajo automatizado:** rellena `.env.activation` y ejecuta `node scripts/activate-vercel.mjs --check` y `--push`; después `node scripts/verify-production.mjs`. Pasos detallados en [ACTIVACION-VERCEL.md](./ACTIVACION-VERCEL.md).

Esta guía deja la app de PokéForge en producción con **ilustraciones de IA reales** y **colección persistente**. Son unos 10 minutos en total y no hace falta tocar código.

> **Antes de empezar:** la app ya funciona en modo demo (sin claves). El despliegue actual expone su estado en `https://poke-api-9egb.vercel.app/api/health`. Al terminar esta guía debe devolver `"demoMode": false` y `"persistenceDurable": true`.

| | Antes (modo demo) | Después |
| --- | --- | --- |
| Ilustración | SVG procedural en servidor | FLUX.2, Nano Banana o Cloudflare Workers AI (IA generativa) |
| Persistencia | Ficheros en `/tmp` (efímera en Vercel) | PostgreSQL (Neon), durable y multi-instancia |
| `provider` en `/api/health` | `demo` | `flux2` o `nano-banana` |
| `persistence` en `/api/health` | `file` | `postgres` |

---

## 1. Crear PostgreSQL con Neon y conectarlo a Vercel

Neon tiene plan gratuito y se conecta al proyecto de Vercel en un par de clics.

1. Entra en [vercel.com/dashboard](https://vercel.com/dashboard) y abre el proyecto de PokéForge (el que sirve `poke-api-9egb.vercel.app`).
2. Ve a **Storage** → **Create Database** → elige **Neon** (Serverless Postgres).
3. Acepta el plan **Free**, elige la región más cercana a tu audiencia (por ejemplo, `eu-central-1` / Fráncfort) y pulsa **Continue**.
4. Cuando pregunte **Connect to Project**, selecciona el proyecto de PokéForge y marca los entornos **Production**, **Preview** y **Development**. Pulsa **Connect**.
5. Neon crea la base de datos, inyecta las variables de entorno en Vercel y te redirige a su panel. La integración suele crear `DATABASE_URL` (conexión *pooled*), además de `DATABASE_URL_UNPOOLED`, `PGHOST`, `PGUSER`, `PGPASSWORD`, etc.

### Si no aparece `DATABASE_URL`

La app lee exactamente la variable **`DATABASE_URL`**. Si tu integración ha creado otro nombre (por ejemplo `POSTGRES_URL`), no hay problema:

1. Abre la base de datos en [console.neon.tech](https://console.neon.tech) → tu proyecto → **Connect** (o **Connection Details**).
2. Elige **Connection string** → marca **Pooled connection** → copia la cadena completa (`postgresql://usuario:clave@ep-...pooler.../neondb?sslmode=require`).
3. En Vercel → **Settings** → **Environment Variables** → añade `DATABASE_URL` con ese valor para **Production** (y Preview si quieres) → **Save**.

### ¿Hay que migrar el esquema?

No. En el primer uso, `PostgresCreationStore` ejecuta un `CREATE TABLE IF NOT EXISTS` idempotente que crea:

- `pf_creations` — creaciones (metadatos, ficha `creature` en JSONB e ilustración en base64).
- `pf_likes` — «Me gusta» por `(user_id, creation_id)` con clave compuesta y borrado en cascada.
- Sus índices (`created_at`, `owner_id`, `user_id`).

La conexión usa SSL automáticamente cuando el host no es local, así que basta con incluir `?sslmode=require` en la cadena (Neon ya lo añade).

> Neon suspende el cómputo cuando está inactivo y lo reanuda en la primera consulta (unas décimas de segundo). Para una app de portfolio es irrelevante y evita consumo.

---

## 2. Añadir una clave de IA (elige una)

El selector del servidor (`lib/server/image/select.ts`) prioriza: **FLUX.2** si existe `BFL_API_KEY` → **Nano Banana** si existe `GEMINI_API_KEY` o `GOOGLE_API_KEY` → **Cloudflare Workers AI** si existen `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_API_TOKEN` → **demo** si no hay ninguna. Si quieres forzar un proveedor concreto, define además `IMAGE_PROVIDER` (`flux2`, `nano-banana`, `cloudflare` o `demo`).

### Opción A — FLUX.2 (Black Forest Labs)

1. Crea una cuenta en [dashboard.bfl.ai](https://dashboard.bfl.ai) y asegúrate de tener saldo/credits positivo (la API rechaza peticiones sin crédito).
2. En el panel, entra en **API Keys** → **Create Key** → copia la clave (solo se muestra una vez).
3. En Vercel → **Settings** → **Environment Variables**, añade para **Production**:

   | Variable | Valor | Notas |
   | --- | --- | --- |
   | `BFL_API_KEY` | `bfl_...` | Obligatoria para FLUX.2 |
   | `BFL_MODEL` | `flux-2-pro` | Opcional. Alternativas: `flux-2-pro-preview`, `flux-2-max`, `flux-2-flex`, `flux-2-klein-9b` |

4. El adaptador llama a `POST https://api.bfl.ai/v1/{modelo}`, hace polling en la `polling_url` que devuelve BFL y **descarga la imagen** (las URLs firmadas de entrega caducan en 10 minutos; la app la guarda y la sirve desde su propio almacén).

### Opción C — Cloudflare Workers AI (gratis, sin tarjeta)

Cupo gratuito de **10 000 neuronas al día** en el plan Workers Free (≈170 imágenes diarias de `@cf/black-forest-labs/flux-1-schnell`; se reinicia a las 00:00 UTC). No acepta foto de referencia como imagen de entrada: se usa su paleta y tipo, igual que con FLUX.2.

1. Crea una cuenta gratuita en [dash.cloudflare.com](https://dash.cloudflare.com) (solo correo; no pide tarjeta para Workers Free).
2. Entra en **Workers AI → Use REST API → Create a Workers AI API Token**; revisa los permisos (*Workers AI - Read* y *Workers AI - Edit*) y pulsa **Create API Token**. Copia el token.
3. Copia el **Account ID** que aparece en la misma página.
4. Añade en Vercel (o en `.env.activation` y usa `scripts/activate-vercel.mjs --push`):

   | Variable | Valor | Notas |
   | --- | --- | --- |
   | `CLOUDFLARE_ACCOUNT_ID` | cadena de 32 hex | Cuenta de Cloudflare |
   | `CLOUDFLARE_API_TOKEN` | token | Permisos Workers AI Read + Edit |
   | `CLOUDFLARE_MODEL` | `@cf/black-forest-labs/flux-1-schnell` | Opcional |
   | `CLOUDFLARE_STEPS` | `4` | Opcional (1–8) |
   | `IMAGE_PROVIDER` | `cloudflare` | Recomendado para que no lo pise otra clave |

5. Si se agota el cupo diario, Cloudflare devuelve 429 y la app **cae automáticamente al proveedor demo** (SVG procedural) para esa generación, sin romper el flujo; el cupo se reinicia a las 00:00 UTC. El fallback solo aplica a Cloudflare (los proveedores de pago propagan sus errores).

### Opción B — Nano Banana (Google Gemini)

1. Entra en [aistudio.google.com/apikey](https://aistudio.google.com/apikey) con tu cuenta de Google y pulsa **Create API key**. Copia la clave.
   - La generación de imágenes de Gemini requiere un proyecto con facturación activa (plan de pago por uso); sin él, las peticiones devuelven error de cuota/plan.
2. En Vercel → **Settings** → **Environment Variables**, añade para **Production**:

   | Variable | Valor | Notas |
   | --- | --- | --- |
   | `GEMINI_API_KEY` | `AIza...` | También se acepta `GOOGLE_API_KEY` |
   | `NANO_BANANA_MODEL` | `gemini-3-pro-image` | Opcional. Nano Banana Pro es el valor por defecto; alternativas: `gemini-3.1-flash-image` (Nano Banana 2), `gemini-nano-banana-2.1`, `gemini-nano-banana-3` |
   | `NANO_BANANA_SIZE` | `1K` | Opcional: `1K`, `2K` o `4K` |

3. El adaptador llama a `POST https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent` con `responseModalities: ["IMAGE"]` y elige la proporción soportada más cercana (`3:2` para marcos clásicos, `3:4` para arte a sangre).

### Qué proveedor elegir

| Criterio | FLUX.2 [pro] | Nano Banana Pro | Cloudflare Workers AI |
| --- | --- | --- | --- |
| Coste | Pago por imagen | Pago por imagen (nivel gratuito: cuota 0) | **Gratis: 10 000 neuronas/día** (≈170 imágenes) |
| Foto de referencia como entrada | No (paleta) | Sí | No (paleta) |
| Prioridad en la app | Primera si hay `BFL_API_KEY` | Primera si solo hay `GEMINI_API_KEY` (y no BFL) | Tras FLUX.2 y Nano Banana; `IMAGE_PROVIDER=cloudflare` la fuerza |
| Tipo de API | Asíncrona con polling | Síncrona (`generateContent`) | Síncrona (`/ai/run/...`, base64) |
| Ajuste de formato | `width`/`height` exactos (1152×768 o 832×1152) | `aspectRatio` discreto (`3:2` / `3:4`) | Cuadrado 1024×1024 (se recorta al marco) |
| Cuándo usarlo | Quieres control fino de encuadre y ya tienes cuenta BFL | Ya tienes cuenta de Google AI Studio con facturación | **Quieres IA real sin pagar** |

Puedes tener varias credenciales: gana FLUX.2 por prioridad y, si hay foto de referencia con clave de Gemini, Nano Banana. Para cambiar sin borrar claves, define `IMAGE_PROVIDER=cloudflare`, `IMAGE_PROVIDER=nano-banana` o `IMAGE_PROVIDER=flux2`.

---

## 3. Aplicar las variables (¡importante: redeploy!)

Las variables de entorno de Vercel **no afectan a despliegues ya construidos**. Después de guardar los cambios:

- **Desde el dashboard:** **Deployments** → en el último despliegue de Production pulsa **⋯** → **Redeploy** → confirma.
- **Desde la CLI** (alternativa):

  ```bash
  npm i -g vercel
  vercel login
  vercel link                      # enlaza la carpeta con el proyecto
  vercel env add BFL_API_KEY production   # pega el valor cuando lo pida
  vercel --prod                    # nuevo despliegue con las variables nuevas
  ```

- **O simplemente** haz un push a `main`: el siguiente despliegue ya leerá las variables guardadas.

### Variables que NO debes tocar

La autenticación con GitHub ya funcionaba antes de esta transformación. Mantén intactas:

| Variable | Para qué sirve |
| --- | --- |
| `GITHUB_ID` / `GITHUB_SECRET` | OAuth App de GitHub. Callback registrado: `https://poke-api-9egb.vercel.app/api/auth/callback/github` |
| `NEXTAUTH_SECRET` | Firma de la sesión JWT |
| `NEXTAUTH_URL` | Debe ser `https://poke-api-9egb.vercel.app` (sin barra final) |

Si rotas `NEXTAUTH_SECRET`, las sesiones abiertas se invalidan y los usuarios tendrán que volver a entrar (no se pierde nada más).

### Opcionales útiles

| Variable | Defecto | Uso |
| --- | --- | --- |
| `IMAGE_PROVIDER` | automático | Fuerza `flux2`, `nano-banana`, `cloudflare` o `demo` |
| `RATE_LIMIT_GENERATE` | `8` | Creaciones por IP cada 10 minutos |
| `RATE_LIMIT_VARIATION` | `12` | Variaciones por IP cada 10 minutos |
| `RATE_LIMIT_SETS` | `2` | Sets completos por IP cada 10 minutos |
| `RATE_LIMIT_PACK` | `20` | Sobres diarios por IP cada 10 minutos |
| `BFL_API_BASE` / `GEMINI_API_BASE` | endpoints oficiales | Útil para proxies o pruebas |

---

## 4. Verificar que todo ha quedado activo

1. **Salud del servicio** (sin caché):

   ```bash
   curl -s "https://poke-api-9egb.vercel.app/api/health?t=$(date +%s)"
   ```

   Con FLUX.2 configurado y Neon conectado debe responder algo como:

   ```json
   {
     "ok": true,
     "provider": "flux2",
     "model": "flux-2-pro",
     "providerConfigured": true,
     "persistence": "postgres",
     "persistenceDurable": true,
     "demoMode": false
   }
   ```

   Con Nano Banana, `provider` será `"nano-banana"` y `model` el valor de `NANO_BANANA_MODEL`.

2. **Generar una criatura en la app:** abre `https://poke-api-9egb.vercel.app/`, completa el formulario y pulsa **Forjar criatura**. La vista previa debe tardar unos segundos y, debajo de la carta, ya **no** debe aparecer el aviso ámbar de «Modo demo activo»; en su lugar verás `FLUX.2 · flux-2-pro · X.X s` (o `Nano Banana · …`).

3. **Comprobar la colección:** inicia sesión con GitHub, pulsa **Me gusta** y abre la carta desde otro navegador o dispositivo con `/c/<id>`. Si `persistence` es `postgres`, la carta y el like siguen ahí.

4. **Revisar los logs si algo falla:** Vercel → proyecto → **Logs** → función `/api/generate`. Los errores del proveedor se registran ahí y el cliente recibe un mensaje sin secretos.

5. **Opcional — comprobar la base de datos** desde Neon → **SQL Editor**:

   ```sql
   SELECT count(*) AS creaciones FROM pf_creations;
   SELECT count(*) AS likes FROM pf_likes;
   ```

---

## 5. Solución de problemas

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `/api/health` sigue con `"demoMode": true` | No has hecho redeploy tras guardar las variables, o la clave está solo en Preview | Redeploy de Production; revisa que la variable esté marcada para **Production** |
| `"providerConfigured": false` con `provider: "flux2"` | `IMAGE_PROVIDER=flux2` forzado sin `BFL_API_KEY`, o clave vacía/con espacios | Añade `BFL_API_KEY` o quita `IMAGE_PROVIDER` |
| `429` inmediato al generar | Límite propio (8/10 min/IP) o cuota/saldo del proveedor | Espera lo que indique `Retry-After`; revisa créditos en BFL o cuota/facturación en Google |
| `503 provider_not_configured` | `IMAGE_PROVIDER` fuerza un proveedor sin clave | Configura la clave correspondiente o cambia `IMAGE_PROVIDER` |
| `502` / `504` al generar | Proveedor caído, modelo inexistente o timeout (60 s) | Comprueba el nombre en `BFL_MODEL` / `NANO_BANANA_MODEL` y los logs; reintenta |
| `persistence` sigue en `"file"` | Falta `DATABASE_URL` en Production (o la integración creó `POSTGRES_URL` con otro nombre) | Añade `DATABASE_URL` con la cadena *pooled* de Neon y redeploy |
| Los likes o `/c/<id>` fallan a veces sin base de datos | En Vercel el almacén de ficheros vive en `/tmp` de cada instancia | Configura `DATABASE_URL` (sección 1) |
| Error de SSL al conectar a Neon | Cadena de conexión sin `sslmode=require` o host incorrecto | Copia la cadena *pooled* completa desde Neon |
| «Entrar con GitHub» falla | `NEXTAUTH_URL` distinto del dominio o callback mal registrado | `NEXTAUTH_URL=https://poke-api-9egb.vercel.app` y callback `https://poke-api-9egb.vercel.app/api/auth/callback/github` |
| `/api/generate` devuelve `422 provider_rejected` | Moderación de contenido del proveedor | Reformula la descripción; el prompt pide criaturas familiares y originales |

---

## 6. Costes y buenas prácticas

- **Las API keys son tuyas y viven solo en el servidor** (módulos `server-only`). Nunca las pongas en variables `NEXT_PUBLIC_*` ni en el repo.
- **El modo `demo` es gratis** y útil para desarrollo y para que la app siga respondiendo si un proveedor falla o se agota el saldo.
- **Pon un límite de gasto/alerta** en BFL y en Google Cloud/AI Studio. La app ya limita a 8 generaciones por IP cada 10 minutos (`RATE_LIMIT_GENERATE`), pero ese contador es por instancia en serverless: no es una barrera antiabuso global.
- **Rota claves** si sospechas que se han expuesto y haz redeploy.
- **Neon Free** es suficiente para un portfolio; si la colección crece, las ilustraciones en base64 (~1-3 MB por creación) son lo primero que conviene mover a un almacén de objetos (Vercel Blob, S3/R2).

---

## Checklist final

- [ ] Proyecto de Neon creado y conectado (o `DATABASE_URL` añadida a mano).
- [ ] Proveedor de IA añadido para Production: `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` (gratis) **o** `BFL_API_KEY` **o** `GEMINI_API_KEY`.
- [ ] Redeploy de Production ejecutado después de guardar las variables.
- [ ] `GET /api/health` devuelve `providerConfigured: true`, `persistenceDurable: true` y `demoMode: false`.
- [ ] Una criatura generada en la app muestra el proveedor real (sin aviso de modo demo).
- [ ] Un «Me gusta» con sesión aparece en la colección desde otro dispositivo.
- [ ] El enlace `/c/<id>` de una creación se abre correctamente.
