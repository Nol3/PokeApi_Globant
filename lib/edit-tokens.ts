const STORAGE_KEY = "pokeforge:edit-tokens";

type TokenMap = Record<string, string>;

function readMap(): TokenMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as TokenMap) : {};
  } catch {
    return {};
  }
}

function writeMap(map: TokenMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* almacenamiento no disponible (modo privado estricto) */
  }
}

/** Recuerda en este navegador el token de edición de una creación invitada. */
export function rememberEditToken(creationId: string, token: string): void {
  const map = readMap();
  map[creationId] = token;
  // Conserva como máximo 60 tokens para no crecer sin límite.
  const keys = Object.keys(map);
  if (keys.length > 60) {
    for (const key of keys.slice(0, keys.length - 60)) delete map[key];
  }
  writeMap(map);
}

export function rememberEditTokens(tokens: Record<string, string>): void {
  const map = readMap();
  for (const [id, token] of Object.entries(tokens)) {
    if (typeof token === "string" && /^[a-f0-9]{32}$/i.test(token)) map[id] = token;
  }
  const keys = Object.keys(map);
  if (keys.length > 60) {
    for (const key of keys.slice(0, keys.length - 60)) delete map[key];
  }
  writeMap(map);
}

export function getEditToken(creationId: string): string | null {
  const token = readMap()[creationId];
  return typeof token === "string" ? token : null;
}

export function forgetEditToken(creationId: string): void {
  const map = readMap();
  if (!(creationId in map)) return;
  delete map[creationId];
  writeMap(map);
}
