// Datos del equipo: club, escudo, colores y plantilla. Se guardan en este dispositivo (localStorage)
// y la hoja de sesión los lee de aquí. Cuando se pase a Supabase solo hay que cambiar estas dos funciones.
const KEY = "pizarra.equipos.v2";
const OLD = "pizarra.equipo.v1"; // versión con un solo equipo: se migra como el equipo "eq1"
export const LINES = [
  ["PT", "Porteros"], ["LAT", "Laterales"], ["CT", "Centrales"], ["MC", "Mediocentros"], ["EXT", "Extremos"], ["DEL", "Delanteros"],
];
export const emptyTeam = (id) => ({ id: id || "eq" + Date.now(), name: "", abbr: "", cat: "", when: "", crest: "", color1: "#0B6B45", color2: "#14231B", players: [] });
// El número interno "d" solo identifica al jugador (no es un dorsal y no se muestra); se asigna solo y es único.
export const nextPid = (players) => players.reduce((m, p) => Math.max(m, Number(p.d) || 0), 0) + 1;
const withIds = (players) => { const seen = new Set(); const out = []; players.forEach((p) => { let d = Number(p.d); if (!Number.isInteger(d) || d < 1 || seen.has(d)) { d = nextPid(out.concat(Array.from(seen).map((x) => ({ d: x })))); } seen.add(d); out.push({ ...p, d }); }); return out; };
const clean = (t) => ({ ...emptyTeam(t && t.id), ...t, players: withIds(Array.isArray(t && t.players) ? t.players : []) });
// Estado: { teams: [equipo...], activeId }. Cada equipo tiene su propia plantilla, escudo y colores.
export function loadTeams() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && Array.isArray(v.teams)) {
      const teams = v.teams.map(clean);
      return { teams, activeId: teams.some((t) => t.id === v.activeId) ? v.activeId : (teams[0] ? teams[0].id : null) };
    }
    const o = JSON.parse(localStorage.getItem(OLD) || "null");
    if (o && typeof o === "object" && (o.name || (o.players && o.players.length))) {
      const t = clean({ ...o, id: "eq1" });
      return { teams: [t], activeId: t.id };
    }
  } catch (e) { /* se empieza vacío */ }
  return { teams: [], activeId: null };
}
export function saveTeams(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (e) { return false; }
}
export const activeTeam = (state) => state.teams.find((t) => t.id === state.activeId) || null;
// Para usar la hoja de sesión hace falta el nombre del club y al menos un jugador.
export const teamComplete = (t) => !!(t && t.name.trim() && t.players.length > 0);
// Abreviatura automática si no se escribe una: iniciales o primeras letras del nombre.
export const abbrOf = (t) => {
  const a = (t.abbr || "").trim();
  if (a) return a.slice(0, 5).toUpperCase();
  const w = (t.name || "").trim().split(/\s+/).filter(Boolean);
  if (!w.length) return "";
  return (w.length > 1 ? w.map((x) => x[0]).join("") : w[0].slice(0, 3)).slice(0, 5).toUpperCase();
};
// Formato que lee la hoja: [id interno, nombre, línea, estado general del equipo, motivo].
// El estado general (disponible, parcial, fuera, lesión) se fija aquí, en la ficha del equipo, y permanece. Cada sesión puede cambiarlo solo para ella.
export const STATES = [["d", "Disp."], ["p", "Parc."], ["f", "Fuera"], ["l", "Lesión"]];
export const playersForSheet = (t) => t.players.map((p) => [Number(p.d), p.name, p.line, ["d", "p", "f", "l"].includes(p.s) ? p.s : "d", p.why || ""]);
export const clubForSheet = (t) => ({ abbr: abbrOf(t), name: t.name, cat: t.cat, when: t.when, crest: t.crest || "", color1: t.color1, color2: t.color2 });
