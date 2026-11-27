// Backend de la pizarra sobre Supabase (API REST de PostgREST, sin dependencias extra).
// Mantiene la misma interfaz que tenía el script de Google: apiGet(acción) y apiPost(acción, datos).
//
// Los datos viven en la tabla public.app_state (ver supabase/schema.sql):
//   tasks    -> biblioteca de tareas (array)
//   users    -> usuarios con PIN (array)
//   recovery -> código de recuperación ({ code })

const KEY_BY_ACTION = {
  getTasks: "tasks",
  setTasks: "tasks",
  getUsers: "users",
  setUsers: "users",
  getRecoveryCode: "recovery",
  setRecoveryCode: "recovery",
};

const EMPTY_BY_KEY = { tasks: [], users: [], recovery: {} };

export function createBackend(supabaseUrl, anonKey, fetchImpl) {
  const doFetch = fetchImpl || ((...a) => fetch(...a));
  const base = String(supabaseUrl || "").replace(/\/+$/, "");

  const headers = (extra) => {
    const h = { apikey: anonKey, ...extra };
    // Las claves antiguas (JWT, empiezan por "eyJ") también se envían como Bearer; las nuevas
    // (sb_publishable_...) solo van en la cabecera apikey.
    if (String(anonKey).startsWith("eyJ")) h.Authorization = `Bearer ${anonKey}`;
    return h;
  };

  const ensureConfigured = () => {
    if (!base || !anonKey) {
      throw new Error("Falta configurar Supabase (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY).");
    }
  };

  const keyFor = (action) => {
    const key = KEY_BY_ACTION[action];
    if (!key) throw new Error(`Acción desconocida: ${action}`);
    return key;
  };

  async function apiGet(action) {
    ensureConfigured();
    const key = keyFor(action);
    const res = await doFetch(`${base}/rest/v1/app_state?key=eq.${encodeURIComponent(key)}&select=value`, {
      headers: headers({ Accept: "application/json" }),
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return EMPTY_BY_KEY[key];
    const value = rows[0].value;
    return value === null || value === undefined ? EMPTY_BY_KEY[key] : value;
  }

  async function apiPost(action, payload) {
    ensureConfigured();
    const key = keyFor(action);
    const value = key === "tasks" ? payload.tasks : key === "users" ? payload.users : { code: payload.code };
    const res = await doFetch(`${base}/rest/v1/app_state?on_conflict=key`, {
      method: "POST",
      headers: headers({
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      }),
      body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }),
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return { ok: true };
  }

  return { apiGet, apiPost };
}

const env = (typeof import.meta !== "undefined" && import.meta.env) || {};
const backend = createBackend(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);

export const apiGet = backend.apiGet;
export const apiPost = backend.apiPost;
