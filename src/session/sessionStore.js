// Sesiones guardadas (borradores y hechas). Se guardan en este dispositivo (localStorage).
// Cada registro: { id, mes, micro, num, estado: "borrador" | "hecha", snap } y snap lleva los ids reales de las tareas.
const KEY = "pizarra.sesiones.v1";
export function loadSessions() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || "[]");
    // Las sesiones guardadas antes de existir varios equipos pasan al equipo "eq1".
    return Array.isArray(a) ? a.map((r) => ({ ...r, teamId: r.teamId || "eq1" })) : [];
  } catch (e) {
    return [];
  }
}
export function saveSessions(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
}
