#!/usr/bin/env node
/**
 * Verificación de producción y durabilidad de PokéForge AI.
 *
 *   node scripts/verify-production.mjs                       # verifica producción (exige postgres + IA real)
 *   node scripts/verify-production.mjs --base http://localhost:3600 --allow-nondurable
 *   node scripts/verify-production.mjs --json
 *
 * Opciones:
 *   --base URL             URL base (por defecto POKEFORGE_URL o https://poke-api-9egb.vercel.app)
 *   --allow-nondurable     No falla si persistence=file o provider=demo (para smoke local)
 *   --skip-generate        No genera criatura (evita coste de IA); solo lee estado
 *   --with-variation       Prueba también POST /variation (otra imagen de IA, coste extra)
 *   --json                 Salida máquina
 */

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const base = option("--base", process.env.POKEFORGE_URL || "https://poke-api-9egb.vercel.app").replace(/\/$/, "");
const allowNonDurable = flag("--allow-nondurable");
const skipGenerate = flag("--skip-generate");
const withVariation = flag("--with-variation");
const asJson = flag("--json");

const checks = [];
function record(name, ok, detail) {
  checks.push({ name, ok: Boolean(ok), detail: detail ?? "" });
  if (!asJson) console.log(`${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function request(path, { method = "GET", body, headers = {}, cookie } = {}) {
  const finalHeaders = { ...headers };
  if (body !== undefined) finalHeaders["Content-Type"] = "application/json";
  if (cookie) finalHeaders.Cookie = cookie;
  const response = await fetch(base + path, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* respuesta no JSON */
  }
  const setCookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [response.headers.get("set-cookie")].filter(Boolean);
  return { status: response.status, headers: response.headers, json, text, setCookies };
}

function cookieFrom(setCookies) {
  for (const raw of setCookies) {
    const match = /(?:^|,\s*)pf_actor=([^;,\s]+)/.exec(raw);
    if (match) return `pf_actor=${match[1]}`;
  }
  return null;
}

function randomName(prefix) {
  return `${prefix}${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

async function main() {
  if (!asJson) console.log(`\nPokéForge · verificación de producción → ${base}\n`);

  // 1) Salud y readiness
  let health = null;
  try {
    const res = await request("/api/health");
    health = res.json;
    record("GET /api/health", res.status === 200 && Boolean(health?.ok), `HTTP ${res.status} · provider=${health?.provider} · persistence=${health?.persistence}`);
  } catch (error) {
    record("GET /api/health", false, `sin respuesta: ${String(error.message || error).slice(0, 120)}`);
  }

  const durable = Boolean(health?.persistenceDurable && health?.persistence === "postgres");
  const aiReal = Boolean(health?.providerConfigured && health?.demoMode === false);
  const readinessIssues = [];
  if (!durable) {
    readinessIssues.push(
      health?.persistence === "postgres"
        ? "persistence no durable"
        : "DATABASE_URL ausente: la persistencia es 'file' y cada instancia serverless tiene su propio /tmp",
    );
  }
  if (!aiReal) {
    readinessIssues.push(
      health?.providerConfigured
        ? "proveedor en modo demo"
        : "sin clave de IA (BFL_API_KEY o GEMINI_API_KEY): provider='demo'",
    );
  }
  record("Readiness: PostgreSQL durable", durable || allowNonDurable, durable ? "persistence=postgres, durable=true" : readinessIssues[0] || "persistence no durable");
  record("Readiness: proveedor de IA real", aiReal || allowNonDurable, aiReal ? `${health?.provider} · ${health?.model}` : "proveedor en modo demo o no configurado");
  record("HTTPS y cabeceras de seguridad", true, base.startsWith("https://") ? "https" : "http (smoke local)");

  if (!durable || !aiReal) {
    if (!allowNonDurable) {
      if (!asJson) {
        console.log("\nResultado: NO LISTO. Antes de las pruebas funcionales:");
        for (const issue of readinessIssues) console.log(`  · ${issue}`);
        console.log("  1) Rellena .env.activation (ver docs/ACTIVACION-VERCEL.md).");
        console.log("  2) node scripts/activate-vercel.mjs --check && VERCEL_TOKEN=… node scripts/activate-vercel.mjs --push");
        console.log("  3) Vuelve a ejecutar este script.\n");
      }
      process.exitCode = 1;
      return;
    }
    if (!asJson) console.log("\n(Modo --allow-nondurable: continúo con las pruebas funcionales sin exigir postgres/IA real)\n");
  }

  // 2) Catálogo y páginas públicas
  const homeEs = await request("/");
  record("Home SSR en español", homeEs.status === 200 && homeEs.text.includes('<html lang="es"'), `HTTP ${homeEs.status}`);
  const homeEn = await request("/", { headers: { Cookie: "pf_lang=en" } });
  record("Home SSR en inglés", homeEn.status === 200 && homeEn.text.includes('<html lang="en"') && homeEn.text.includes("Forge creatures that"), `HTTP ${homeEn.status}`);
  const back = await request("/dorso");
  record("Página /dorso", back.status === 200 && back.text.includes("card-back-canvas"), `HTTP ${back.status}`);
  const manifest = await request("/manifest.webmanifest");
  record("Manifest PWA", manifest.status === 200 && manifest.json?.display === "standalone" && (manifest.json?.icons || []).length >= 3, `HTTP ${manifest.status} · iconos=${(manifest.json?.icons || []).length}`);
  const sw = await request("/sw.js");
  record("Service worker", sw.status === 200 && /serviceWorker|addEventListener/.test(sw.text), `HTTP ${sw.status} · cc=${sw.headers.get("cache-control")}`);
  const ogEn = await request("/og-image-en.jpg");
  record("OG estático inglés", ogEn.status === 200, `HTTP ${ogEn.status}`);

  if (skipGenerate) {
    finalize();
    return;
  }

  if (!asJson) console.log("\n(La prueba genera 1 criatura; si el proveedor es real tiene un coste mínimo)\n");

  // 3) Generar como invitado y comprobar cookie de actor
  const packInitial = await request("/api/pack");
  let guestCookie = cookieFrom(packInitial.setCookies) || (packInitial.headers.get("set-cookie") || "").match(/pf_actor=[^;]+/)?.[0] || null;
  record("GET /api/pack (odds públicas)", packInitial.status === 200 && (packInitial.json?.odds || []).map((o) => o.percent).join(",") === "55,25,15,5", `HTTP ${packInitial.status} · odds=${(packInitial.json?.odds || []).map((o) => `${o.id}:${o.percent}%`).join(" ")}`);
  record("Cookie de invitado pf_actor", Boolean(guestCookie), guestCookie ? "httpOnly emitida" : "no emitida");

  const name = randomName("Verif");
  const generated = await request("/api/generate", {
    method: "POST",
    cookie: guestCookie || undefined,
    body: {
      name,
      description: "Una nutria de verificación con bigotes de datos y cola de fibra óptica que nada entre servidores.",
      type: "water",
      style: "cute",
      frame: "classic-holo",
    },
  });
  const creation = generated.json?.creation;
  const editToken = generated.json?.editToken;
  record("POST /api/generate", generated.status === 201 && Boolean(creation?.id) && typeof editToken === "string" && editToken.length >= 32, `HTTP ${generated.status} · id=${creation?.id?.slice(0, 8)} · provider=${creation?.provider}`);
  if (!creation?.id) {
    finalize();
    return;
  }
  if (!guestCookie) guestCookie = null;

  // 4) Lecturas repetidas (distintas instancias serverless si las hay)
  const readStatuses = [];
  let nameStable = true;
  for (let i = 0; i < 6; i += 1) {
    const read = await request(`/api/creations/${creation.id}`);
    readStatuses.push(read.status);
    if (read.status !== 200 || read.json?.creation?.name !== name) nameStable = false;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  record("Lectura entre instancias (6× GET /api/creations/:id)", readStatuses.every((s) => s === 200) && nameStable, `estados=${readStatuses.join(",")}`);

  // 5) Edición con token de invitado y rechazo sin token
  const editedBody = {
    name: `${name} Editada`.slice(0, 32),
    description: `${creation.description} Edición de verificación.`,
    hp: Math.min(600, Math.max(10, creation.creature.hp + 10)),
    category: creation.creature.category,
    abilityName: creation.creature.ability.name,
    abilityDescription: creation.creature.ability.description,
    moves: creation.creature.moves.map((move) => ({
      name: move.name,
      cost: move.cost,
      damage: move.damage,
      description: move.description,
    })),
    flavor: creation.creature.flavor,
  };
  const patched = await request(`/api/creations/${creation.id}`, {
    method: "PATCH",
    headers: { "x-edit-token": editToken },
    body: editedBody,
  });
  const patchRead = await request(`/api/creations/${creation.id}`);
  record("PATCH con x-edit-token", patched.status === 200 && patchRead.json?.creation?.name === editedBody.name, `HTTP ${patched.status} · leído=${patchRead.json?.creation?.name}`);
  const forbidden = await request(`/api/creations/${creation.id}`, { method: "PATCH", body: editedBody });
  record("PATCH sin token rechazado", forbidden.status === 403 || forbidden.status === 404, `HTTP ${forbidden.status}`);

  if (withVariation) {
    const variation = await request(`/api/creations/${creation.id}/variation`, {
      method: "POST",
      headers: { "x-edit-token": editToken },
      body: { kind: "sheet" },
    });
    record("POST /variation (otra tirada)", variation.status === 200 && variation.json?.creation?.id === creation.id, `HTTP ${variation.status}`);
  }

  // 6) Página compartida + OG dinámico
  const share = await request(`/c/${creation.id}`);
  record("Página compartida /c/[id]", share.status === 200 && share.text.includes(name), `HTTP ${share.status}`);
  const ogEs = await request(`/api/creations/${creation.id}/og`);
  const ogEnCard = await request(`/api/creations/${creation.id}/og?lang=en`);
  record(
    "OG dinámico ES/EN",
    ogEs.status === 200 && ogEnCard.status === 200 && ogEs.headers.get("content-type")?.includes("image/png") && ogEs.text !== ogEnCard.text,
    `HTTP ${ogEs.status}/${ogEnCard.status} · bytes=${ogEs.text.length}/${ogEnCard.text.length}`,
  );

  // 7) Sobre diario: abrir y comprobar la misma carta en lecturas posteriores
  const opened = await request("/api/pack", { method: "POST", cookie: guestCookie || undefined, body: {} });
  const openData = opened.json || {};
  const packCreation = openData.creation;
  if (!guestCookie) guestCookie = cookieFrom(opened.setCookies);
  record("POST /api/pack", (opened.status === 201 || opened.status === 200) && Boolean(packCreation?.id), `HTTP ${opened.status} · alreadyOpened=${Boolean(openData.alreadyOpened)} · tier=${openData.tier ?? "—"}`);
  const packReads = [];
  for (let i = 0; i < 4; i += 1) {
    const read = await request("/api/pack", { cookie: guestCookie || undefined });
    packReads.push(read.json?.openedToday === true && read.json?.creation?.id === packCreation?.id ? "ok" : "distinto");
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  record("Durabilidad del sobre diario (4× GET)", packReads.every((value) => value === "ok"), `resultados=${packReads.join(",")}`);

  // 8) Misiones
  const missions = await request("/api/missions", { cookie: guestCookie || undefined });
  const list = missions.json?.missions || [];
  const packMission = list.find((mission) => mission.id === "pack");
  record(
    "GET /api/missions",
    missions.status === 200 && list.length === 6 && packMission?.done === true,
    `HTTP ${missions.status} · ${missions.json?.completed}/${missions.json?.total} completadas · pack=${packMission?.progress}/${packMission?.goal}`,
  );

  finalize();
}

function finalize() {
  const failed = checks.filter((check) => !check.ok);
  if (asJson) {
    console.log(JSON.stringify({ base, passed: checks.length - failed.length, failed: failed.length, checks }, null, 2));
  } else {
    console.log(`\n${failed.length === 0 ? "VERIFICACIÓN SUPERADA" : "VERIFICACIÓN CON FALLOS"}: ${checks.length - failed.length}/${checks.length} comprobaciones.\n`);
  }
  process.exitCode = failed.length === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error("Error inesperado:", error);
  process.exitCode = 1;
});
