// Backend de la pizarra sobre Supabase.
// Todo el acceso a datos pasa por funciones del servidor (RPC) que comprueban la sesión: la clave pública
// ya no permite leer ni escribir tablas directamente (ver supabase/seguridad_fase1.sql y fase2).
//
//   rpc(nombre, args)  -> llama a una función del servidor
//   apiGet / apiPost   -> tareas de la biblioteca (necesitan sesión iniciada)

const ACTIONS = { getTasks: "app_get_tasks", setTasks: "app_set_tasks" };

export function createBackend(supabaseUrl, anonKey, fetchImpl) {
  const doFetch = fetchImpl || ((...a) => fetch(...a));
  const base = String(supabaseUrl || "").replace(/\/+$/, "");
  let token = null;
  let onAuthLost = null;

  const headers = () => {
    const h = { apikey: anonKey, "Content-Type": "application/json", Accept: "application/json" };
    // Las claves antiguas (JWT, empiezan por "eyJ") también se envían como Bearer; las nuevas (sb_publishable_...) solo en apikey.
    if (String(anonKey).startsWith("eyJ")) h.Authorization = `Bearer ${anonKey}`;
    return h;
  };

  async function rpc(fn, args) {
    if (!base || !anonKey) throw new Error("Falta configurar Supabase (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY).");
    const res = await doFetch(`${base}/rest/v1/rpc/${fn}`, { method: "POST", headers: headers(), body: JSON.stringify(args || {}) });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  const authed = async (fn, args) => {
    const out = await rpc(fn, { p_token: token, ...(args || {}) });
    if (out && out.error === "auth") {
      if (onAuthLost) onAuthLost();
      throw new Error("Sesión no válida");
    }
    return out;
  };

  async function apiGet(action) {
    const fn = ACTIONS[action];
    if (action !== "getTasks" || !fn) throw new Error(`Acción desconocida: ${action}`);
    const out = await authed(fn);
    return Array.isArray(out) ? out : [];
  }

  async function apiPost(action, payload) {
    if (action !== "setTasks") throw new Error(`Acción desconocida: ${action}`);
    const out = await authed(ACTIONS.setTasks, { p_tasks: payload.tasks });
    if (!out || !out.ok) throw new Error("No se pudo guardar");
    return { ok: true };
  }

  return {
    apiGet, apiPost, rpc, authed,
    setToken: (t) => { token = t || null; },
    getToken: () => token,
    setAuthLostHandler: (f) => { onAuthLost = f; },
  };
}

const env = (typeof import.meta !== "undefined" && import.meta.env) || {};
const backend = createBackend(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);

export const apiGet = backend.apiGet;
export const apiPost = backend.apiPost;
export const rpc = backend.rpc;
export const authed = backend.authed;
export const setToken = backend.setToken;
export const getToken = backend.getToken;
export const setAuthLostHandler = backend.setAuthLostHandler;
