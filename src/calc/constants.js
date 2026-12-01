// Medidas del campo, colores, equipos y tabla de dosificación.
export const PITCH_W_M = 105;
export const PITCH_H_M = 68;
export const SCALE = 10;
export const VB_W = PITCH_W_M * SCALE;
export const VB_H = PITCH_H_M * SCALE;
export const PLAYER_R = 11;
export const MIN_ZONE_PX = 3 * SCALE;
export const MARGIN_M = 3; // 30 unidades de margen, igual que el boceto (viewBox 1110×740)
export const MARGIN = MARGIN_M * SCALE;
export const GRID = 0.5 * SCALE; // rejilla invisible de 0,5 m para alinear zonas
export const CENTER_SNAP = 7; // px de tolerancia para "imantar" objetos al centro de una zona
export const QUADRANT_COLOR = {
  fuerza: "#7c3aed",
  resistencia: "#e11d48",
  velocidad: "#2563eb",
  recuperatorio: "#10b981",
};
export const QUADRANT_LABEL = {
  fuerza: "Fuerza",
  resistencia: "Resistencia",
  velocidad: "Velocidad",
  recuperatorio: "Recuperatorio",
};
export const NEUTRAL_COLOR = "#38bdf8";
export const COLOR_PALETTE = ["#facc15", "#ef4444", "#3b82f6", "#22c55e", "#f97316", "#a855f7", "#f8fafc", "#0f172a"];
export const DOSAGE_BY_BAND = [
  { formato: "1:1-2:2", series: 2, rep: 6, dur: "30\"-1'", descansoRep: "3'", descansoSerie: "4'" },
  { formato: "3:3-4:4", series: 1, rep: 4, dur: "3'-4'", descansoRep: "2'", descansoSerie: "—" },
  { formato: "5:5-7:7", series: 1, rep: 3, dur: "5'-7'", descansoRep: "2'", descansoSerie: "—" },
  { formato: "8:8-10:10", series: 1, rep: 2, dur: "8'-10'", descansoRep: "2'", descansoSerie: "—" },
];
export const TEAMS = [
  { key: "yellow", label: "Amarillo", color: "#eab308" },
  { key: "blue", label: "Azul", color: "#2563eb" },
  { key: "red", label: "Rojo", color: "#dc2626" },
  { key: "green", label: "Verde", color: "#16a34a" },
  { key: "orange", label: "Naranja", color: "#ea580c" },
  { key: "black", label: "Negro", color: "#1f2937" },
  { key: "sky", label: "Celeste", color: "#0ea5e9" },
];
// Equipos de color claro: el texto de la ficha va oscuro para que se lea.
export const LIGHT_TEAMS = ["yellow", "sky", "comodin"];
// Posiciones de campo que se pueden asignar a una ficha. El portero (PT) no está aquí:
// se añade con el botón Portero y no cuenta en el EII.
export const POSITIONS = ["LD", "LI", "CT", "MC", "INT", "EXT", "DL"];
export const COMODIN_COLOR = "#e2e8f0";
export const TEAM_COLOR = { ...Object.fromEntries(TEAMS.map((t) => [t.key, t.color])), comodin: COMODIN_COLOR };
export const ROLE_RING = { poseedor: "#16a34a", defensor: "#dc2626" };
// Color del texto sobre cada ficha (tabla T del boceto).
export const TEAM_TEXT = { yellow: "#111827", blue: "#ffffff", red: "#ffffff", green: "#111827", orange: "#111827", black: "#ffffff", sky: "#0b1220", comodin: "#111827", keeper: "#ffffff" };
