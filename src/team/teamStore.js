// Datos del equipo: club, escudo, colores y plantilla. Se guardan en este dispositivo (localStorage)
// y la hoja de sesión los lee de aquí. Cuando se pase a Supabase solo hay que cambiar estas dos funciones.
const KEY = "pizarra.equipo.v1";
export const LINES = [
  ["PT", "Porteros"], ["LAT", "Laterales"], ["CT", "Centrales"], ["MC", "Mediocentros"], ["EXT", "Extremos"], ["DEL", "Delanteros"],
];
export const emptyTeam = () => ({ name: "", abbr: "", cat: "", when: "", crest: "", color1: "#0B6B45", color2: "#14231B", players: [] });
export function loadTeam() {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) || "null");
    return t && typeof t === "object" ? { ...emptyTeam(), ...t, players: Array.isArray(t.players) ? t.players : [] } : emptyTeam();
  } catch (e) {
    return emptyTeam();
  }
}
export function saveTeam(team) {
  try { localStorage.setItem(KEY, JSON.stringify(team)); return true; } catch (e) { return false; }
}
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
// Formato que lee la hoja: [dorsal, nombre, línea, estado, motivo]. Todos empiezan disponibles; el estado se ajusta en cada sesión.
export const playersForSheet = (t) => t.players.map((p) => [Number(p.d), p.name, p.line, "d", ""]);
export const clubForSheet = (t) => ({ abbr: abbrOf(t), name: t.name, cat: t.cat, when: t.when, crest: t.crest || "", color1: t.color1, color2: t.color2 });
