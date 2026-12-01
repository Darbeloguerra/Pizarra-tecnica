import { useState, useEffect, useRef } from "react";
import { rpc, authed, setToken, getToken, setAuthLostHandler } from "../lib/backend";

const SESSION_KEY = "pizarra.session.v2";

// Usuarios con PIN, sesión iniciada, código de recuperación y administración de usuarios.
// Toda la verificación ocurre en el servidor (funciones app_* de Supabase): aquí no se guardan PINs ni se comparan.
// En este navegador solo se recuerda un token de sesión (caduca a los 30 días y se invalida al cambiar el PIN).
// Devuelve el estado y las acciones; la interfaz vive en screens/AuthGate.jsx y en el modal de usuarios.
const PIN_RE = /^\d{4,8}$/;
const NET_ERR = "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";

export default function useAuth() {
  const [users, setUsers] = useState(null);
  const [usersLoadError, setUsersLoadError] = useState(false);
  const [authedUser, setAuthedUserRaw] = useState(null);
  const saveSession = (token) => {
    setToken(token);
    try { localStorage.setItem(SESSION_KEY, token); } catch (e) { /* almacenamiento bloqueado: se pedirá el PIN al recargar */ }
  };
  const clearLocal = () => {
    setToken(null);
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem("pizarra.session.v1");
      localStorage.removeItem("pizarra.tabs.v1"); // borradores locales: no deben quedar en un dispositivo compartido
    } catch (e) { /* nada */ }
  };
  const setAuthedUser = (u) => {
    if (u) { setAuthedUserRaw(u); return; }
    const t = getToken();
    if (t) rpc("app_logout", { p_token: t }).catch(() => {});
    clearLocal();
    setAuthedUserRaw(null);
    setUsers((prev) => (prev && prev.length ? prev.map((x) => ({ id: x.id })) : prev));
  };
  useEffect(() => {
    setAuthLostHandler(() => { clearLocal(); setAuthedUserRaw(null); setAuthError("Tu sesión ha caducado. Vuelve a entrar con tu PIN."); });
    return () => setAuthLostHandler(null);
  }, []);
  const [pinInput, setPinInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [setupNameDraft, setSetupNameDraft] = useState("");
  const [setupPinDraft, setSetupPinDraft] = useState("");
  const [showUserAdmin, setShowUserAdmin] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [resetPinFor, setResetPinFor] = useState(null);
  const [resetPinDraft, setResetPinDraft] = useState("");
  const [userAdminError, setUserAdminError] = useState(null);
  const [showForgotPin, setShowForgotPin] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState(null);
  const [recoveryCodeInput, setRecoveryCodeInput] = useState("");
  const [showNewRecoveryCode, setShowNewRecoveryCode] = useState(null); 
  const [newUserPinShown, setNewUserPinShown] = useState(null); 
  const [recoveryVerified, setRecoveryVerified] = useState(false); 
  const [recoveryNewPin, setRecoveryNewPin] = useState("");
  const [visiblePinFor, setVisiblePinFor] = useState(null);
  const [showSetupPin, setShowSetupPin] = useState(false);
  const [showLoginPin, setShowLoginPin] = useState(false);
  const [showRecoveryNewPin, setShowRecoveryNewPin] = useState(false);
  const [showChangePin, setShowChangePin] = useState(false);
  const loadUserList = async (user) => {
    if (user && user.isAdmin) {
      try {
        const list = await authed("app_list_users");
        if (Array.isArray(list)) { setUsers(list); return; }
      } catch (err) { /* se mantiene la lista mínima */ }
    }
  };
  // Antes de entrar solo se sabe cuántos usuarios hay (para ofrecer "crear primer administrador" o pedir PIN).
  const placeholders = (n) => Array.from({ length: n }, (_, i) => ({ id: -(i + 1) }));
  const reloadUsers = () => {
    setUsersLoadError(false);
    (async () => {
      try {
        let st = null;
        for (let i = 0; i < 3 && !st; i++) {
          try { st = await rpc("app_status"); } catch (e) { if (i < 2) await new Promise((r) => setTimeout(r, 800 * (i + 1))); else throw e; }
        }
        setUsers(placeholders((st && st.users) || 0));
        let t = null;
        try { t = localStorage.getItem(SESSION_KEY); } catch (e) { /* nada */ }
        if (t) {
          setToken(t);
          const me = await rpc("app_me", { p_token: t }).catch(() => null);
          if (me && me.id) { setAuthedUserRaw((prev) => prev || me); loadUserList(me); }
          else clearLocal();
        }
      } catch (err) {
        setUsersLoadError(true);
      }
    })();
  };
  useEffect(() => { reloadUsers(); }, []);
  // Evita dobles envíos (Enter dispara a la vez el campo y el formulario): cada intento fallido cuenta para el límite del servidor.
  const busy = useRef(false);
  const once = (fn) => async (...a) => {
    if (busy.current) return;
    busy.current = true;
    try { await fn(...a); } finally { busy.current = false; }
  };
  const failMsg = (res) => {
    if (res && res.error === "locked") return "Demasiados intentos fallidos. Espera 15 minutos antes de volver a probar.";
    return null;
  };
  const createFirstAdmin = once(async () => {
    if (!setupNameDraft.trim() || !PIN_RE.test(setupPinDraft)) {
      setAuthError("Nombre y PIN de 4 a 8 dígitos.");
      return;
    }
    try {
      const res = await rpc("app_create_first_admin", { p_name: setupNameDraft.trim(), p_pin: setupPinDraft });
      if (res && res.error === "exists") {
        setUsers((u) => (u && u.length ? u : placeholders(1)));
        setAuthError("Ya existen usuarios en esta pizarra. Recarga la página e inicia sesión con tu PIN (pídeselo al administrador si no lo tienes).");
        return;
      }
      if (!res || !res.token) { setAuthError("No se pudo crear el usuario. Inténtalo de nuevo."); return; }
      saveSession(res.token);
      setUsers([res.user]);
      setRecoveryCode(res.code);
      setShowNewRecoveryCode({ code: res.code, pendingUser: res.user });
      setAuthError("");
    } catch (err) {
      setAuthError(NET_ERR);
    }
  });
  const tryLogin = once(async () => {
    try {
      const res = await rpc("app_login", { p_pin: pinInput });
      if (res && res.token) {
        saveSession(res.token);
        setAuthedUserRaw(res.user);
        loadUserList(res.user);
        setPinInput("");
        setAuthError("");
      } else {
        setAuthError(failMsg(res) || "PIN incorrecto.");
      }
    } catch (err) {
      setAuthError(NET_ERR);
    }
  });
  const addUser = async () => {
    setUserAdminError(null);
    if (!newUserName.trim()) { setUserAdminError("Ponle un nombre al usuario."); return; }
    try {
      const res = await authed("app_add_user", { p_name: newUserName.trim() });
      if (res && res.users) {
        setUsers(res.users);
        setNewUserName("");
        setNewUserPinShown({ name: res.name, pin: res.pin });
      } else setUserAdminError("No se pudo crear el usuario.");
    } catch (err) {
      setUserAdminError("No se pudo guardar (sin conexión o sesión caducada). No se ha creado nada.");
    }
  };
  const resetPinAuto = async (id) => {
    setUserAdminError(null);
    try {
      const res = await authed("app_reset_pin", { p_id: id });
      if (res && res.users) { setUsers(res.users); setNewUserPinShown({ name: res.name, pin: res.pin }); }
      else setUserAdminError("No se pudo cambiar el PIN.");
    } catch (err) {
      setUserAdminError("No se pudo guardar (sin conexión o sesión caducada). No se ha cambiado nada.");
    }
  };
  const changeOwnPin = async () => {
    setUserAdminError(null);
    if (!PIN_RE.test(resetPinDraft)) { setUserAdminError("PIN de 4 a 8 dígitos."); return; }
    try {
      const res = await authed("app_set_own_pin", { p_pin: resetPinDraft });
      if (res && res.error === "pin_taken") { setUserAdminError("Ese PIN ya está en uso por otro usuario. Prueba con otro."); return; }
      if (res && res.ok) {
        if (Array.isArray(res.users)) setUsers(res.users);
        setResetPinFor(null);
        setResetPinDraft("");
      } else setUserAdminError("No se pudo guardar el PIN.");
    } catch (err) {
      setUserAdminError("No se pudo guardar (sin conexión o sesión caducada). No se ha cambiado nada.");
    }
  };
  const deleteUser = async (id) => {
    setUserAdminError(null);
    if (authedUser && authedUser.id === id) {
      setUserAdminError("No puedes eliminar tu propio usuario mientras tienes la sesión iniciada.");
      return;
    }
    try {
      const res = await authed("app_delete_user", { p_id: id });
      if (res && res.users) setUsers(res.users);
      else setUserAdminError("No se pudo eliminar el usuario.");
    } catch (err) {
      setUserAdminError("No se pudo borrar (sin conexión o sesión caducada). No se ha borrado nada.");
    }
  };
  const regenerateRecoveryCode = async () => {
    try {
      const res = await authed("app_new_recovery");
      if (res && res.code) { setRecoveryCode(res.code); setShowNewRecoveryCode({ code: res.code, pendingUser: null }); }
    } catch (err) {
      setUserAdminError("No se pudo generar el código (sin conexión o sesión caducada).");
    }
  };
  const verifyRecoveryCode = once(async () => {
    setAuthError("");
    try {
      const res = await rpc("app_check_recovery", { p_code: recoveryCodeInput });
      if (res && res.ok) { setRecoveryVerified(true); setAuthError(""); }
      else setAuthError(failMsg(res) || "Código de recuperación incorrecto.");
    } catch (err) {
      setAuthError(NET_ERR);
    }
  });
  const setNewAdminPinAfterRecovery = once(async () => {
    setAuthError("");
    if (!PIN_RE.test(recoveryNewPin)) { setAuthError("El PIN nuevo debe tener de 4 a 8 dígitos."); return; }
    try {
      const res = await rpc("app_recover", { p_code: recoveryCodeInput, p_pin: recoveryNewPin });
      if (res && res.token) {
        saveSession(res.token);
        setAuthedUserRaw(res.user);
        loadUserList(res.user);
        setShowForgotPin(false);
        setRecoveryVerified(false);
        setRecoveryCodeInput("");
        setRecoveryNewPin("");
        setAuthError("");
      } else if (res && res.error === "pin_taken") setAuthError("Ese PIN ya está en uso por otro usuario. Prueba con otro.");
      else setAuthError(failMsg(res) || "No se pudo guardar el nuevo PIN. Inténtalo de nuevo.");
    } catch (err) {
      setAuthError(NET_ERR);
    }
  });
  return {
    users,
    setUsers,
    usersLoadError,
    setUsersLoadError,
    authedUser,
    setAuthedUser,
    pinInput,
    setPinInput,
    authError,
    setAuthError,
    setupNameDraft,
    setSetupNameDraft,
    setupPinDraft,
    setSetupPinDraft,
    showUserAdmin,
    setShowUserAdmin,
    newUserName,
    setNewUserName,
    resetPinFor,
    setResetPinFor,
    resetPinDraft,
    setResetPinDraft,
    userAdminError,
    setUserAdminError,
    showForgotPin,
    setShowForgotPin,
    recoveryCode,
    setRecoveryCode,
    recoveryCodeInput,
    setRecoveryCodeInput,
    showNewRecoveryCode,
    setShowNewRecoveryCode,
    newUserPinShown,
    setNewUserPinShown,
    recoveryVerified,
    setRecoveryVerified,
    recoveryNewPin,
    setRecoveryNewPin,
    visiblePinFor,
    setVisiblePinFor,
    showSetupPin,
    setShowSetupPin,
    showLoginPin,
    setShowLoginPin,
    showRecoveryNewPin,
    setShowRecoveryNewPin,
    showChangePin,
    setShowChangePin,
    reloadUsers,
    createFirstAdmin,
    tryLogin,
    addUser,
    resetPinAuto,
    changeOwnPin,
    deleteUser,
    regenerateRecoveryCode,
    verifyRecoveryCode,
    setNewAdminPinAfterRecovery,
  };
}
