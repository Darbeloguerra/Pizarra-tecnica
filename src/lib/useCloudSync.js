import { useEffect, useRef } from "react";
import { cloudGet, cloudPut, cloudDel } from "./cloudData.js";

// Mantiene equipos y sesiones iguales para todos los usuarios.
// - Lo que cambias aquí se envía al servidor (solo los elementos que cambian).
// - Lo que cambian otros se recibe cada pocos segundos y al volver a la app.
// - La primera vez sube lo que ya tenías guardado en este dispositivo.
const MEM = "pizarra.nube.v1";
const stable = (v) => (Array.isArray(v) ? v.map(stable) : v && typeof v === "object" ? Object.keys(v).sort().reduce((a, k) => { a[k] = stable(v[k]); return a; }, {}) : v);
const hash = (o) => { const s = JSON.stringify(stable(o)); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h) + ":" + s.length; };
const readMem = () => { try { const v = JSON.parse(localStorage.getItem(MEM) || "null"); return v && typeof v === "object" ? v : null; } catch (e) { return null; } };
const writeMem = (v) => { try { localStorage.setItem(MEM, JSON.stringify(v)); } catch (e) {} };

// Une lo local con lo del servidor para una lista de elementos con id.
export async function syncList(key, local, sent, firstRun) {
  const remote = await cloudGet(key);
  const rmap = new Map(remote.map((x) => [String(x.id), x]));
  const lmap = new Map(local.map((x) => [String(x.id), x]));
  const nextSent = { ...sent };
  // 1) Subir lo que he cambiado yo (o todo lo que falte en el servidor, la primera vez).
  for (const [id, item] of lmap) {
    const h = hash(item);
    const changed = firstRun ? !rmap.has(id) : nextSent[id] !== h;
    if (changed) { await cloudPut(key, item); rmap.set(id, item); nextSent[id] = h; }
  }
  // 2) Borrar del servidor lo que he borrado yo.
  if (!firstRun) for (const id of Object.keys(sent)) { if (!lmap.has(id) && rmap.has(id)) { await cloudDel(key, id); rmap.delete(id); delete nextSent[id]; } }
  // 3) Resultado: lo que hay en el servidor.
  const merged = Array.from(rmap.values());
  const mem = {}; merged.forEach((x) => { mem[String(x.id)] = hash(x); });
  return { merged, sent: mem };
}

export default function useCloudSync({ enabled, teams, setTeams, sessions, setSessions }) {
  const ref = useRef({ teams, sessions, busy: false, dirty: false });
  ref.current.teams = teams; ref.current.sessions = sessions; ref.current.setTeams = setTeams; ref.current.setSessions = setSessions;

  const run = async () => {
    const r = ref.current;
    if (r.busy) { r.dirty = true; return; }
    r.busy = true;
    try {
      const mem = readMem();
      const first = !mem;
      const snapT = JSON.stringify(r.teams.teams), snapS = JSON.stringify(r.sessions);
      const t = await syncList("teams", r.teams.teams, (mem && mem.t) || {}, first);
      const s = await syncList("sessions", r.sessions, (mem && mem.s) || {}, first);
      writeMem({ t: t.sent, s: s.sent });
      // Si mientras tanto has seguido editando, no piso tu trabajo: se aplica en la siguiente vuelta.
      if (JSON.stringify(r.teams.teams) === snapT && hash(t.merged) !== hash(JSON.parse(snapT))) r.setTeams(t.merged);
      if (JSON.stringify(r.sessions) === snapS && hash(s.merged) !== hash(JSON.parse(snapS))) r.setSessions(s.merged);
    } catch (e) { /* sin conexión o sesión caducada: se reintenta solo */ }
    r.busy = false;
    if (r.dirty) { r.dirty = false; setTimeout(run, 300); }
  };

  const tKey = JSON.stringify(teams.teams), sKey = JSON.stringify(sessions);
  useEffect(() => {
    if (!enabled) return undefined;
    const id = setTimeout(run, 900);
    return () => clearTimeout(id);
  }, [enabled, tKey, sKey]);
  useEffect(() => {
    if (!enabled) return undefined;
    const iv = setInterval(run, 20000);
    const vis = () => { if (document.visibilityState === "visible") run(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); };
  }, [enabled]);
}
