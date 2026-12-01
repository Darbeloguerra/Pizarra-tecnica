import { useState, useEffect } from "react";
import { apiGet, apiPost } from "../lib/backend";
import { apiGetWithRetry, fetchFreshListOrNull } from "./api.js";

const SESSION_KEY = "pizarra.session.v1";
const SESSION_DAYS = 30;

// Usuarios con PIN, sesión iniciada, código de recuperación y administración de usuarios.
// Devuelve el estado y las acciones; la interfaz vive en screens/AuthGate.jsx y en el modal de usuarios.
// Número aleatorio criptográficamente seguro en [0, n)
const randInt = (n) => {
  const a = new Uint32Array(1);
  const lim = Math.floor(4294967296 / n) * n;
  do { window.crypto.getRandomValues(a); } while (a[0] >= lim);
  return a[0] % n;
};

export default function useAuth() {
  const [users, setUsers] = useState(null);
  const [usersLoadError, setUsersLoadError] = useState(false);
  const [authedUser, setAuthedUserRaw] = useState(null);
  // La sesión se recuerda en este navegador (solo el id del usuario, nunca el PIN) para que recargar la página no obligue a entrar de nuevo.
  const setAuthedUser = (u) => {
    setAuthedUserRaw(u);
    try {
      if (u) localStorage.setItem(SESSION_KEY, JSON.stringify({ id: u.id, at: Date.now() }));
      else {
        // Al salir se borran la sesión y los borradores locales (dispositivos compartidos)
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem("pizarra.tabs.v1");
      }
    } catch (e) { /* almacenamiento bloqueado: se pedirá el PIN como antes */ }
  };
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
  const reloadUsers = () => {
    setUsersLoadError(false);
    (async () => {
      try {
        const list = await apiGetWithRetry("getUsers", 3);
        const arr = Array.isArray(list) ? list : [];
        setUsers(arr);
        try {
          const ses = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
          const u = ses && arr.find((x) => x.id === ses.id);
          if (u && Date.now() - (ses.at || 0) < SESSION_DAYS * 86400000) {
            setAuthedUserRaw((prev) => prev || u);
            localStorage.setItem(SESSION_KEY, JSON.stringify({ id: u.id, at: Date.now() }));
          } else if (ses) localStorage.removeItem(SESSION_KEY);
        } catch (e) { /* sesión ilegible: se ignora */ }
      } catch (err) {
        setUsersLoadError(true);
      }
      try {
        const rc = await apiGet("getRecoveryCode");
        if (rc && rc.code) setRecoveryCode(rc.code);
      } catch (err) {}
    })();
  };
  useEffect(() => { reloadUsers(); }, []);
  const PIN_RE = /^\d{4,8}$/;
  const persistUsers = async (list) => {
    try {
      const res = await apiPost("setUsers", { users: list });
      if (!res || res.error) { setUserAdminError("No se pudo guardar la lista de usuarios."); return false; }
      return true;
    } catch (err) {
      setUserAdminError("No se pudo guardar la lista de usuarios (sin conexión con el servidor).");
      return false;
    }
  };
  const generateRecoveryCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; 
    let code = "";
    for (let i = 0; i < 8; i++) code += chars[randInt(chars.length)];
    return code.slice(0, 4) + "-" + code.slice(4);
  };
  const generateUniquePin = (currentList) => {
    let pin;
    let tries = 0;
    do {
      pin = String(100000 + randInt(900000));
      tries++;
    } while (currentList.some((u) => u.pin === pin) && tries < 50);
    return pin;
  };
  const createFirstAdmin = async () => {
    if (!setupNameDraft.trim() || !PIN_RE.test(setupPinDraft)) {
      setAuthError("Nombre y PIN de 4 a 8 dígitos.");
      return;
    }
    // Comprobación de seguridad justo antes de escribir: si en el servidor YA hay usuarios
    // (por ejemplo, alguien los creó hace un momento, o esta pantalla se quedó desactualizada),
    // jamás se sobrescribe la lista — así es como se producía el "me borra todo el acceso".
    const fresh = await fetchFreshListOrNull("getUsers");
    if (fresh === null) {
      setAuthError("No se pudo comprobar con el servidor si ya existen usuarios. No se ha creado nada: revisa tu conexión e inténtalo de nuevo.");
      return;
    }
    if (fresh.length > 0) {
      setUsers(fresh);
      setAuthError("Ya existen usuarios en esta pizarra. Recarga la página e inicia sesión con tu PIN (pídeselo al administrador si no lo tienes).");
      return;
    }
    const admin = { id: Date.now(), name: setupNameDraft.trim(), pin: setupPinDraft, isAdmin: true, createdAt: Date.now() };
    const list = [admin];
    const code = generateRecoveryCode();
    const ok = await persistUsers(list);
    if (!ok) { setAuthError("No se pudo guardar el nuevo usuario. Inténtalo de nuevo."); return; }
    setUsers(list);
    try { await apiPost("setRecoveryCode", { code }); } catch (err) {  }
    setRecoveryCode(code);
    setShowNewRecoveryCode({ code, pendingUser: admin });
    setAuthError("");
  };
  const tryLogin = () => {
    const match = (users || []).find((u) => u.pin === pinInput);
    if (match) {
      setAuthedUser(match);
      setPinInput("");
      setAuthError("");
    } else {
      setAuthError("PIN incorrecto.");
    }
  };
  const addUser = async () => {
    setUserAdminError(null);
    if (!newUserName.trim()) {
      setUserAdminError("Ponle un nombre al usuario.");
      return;
    }
    const fresh = await fetchFreshListOrNull("getUsers");
    if (fresh === null) {
      setUserAdminError("No se pudo comprobar la lista de usuarios antes de guardar (sin conexión). No se ha creado nada: inténtalo de nuevo.");
      return;
    }
    const pin = generateUniquePin(fresh);
    const newUser = { id: Date.now(), name: newUserName.trim(), pin, isAdmin: false, createdAt: Date.now() };
    const list = [...fresh, newUser];
    const ok = await persistUsers(list);
    if (ok) {
      setUsers(list);
      setNewUserName("");
      setNewUserPinShown({ name: newUser.name, pin });
    }
  };
  const resetPinAuto = async (id) => {
    setUserAdminError(null);
    const fresh = await fetchFreshListOrNull("getUsers");
    if (fresh === null) {
      setUserAdminError("No se pudo comprobar la lista de usuarios antes de guardar (sin conexión). No se ha cambiado nada: inténtalo de nuevo.");
      return;
    }
    const pin = generateUniquePin(fresh.filter((u) => u.id !== id));
    const list = fresh.map((u) => (u.id === id ? { ...u, pin } : u));
    const ok = await persistUsers(list);
    if (ok) {
      setUsers(list);
      const u = list.find((x) => x.id === id);
      setNewUserPinShown({ name: u.name, pin });
    }
  };
  const changeOwnPin = async () => {
    setUserAdminError(null);
    if (!PIN_RE.test(resetPinDraft)) {
      setUserAdminError("PIN de 4 a 8 dígitos.");
      return;
    }
    const fresh = await fetchFreshListOrNull("getUsers");
    if (fresh === null) {
      setUserAdminError("No se pudo comprobar la lista de usuarios antes de guardar (sin conexión). No se ha cambiado nada: inténtalo de nuevo.");
      return;
    }
    if (fresh.some((u) => u.pin === resetPinDraft && u.id !== authedUser.id)) {
      setUserAdminError("Ese PIN ya está en uso por otro usuario. Prueba con otro.");
      return;
    }
    const list = fresh.map((u) => (u.id === authedUser.id ? { ...u, pin: resetPinDraft } : u));
    const ok = await persistUsers(list);
    if (ok) {
      setUsers(list);
      setAuthedUser(list.find((u) => u.id === authedUser.id));
      setResetPinFor(null);
      setResetPinDraft("");
    }
  };
  const deleteUser = async (id) => {
    setUserAdminError(null);
    if (authedUser && authedUser.id === id) {
      setUserAdminError("No puedes eliminar tu propio usuario mientras tienes la sesión iniciada.");
      return;
    }
    const fresh = await fetchFreshListOrNull("getUsers");
    if (fresh === null) {
      setUserAdminError("No se pudo comprobar la lista de usuarios antes de borrar (sin conexión). No se ha borrado nada: inténtalo de nuevo.");
      return;
    }
    const list = fresh.filter((u) => u.id !== id);
    const ok = await persistUsers(list);
    if (ok) setUsers(list);
  };
  const regenerateRecoveryCode = async () => {
    const code = generateRecoveryCode();
    try { await apiPost("setRecoveryCode", { code }); } catch (err) {  }
    setRecoveryCode(code);
    setShowNewRecoveryCode({ code, pendingUser: null });
  };
  const verifyRecoveryCode = () => {
    setAuthError("");
    if (!recoveryCode) {
      setAuthError("No hay código de recuperación registrado en esta instalación: no se puede verificar.");
      return;
    }
    if (recoveryCodeInput.trim().toUpperCase() !== recoveryCode.toUpperCase()) {
      setAuthError("Código de recuperación incorrecto.");
      return;
    }
    setRecoveryVerified(true);
    setAuthError("");
  };
  const setNewAdminPinAfterRecovery = async () => {
    setAuthError("");
    if (!PIN_RE.test(recoveryNewPin)) {
      setAuthError("El PIN nuevo debe tener de 4 a 8 dígitos.");
      return;
    }
    const fresh = await fetchFreshListOrNull("getUsers");
    if (fresh === null) {
      setAuthError("No se pudo comprobar la lista de usuarios antes de guardar (sin conexión). No se ha cambiado nada: inténtalo de nuevo.");
      return;
    }
    const admin = fresh.find((u) => u.isAdmin);
    if (!admin) {
      setAuthError("No se encontró el usuario administrador.");
      return;
    }
    if (fresh.some((u) => u.pin === recoveryNewPin && u.id !== admin.id)) {
      setAuthError("Ese PIN ya está en uso por otro usuario. Prueba con otro.");
      return;
    }
    const list = fresh.map((u) => (u.id === admin.id ? { ...u, pin: recoveryNewPin } : u));
    const ok = await persistUsers(list);
    if (!ok) { setAuthError("No se pudo guardar el nuevo PIN. Inténtalo de nuevo."); return; }
    setUsers(list);
    setAuthedUser(list.find((u) => u.id === admin.id));
    setShowForgotPin(false);
    setRecoveryVerified(false);
    setRecoveryCodeInput("");
    setRecoveryNewPin("");
    setAuthError("");
  };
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
    persistUsers,
    generateRecoveryCode,
    generateUniquePin,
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
