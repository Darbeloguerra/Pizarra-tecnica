// Equipos y sesiones compartidos entre usuarios (Supabase, tabla app_state). Ver supabase/equipos_sesiones.sql.
import { authed } from "./backend.js";

export async function cloudGet(key) {
  const out = await authed("app_get_data", { p_key: key });
  if (!Array.isArray(out)) throw new Error("No se pudo leer " + key);
  return out;
}
export async function cloudPut(key, item) {
  const out = await authed("app_put_item", { p_key: key, p_item: item });
  if (!out || !out.ok) throw new Error("No se pudo guardar " + key);
}
export async function cloudDel(key, id) {
  const out = await authed("app_del_item", { p_key: key, p_id: String(id) });
  if (!out || !out.ok) throw new Error("No se pudo borrar " + key);
}
