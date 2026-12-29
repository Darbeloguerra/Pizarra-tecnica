// Interpolación entre fotogramas. Todo son funciones puras (sin React) para poder probarlas.
// Un fotograma es una foto de la escena: { players, goalkeepers, balls, miniGoals, materials, zones, lines, markers, texts }.

export const MAX_FRAMES = 20;
export const SEGMENT_MS = 1400; // duración de cada tramo entre dos fotogramas a velocidad x1

const MOVING_LISTS = ["players", "goalkeepers", "balls", "miniGoals", "materials", "zones"];
const STATIC_LISTS = ["lines", "markers", "texts", "pens"];
const LERP_KEYS = ["x", "y", "w", "h", "rot", "angle"];

export const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

const lerp = (a, b, t) => a + (b - a) * t;

function mixItem(a, b, t) {
  const out = { ...(t < 0.5 ? a : b) };
  for (const k of LERP_KEYS) {
    if (typeof a[k] === "number" && typeof b[k] === "number") out[k] = lerp(a[k], b[k], t);
  }
  return out;
}

function mixList(la = [], lb = [], t) {
  const byIdB = new Map(lb.map((it) => [it.id, it]));
  const out = [];
  const seen = new Set();
  for (const a of la) {
    const b = byIdB.get(a.id);
    seen.add(a.id);
    if (b) out.push(mixItem(a, b, t));
    else if (t < 0.5) out.push(a); // desaparece a mitad del tramo
  }
  for (const b of lb) {
    if (!seen.has(b.id) && t >= 0.5) out.push(b); // aparece a mitad del tramo
  }
  return out;
}

// Escena intermedia entre los fotogramas a y b, con t entre 0 y 1 (ya con suavizado aplicado fuera si se quiere).
export function interpScene(a, b, t) {
  const out = {};
  for (const k of MOVING_LISTS) out[k] = mixList(a[k], b[k], t);
  for (const k of STATIC_LISTS) out[k] = (t < 0.5 ? a[k] : b[k]) || [];
  return out;
}

// Escena en el instante ms (desde el inicio) de una reproducción con n fotogramas. Devuelve { scene, done, index }.
export function sceneAt(frames, ms, speed = 1) {
  const n = frames.length;
  if (n === 0) return { scene: null, done: true, index: 0 };
  if (n === 1) return { scene: frames[0], done: true, index: 0 };
  const seg = SEGMENT_MS / speed;
  const total = seg * (n - 1);
  if (ms >= total) return { scene: frames[n - 1], done: true, index: n - 1 };
  const i = Math.floor(ms / seg);
  const t = ease((ms - i * seg) / seg);
  return { scene: interpScene(frames[i], frames[i + 1], t), done: false, index: i };
}

// El rol cambia a partir del fotograma from en adelante (persiste hacia delante).
export function setRoleFrom(frames, from, playerId, role) {
  return frames.map((f, i) =>
    i < from ? f : { ...f, players: (f.players || []).map((p) => (p.id === playerId ? { ...p, role } : p)) }
  );
}
