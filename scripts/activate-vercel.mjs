#!/usr/bin/env node
/**
 * Activador de producción de PokéForge AI en Vercel.
 *
 *   node scripts/activate-vercel.mjs --check            # valida .env.activation y prueba la conexión a PostgreSQL
 *   VERCEL_TOKEN=… node scripts/activate-vercel.mjs --push   # sube variables a Vercel y redespliega producción
 *
 * Opciones:
 *   --env-file <ruta>    fichero KEY=VALUE (por defecto .env.activation)
 *   --project <nombre>   proyecto de Vercel (por defecto poke-api)
 *   --team <id>          VERCEL_TEAM_ID si el proyecto vive en un equipo
 *   --skip-db-check      no prueba la conexión a la base de datos
 *   --skip-redeploy      no lanza el redespliegue tras subir variables
 *   --dry-run            con --push: muestra qué variables subiría sin llamar a la API
 */

import fs from "node:fs";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const envFile = option("--env-file", ".env.activation");
const projectName = option("--project", "poke-api");
const teamId = option("--team", process.env.VERCEL_TEAM_ID || "");
const mode = flag("--push") ? "push" : "check";

function loadEnv(file) {
  if (!fs.existsSync(file)) return {};
  const parsed = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = /^([A-Z0-9_]+)\s*=\s*(.*)$/.exec(trimmed);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    parsed[match[1]] = value;
  }
  return parsed;
}

const fileEnv = loadEnv(envFile);
const env = { ...fileEnv, ...process.env };
if (!process.env.DATABASE_URL && fileEnv.DATABASE_URL) env.DATABASE_URL = fileEnv.DATABASE_URL;

const OWN = ["DATABASE_URL", "NEXTAUTH_SECRET", "NEXTAUTH_URL", "BFL_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY", "CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_MODEL", "GITHUB_ID", "GITHUB_SECRET", "IMAGE_PROVIDER", "RATE_LIMIT_GENERATE", "RATE_LIMIT_VARIATION", "RATE_LIMIT_SETS", "RATE_LIMIT_PACK"];
const PUSH_KEYS = OWN.filter((key) => Boolean(env[key]));

function mask(value) {
  if (!value) return "(vacío)";
  if (value.length <= 8) return `${"•".repeat(value.length)} (${value.length})`;
  return `${value.slice(0, 4)}…${value.slice(-2)} (${value.length} caracteres)`;
}

function validate() {
  const issues = [];
  const warnings = [];
  let dbUrl;
  try {
    dbUrl = new URL(env.DATABASE_URL || "");
    if (!/^postgres(ql)?:$/.test(dbUrl.protocol)) throw new Error("protocolo");
    if (!dbUrl.username || !dbUrl.hostname) throw new Error("credenciales");
  } catch {
    issues.push("DATABASE_URL debe ser una cadena de conexión postgres:// o postgresql:// válida (Neon, Supabase, Railway…).");
  }
  if (!env.NEXTAUTH_SECRET || env.NEXTAUTH_SECRET.length < 32) {
    issues.push("NEXTAUTH_SECRET debe tener al menos 32 caracteres (genéralo con: openssl rand -base64 32).");
  }
  const hasCloudflare = Boolean(env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN);
  if (!env.BFL_API_KEY && !env.GEMINI_API_KEY && !env.GOOGLE_API_KEY && !hasCloudflare) {
    issues.push("Falta un proveedor de IA: BFL_API_KEY (FLUX.2), GEMINI_API_KEY / GOOGLE_API_KEY (Nano Banana) o Cloudflare Workers AI gratis (CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN).");
  }
  if (!env.NEXTAUTH_URL) {
    issues.push("Falta NEXTAUTH_URL (en producción: https://poke-api-9egb.vercel.app).");
  } else if (!/^https:\/\//.test(env.NEXTAUTH_URL)) {
    warnings.push("NEXTAUTH_URL no usa https:// (Vercel lo necesita en producción).");
  }
  if (Boolean(env.GITHUB_ID) !== Boolean(env.GITHUB_SECRET)) {
    warnings.push("GITHUB_ID y GITHUB_SECRET deben ir juntos para el login con GitHub.");
  } else if (!env.GITHUB_ID) {
    warnings.push("Sin GITHUB_ID/GITHUB_SECRET el login con GitHub no funcionará (el resto sí).");
  }
  if (env.IMAGE_PROVIDER && env.IMAGE_PROVIDER !== "demo") {
    const forced = env.IMAGE_PROVIDER.trim().toLowerCase();
    const isCloudflare = ["cloudflare", "workers-ai", "workersai", "cf"].includes(forced);
    const isNano = ["nano-banana", "nanobanana", "gemini"].includes(forced);
    const isFlux = ["flux2", "bfl", "flux-2"].includes(forced);
    const providerOk = isFlux
      ? Boolean(env.BFL_API_KEY)
      : isNano
        ? Boolean(env.GEMINI_API_KEY || env.GOOGLE_API_KEY)
        : isCloudflare
          ? hasCloudflare
          : true;
    if (!providerOk) {
      issues.push(
        isCloudflare
          ? "IMAGE_PROVIDER=cloudflare exige CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN."
          : `IMAGE_PROVIDER=${env.IMAGE_PROVIDER} exige su API key correspondiente.`,
      );
    }
  }
  return { issues, warnings, dbUrl: dbUrl ? env.DATABASE_URL : null };
}

async function checkDatabase(connectionString) {
  const started = Date.now();
  try {
    const pgModule = await import("pg");
    const pg = pgModule.default ?? pgModule;
    const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);
    const pool = new pg.Pool({
      connectionString,
      ssl: isLocal ? undefined : { rejectUnauthorized: false },
      max: 1,
      connectionTimeoutMillis: 10_000,
      allowExitOnIdle: true,
    });
    const result = await pool.query("select current_database() as db, version() as version");
    await pool.end();
    const row = result.rows[0] || {};
    return {
      ok: true,
      detail: `base «${row.db}» · ${String(row.version || "").split(",")[0]} · ${Date.now() - started} ms`,
    };
  } catch (error) {
    return { ok: false, detail: String(error.message || error).slice(0, 180) };
  }
}

async function runCheck() {
  const { issues, warnings, dbUrl } = validate();
  console.log(`\nPokéForge · comprobación de activación (${envFile})\n`);
  const hasAiKey = Boolean(
    env.BFL_API_KEY ||
      env.GEMINI_API_KEY ||
      env.GOOGLE_API_KEY ||
      (env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN),
  );
  const CF_KEYS = ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"];
  for (const key of OWN) {
    const present = Boolean(env[key]);
    const isAiKey = /API_KEY$/.test(key) || CF_KEYS.includes(key);
    const required =
      ["DATABASE_URL", "NEXTAUTH_SECRET", "NEXTAUTH_URL"].includes(key) || (isAiKey && !hasAiKey);
    console.log(`${present ? "✓" : required ? "✗" : "·"} ${key} = ${present ? (/(SECRET|KEY|TOKEN|ID$)/.test(key) ? mask(env[key]) : key === "DATABASE_URL" ? mask(env[key]) : env[key]) : "(sin definir)"}`);
  }
  if (dbUrl && !flag("--skip-db-check")) {
    process.stdout.write("\nProbando conexión a PostgreSQL… ");
    const db = await checkDatabase(dbUrl);
    console.log(db.ok ? `OK — ${db.detail}` : `ERROR — ${db.detail}`);
    if (!db.ok) issues.push(`No se pudo conectar a PostgreSQL: ${db.detail}`);
  }
  for (const warning of warnings) console.log(`⚠ ${warning}`);
  for (const issue of issues) console.log(`✗ ${issue}`);
  if (issues.length === 0) {
    console.log("\n✓ Listo para --push. Siguiente paso: node scripts/activate-vercel.mjs --push (con VERCEL_TOKEN en .env.activation o en el entorno)\n");
  } else {
    console.log(`\n✗ Faltan ${issues.length} requisito(s). Rellena ${envFile} (plantilla: .env.activation.example) y repite.\n`);
  }
  process.exit(issues.length === 0 ? 0 : 1);
}

async function vercelApi(pathname, { method = "GET", body } = {}) {
  const token = process.env.VERCEL_TOKEN || env.VERCEL_TOKEN;
  if (!token) throw new Error("Falta VERCEL_TOKEN (créalo en vercel.com/account/tokens y ponlo en .env.activation o en el entorno).");
  const url = new URL(`https://api.vercel.com${pathname}`);
  const resolvedTeamId = teamId || env.VERCEL_TEAM_ID || "";
  if (resolvedTeamId) url.searchParams.set("teamId", resolvedTeamId);
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* noop */
  }
  if (!response.ok) {
    const message = json?.error?.message || text.slice(0, 200);
    throw new Error(`Vercel API ${method} ${pathname} → HTTP ${response.status}: ${message}`);
  }
  return json;
}

async function runPush() {
  const { issues, dbUrl } = validate();
  if (!env.VERCEL_TOKEN) issues.push("Falta VERCEL_TOKEN en .env.activation (o en el entorno) para usar --push.");
  if (issues.length) {
    for (const issue of issues) console.log(`✗ ${issue}`);
    process.exit(1);
  }
  if (dbUrl && !flag("--skip-db-check")) {
    process.stdout.write("Probando PostgreSQL… ");
    const db = await checkDatabase(dbUrl);
    console.log(db.ok ? `OK — ${db.detail}` : `ERROR — ${db.detail}`);
    if (!db.ok) process.exit(1);
  }

  console.log(`\nProyecto Vercel: ${projectName} · variables a subir: ${PUSH_KEYS.join(", ")}\n`);
  if (flag("--dry-run")) {
    console.log("(--dry-run: no se llama a la API de Vercel)");
    process.exit(0);
  }

  const project = await vercelApi(`/v9/projects/${encodeURIComponent(projectName)}`);
  console.log(`✓ Proyecto localizado: ${project.name} (${project.id})`);

  const existing = await vercelApi(`/v9/projects/${project.id}/env`);
  const envList = Array.isArray(existing.envs) ? existing.envs : [];
  const targets = ["production", "preview", "development"];

  for (const key of PUSH_KEYS) {
    const current = envList.find((item) => item.key === key);
    const payload = { key, value: env[key], type: "encrypted", target: targets };
    if (current) {
      await vercelApi(`/v9/projects/${project.id}/env/${current.id}`, { method: "PATCH", body: { value: env[key], target: targets } });
      console.log(`✓ actualizada ${key}`);
    } else {
      await vercelApi(`/v10/projects/${project.id}/env`, { method: "POST", body: payload });
      console.log(`✓ creada ${key}`);
    }
  }

  if (flag("--skip-redeploy")) {
    console.log("\nVariables subidas. Lanza un redespliegue (push o `vercel --prod`) y ejecuta node scripts/verify-production.mjs.\n");
    return;
  }

  // Redesplegar la última producción con las variables nuevas.
  const deployments = await vercelApi(`/v6/deployments?projectId=${encodeURIComponent(project.id)}&target=production&state=READY&limit=1`);
  const latest = deployments.deployments?.[0];
  if (!latest) {
    console.log("⚠ No hay despliegue de producción listo para redesplegar. Haz push o ejecuta `vercel --prod` y luego node scripts/verify-production.mjs.");
    return;
  }
  console.log(`\nRedesplegando ${latest.uid}…`);
  const redeploy = await vercelApi("/v13/deployments", {
    method: "POST",
    body: { name: project.name, deploymentId: latest.uid, target: "production" },
  });
  const deploymentId = redeploy.id || redeploy.uid;
  console.log(`✓ redespliegue creado: ${deploymentId}`);

  const started = Date.now();
  let state = "QUEUED";
  while (Date.now() - started < 6 * 60 * 1000) {
    await new Promise((resolve) => setTimeout(resolve, 8000));
    const info = await vercelApi(`/v13/deployments/${deploymentId}`);
    state = info.readyState || info.status || state;
    process.stdout.write(`  · estado: ${state}\n`);
    if (state === "READY" || state === "ERROR" || state === "CANCELED") break;
  }
  if (state !== "READY") {
    console.log(`✗ El redespliegue terminó en estado ${state}. Revisa vercel.com y ejecuta node scripts/verify-production.mjs cuando esté listo.`);
    process.exit(1);
  }
  console.log("\n✓ Despliegue listo. Ejecutando verificación de producción…\n");
  const { spawnSync } = await import("node:child_process");
  const verify = spawnSync(process.execPath, ["scripts/verify-production.mjs", ...(flag("--with-variation") ? ["--with-variation"] : [])], { stdio: "inherit" });
  process.exit(verify.status ?? 1);
}

if (mode === "check") {
  runCheck().catch((error) => {
    console.error(error);
    process.exit(1);
  });
} else {
  runPush().catch((error) => {
    console.error(`✗ ${error.message || error}`);
    process.exit(1);
  });
}
