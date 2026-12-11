// Sesiones guardadas (borradores y hechas). Se guardan en este dispositivo (localStorage).
// Cada registro: { id, mes, micro, num, estado: "borrador" | "hecha", snap } y snap lleva los ids reales de las tareas.
const KEY = "pizarra.sesiones.v1";
export function loadSessions() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(a) ? a : [];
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
