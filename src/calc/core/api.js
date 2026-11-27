import { apiGet } from "../lib/backend";
// El backend (Supabase) puede fallar a veces de forma transitoria (arranque en frío,
// límite de peticiones, red). Reintentamos unas cuantas veces antes de rendirnos, porque
// tratar un fallo puntual como "no hay datos" es lo que causaba que se mostrara la
// biblioteca vacía o la pantalla de "crear primer usuario" sin serlo de verdad.
export async function apiGetWithRetry(action, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      return await apiGet(action);
    } catch (err) {
      lastErr = err;
      if (i < tries - 1) await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}
// Trae la lista más reciente del servidor justo antes de escribir, para fusionar el cambio
// sobre el estado real en vez de sobre la copia local (posiblemente desactualizada si otra
// persona guardó algo mientras tanto). Devuelve null si no se pudo confirmar el estado actual;
// en ese caso NUNCA se debe escribir, porque se arriesga a borrar cambios ajenos.
export async function fetchFreshListOrNull(action) {
  try {
    const data = await apiGetWithRetry(action, 2);
    return Array.isArray(data) ? data : null;
  } catch (err) {
    return null;
  }
}
