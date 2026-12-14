import { computeStats } from "../calc/stats.js";
import { normClass } from "../calc/classification.js";
import { SCALE, MARGIN, TEAMS, TEAM_COLOR, TEAM_TEXT, DOSAGE_BY_BAND, COMODIN_COLOR } from "../calc/constants.js";

// Convierte las tareas reales de la biblioteca al formato que usa la hoja de sesión.
// Las coordenadas del campo de la hoja llevan el margen del dibujo (30), igual que el boceto.
const LINE_OF = { LD: "LAT", LI: "LAT", CT: "CT", MC: "MC", INT: "MC", EXT: "EXT", DL: "DEL" };
const ZQ = { resistencia: ["#EF4444", "#FCA5A5"], fuerza: ["#8B5CF6", "#C4B5FD"], velocidad: ["#3B82F6", "#93C5FD"], recuperatorio: ["#10B981", "#6EE7B7"] };
// Color de cada zona según la demanda (igual que en el editor).
function zoneCols(zones, players, thresholds) {
  const out = {};
  zones.forEach((z) => { let q = null; try { q = computeStats(z, players, thresholds).quadrant; } catch (e) { q = null; } out[z.id] = ZQ[q] || ["#94A3B8", "#E2E8F0"]; });
  return out;
}
const KEEPER = { c: "#7c3aed", t: "#ffffff", ring: "#64748b", n: "Portero" };

function dosage(band) {
  const row = band == null ? null : DOSAGE_BY_BAND[band];
  if (!row) return { s: 1, m: 10, p: 0 };
  const nums = (row.dur.match(/\d+/g) || []).map(Number);
  const mins = /'/.test(row.dur.split("-").pop()) ? nums[nums.length - 1] : 1;
  const rest = (row.descansoRep.match(/(\d+)'/) || [])[1];
  return { s: row.rep, m: Math.max(1, mins || 1), p: rest ? Number(rest) * 60 : 0 };
}
const fmtPause = (p) => (p <= 0 ? "" : p >= 60 ? `${Math.floor(p / 60)}′${p % 60 ? " " + (p % 60) + "″" : ""}` : `${p}″`);

export function adaptTask(t, thresholds) {
  const d = t.data || {};
  const zones = d.zones || [], players = d.players || [], keepers = d.goalkeepers || [];
  const z = zones[0] || null;
  const st = z ? computeStats(z, players, thresholds) : null;
  const M = MARGIN;
  const area = z ? [z.x + M, z.y + M, z.w, z.h] : [M, M, 1050, 680];
  // equipos de color: el primero aparece como "amarillo" de la hoja, el segundo como "rojo" (los demás se agrupan con el segundo)
  const present = TEAMS.filter((tm) => players.some((p) => p.team === tm.key));
  const slotOf = (key) => (key === "comodin" ? "c" : present[0] && key === present[0].key ? "y" : "r");
  const slots = { y: [], r: [], c: [], k: [] }, pos = { y: [], r: [], c: [], k: [] };
  [...players].sort((a, b) => a.id - b.id).forEach((p) => {
    const tm = slotOf(p.team);
    slots[tm].push(p.pos ? LINE_OF[p.pos] || "" : "");
    pos[tm].push([p.x + M, p.y + M, p.role]);
  });
  keepers.forEach((k) => { slots.k.push("PT"); pos.k.push([k.x + M, k.y + M, "k"]); });
  const col = (key) => ({ c: TEAM_COLOR[key], t: TEAM_TEXT[key] || "#111827", n: (TEAMS.find((x) => x.key === key) || {}).label || key });
  const tcol = {
    y: present[0] ? col(present[0].key) : col("yellow"),
    r: present[1] ? col(present[1].key) : col("red"),
    c: { c: COMODIN_COLOR, t: TEAM_TEXT.comodin, n: "Comodín" },
    k: KEEPER,
  };
  // vista: la zona y todas las fichas que queden fuera de ella
  let x0 = area[0], y0 = area[1], x1 = area[0] + area[2], y1 = area[1] + area[3];
  ["y", "r", "c", "k"].forEach((tm) => pos[tm].forEach((q) => { x0 = Math.min(x0, q[0] - 14); y0 = Math.min(y0, q[1] - 14); x1 = Math.max(x1, q[0] + 14); y1 = Math.max(y1, q[1] + 14); }));
  const goals = [0, 0];
  (d.miniGoals || []).forEach((g) => { if (g.x + M < area[0] + area[2] / 2) goals[0] = 1; else goals[1] = 1; });
  const dos = dosage(st ? st.playerBand : null);
  const w = z ? Math.round(z.w / SCALE) : 105, h = z ? Math.round(z.h / SCALE) : 68;
  const cls = normClass(t.classification);
  const dem = (t.summary && t.summary.demands && t.summary.demands[0]) || (st && st.quadrant) || null;
  return {
    id: t.id, t: t.name, tipo: cls.estrategia || cls.fase || "", min: dos.s * dos.m,
    serie: `${dos.s} × ${dos.m}′`, pausa: fmtPause(dos.p), esp: `${w} × ${h}`,
    o: cls.objOf, d: cls.objDef, desc: (t.description || "").replace(/\s+/g, " ").trim(), norm: "", var: "",
    area, view: [x0, y0, x1 - x0, y1 - y0], goals, seed: 1, mix: 0, slots, assign: { y: [], r: [], c: [], k: [] }, pos, posOn: players.some((p) => !!p.pos),
    // el dibujo completo de la tarea (flechas, líneas, marcadores, material, balones, textos...) para la hoja
    raw: { zones, players, markers: d.markers || [], lines: d.lines || [], pens: d.pens || [], materials: d.materials || [], miniGoals: d.miniGoals || [], balls: d.balls || [], texts: d.texts || [] },
    zcols: zoneCols(zones, players, thresholds),
    // giro del campo tal como se diseñó: en ½ campo el editor lo muestra girado (portería arriba o abajo)
    rot: d.view && d.view.mode === "half" ? (d.view.side === "r" ? "r" : "l") : "",
    dem, cls, eii: st && st.eii != null ? Math.round(st.eii) : null, tcol,
  };
}

// D: lo que lee la hoja. lib va por id de tarea; n es el número de tareas disponibles.
export function buildData(library, thresholds, squad) {
  const lib = {};
  (library || []).forEach((t) => { try { lib[t.id] = adaptTask(t, thresholds); } catch (e) { /* una tarea dañada no debe romper la hoja */ } });
  return { lib, n: Object.keys(lib).length, players: squad };
}
