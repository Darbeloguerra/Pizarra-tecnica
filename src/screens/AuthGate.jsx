// Pantallas previas a la app: cargando / error de conexión, código de recuperación y acceso con PIN.
// Diseño del boceto "Acceso con PIN" (Login.dc.html). Devuelve null cuando ya hay un usuario dentro.
const ACCENT = "#0B6B45";
const SG = "'Space Grotesk',sans-serif";
const MONO = "'JetBrains Mono',monospace";
const card = { width: "100%", maxWidth: 380, background: "#fff", border: "1px solid #E2E4DE", borderRadius: 20, padding: 32, boxShadow: "0 24px 60px rgba(6,40,26,.35)", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 20 };
const h2 = { margin: 0, fontFamily: SG, fontSize: 26, fontWeight: 700 };
const sub = { fontSize: 14, color: "#566070", lineHeight: 1.45 };
const label = { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600 };
const field = { height: 46, border: "1px solid #D0D5DD", borderRadius: 10, padding: "0 12px", fontSize: 15, color: "#0F172A", background: "#fff", boxSizing: "border-box", fontFamily: "inherit" };
const primary = { height: 48, border: 0, borderRadius: 12, background: ACCENT, color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
const link = { border: 0, background: "transparent", padding: 0, fontSize: 13, fontWeight: 500, color: ACCENT, textAlign: "center", textDecoration: "underline", cursor: "pointer", fontFamily: "inherit" };
const err = { margin: 0, fontSize: 13, color: "#9F1239" };

function PinField({ value, onChange, onEnter, show, setShow, placeholder, autoFocus }) {
  return (
    <span style={{ display: "flex", alignItems: "center", border: "1px solid #D0D5DD", borderRadius: 10, paddingRight: 6 }}>
      <input
        type={show ? "text" : "password"} inputMode="numeric" autoFocus={autoFocus} placeholder={placeholder || "••••"} value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        onKeyDown={(e) => { if (e.key === "Enter" && onEnter) onEnter(); }}
        style={{ flex: 1, minWidth: 0, height: 44, border: 0, padding: "0 12px", fontSize: 18, letterSpacing: ".3em", fontFamily: MONO, background: "transparent", color: "#0F172A", outline: "none" }}
      />
      <button type="button" onClick={() => setShow((v) => !v)} style={{ height: 34, padding: "0 10px", border: 0, borderRadius: 8, background: "#F3F4F1", fontSize: 12, fontWeight: 600, color: "#344054", cursor: "pointer", fontFamily: "inherit" }}>{show ? "Ocultar" : "Mostrar"}</button>
    </span>
  );
}

function Frame({ children }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 28, padding: 24, boxSizing: "border-box", fontFamily: "Inter,system-ui,sans-serif", color: "#0F172A", background: ACCENT, position: "relative", overflow: "hidden" }}>
      <style>{`.pz-in:focus-within{outline:2px solid ${ACCENT};outline-offset:1px} .pz-in input:focus{outline:none}`}</style>
      <svg viewBox="0 0 1050 680" aria-hidden="true" preserveAspectRatio="xMidYMid slice" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.13 }}>
        <g fill="none" stroke="#fff" strokeWidth="5"><rect x="40" y="40" width="970" height="600" /><path d="M525 40v600" /><circle cx="525" cy="340" r="95" /><rect x="40" y="170" width="165" height="340" /><rect x="40" y="260" width="60" height="160" /><rect x="845" y="170" width="165" height="340" /><rect x="950" y="260" width="60" height="160" /></g>
      </svg>
      <div style={{ display: "flex", alignItems: "center", gap: 14, position: "relative" }}>
        <svg width="48" height="48" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="#fff" /><rect x="7" y="9" width="22" height="18" rx="2" fill="none" stroke={ACCENT} strokeWidth="1.8" /><path d="M18 9v18" stroke={ACCENT} strokeWidth="1.8" /><circle cx="18" cy="18" r="3.5" fill="none" stroke={ACCENT} strokeWidth="1.8" /></svg>
        <span style={{ fontFamily: SG, fontWeight: 700, fontSize: 28, color: "#fff", letterSpacing: "-0.01em" }}>Pizarra Técnica</span>
      </div>
      <div style={{ position: "relative", width: "100%", display: "flex", justifyContent: "center" }}>{children}</div>
    </div>
  );
}

export default function AuthGate({
  users, usersLoadError, reloadUsers, showNewRecoveryCode, setShowNewRecoveryCode, authedUser, setAuthedUser,
  setupNameDraft, setSetupNameDraft, setupPinDraft, setSetupPinDraft, showSetupPin, setShowSetupPin, createFirstAdmin,
  pinInput, setPinInput, showLoginPin, setShowLoginPin, tryLogin, authError, setAuthError,
  showForgotPin, setShowForgotPin, recoveryVerified, recoveryCodeInput, setRecoveryCodeInput, verifyRecoveryCode,
  recoveryNewPin, setRecoveryNewPin, showRecoveryNewPin, setShowRecoveryNewPin, setNewAdminPinAfterRecovery,
}) {
  if (users === null) {
    if (usersLoadError) {
      return (
        <Frame>
          <div style={card}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <h2 style={h2}>Sin conexión</h2>
              <span style={sub}>No se pudo conectar con el servidor para comprobar los usuarios.</span>
            </div>
            <span style={{ ...sub, fontSize: 13 }}>Por seguridad, nunca se muestra «crear primer usuario» cuando esto pasa: podría borrar el acceso de tus compañeros. Comprueba tu conexión y reintenta.</span>
            <button type="button" onClick={reloadUsers} style={primary}>Reintentar</button>
          </div>
        </Frame>
      );
    }
    return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F3F4F1", color: "#566070", fontFamily: "Inter,system-ui,sans-serif", fontSize: 14 }}>Cargando…</div>;
  }
  if (showNewRecoveryCode) {
    return (
      <Frame>
        <div style={card}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <h2 style={h2}>Guarda este código</h2>
            <span style={sub}>Es tu <b style={{ color: "#0F172A" }}>código de recuperación</b>. Solo se muestra esta vez. Si algún día olvidas tu PIN de administrador, lo necesitarás para restablecer el acceso.</span>
          </div>
          <div style={{ padding: "14px 12px", borderRadius: 10, background: "#F3F4F1", border: "1px solid #E2E4DE", textAlign: "center", fontFamily: MONO, fontSize: 22, fontWeight: 500, letterSpacing: ".18em", color: ACCENT }}>{showNewRecoveryCode.code}</div>
          <button type="button" style={primary} onClick={() => { if (showNewRecoveryCode.pendingUser) setAuthedUser(showNewRecoveryCode.pendingUser); setShowNewRecoveryCode(null); }}>Ya lo he guardado, continuar</button>
        </div>
      </Frame>
    );
  }
  if (!authedUser) {
    if (users.length === 0) {
      return (
        <Frame>
          <form style={card} onSubmit={(e) => { e.preventDefault(); createFirstAdmin(); }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <h2 style={h2}>Primer acceso</h2>
              <span style={sub}>Crea tu usuario administrador.</span>
            </div>
            <label style={label}>Tu nombre
              <input className="pz-in" placeholder="Nombre" value={setupNameDraft} onChange={(e) => setSetupNameDraft(e.target.value)} style={field} />
            </label>
            <label style={label}>PIN
              <PinField value={setupPinDraft} onChange={setSetupPinDraft} onEnter={createFirstAdmin} show={showSetupPin} setShow={setShowSetupPin} placeholder="4-8 dígitos" />
            </label>
            {authError && <p style={err}>{authError}</p>}
            <button type="submit" style={primary}>Crear y entrar</button>
          </form>
        </Frame>
      );
    }
    if (showForgotPin) {
      return (
        <Frame>
          <form style={card} onSubmit={(e) => { e.preventDefault(); if (recoveryVerified) setNewAdminPinAfterRecovery(); else verifyRecoveryCode(); }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <h2 style={h2}>Recuperar acceso</h2>
              <span style={sub}>{recoveryVerified ? "Código correcto. Elige tu nuevo PIN de administrador." : "Usa el código de recuperación que se te mostró al crear el usuario administrador. Solo permite elegir un PIN nuevo para el admin; nadie más se ve afectado."}</span>
            </div>
            {!recoveryVerified ? (
              <label style={label}>Código de recuperación
                <input className="pz-in" placeholder="XXXX-XXXX" value={recoveryCodeInput} onChange={(e) => setRecoveryCodeInput(e.target.value)} style={{ ...field, fontFamily: MONO, textTransform: "uppercase" }} />
              </label>
            ) : (
              <label style={label}>Nuevo PIN
                <PinField value={recoveryNewPin} onChange={setRecoveryNewPin} onEnter={setNewAdminPinAfterRecovery} show={showRecoveryNewPin} setShow={setShowRecoveryNewPin} placeholder="4-8 dígitos" autoFocus />
              </label>
            )}
            {authError && <p style={err}>{authError}</p>}
            <button type="submit" style={primary}>{recoveryVerified ? "Guardar PIN y entrar" : "Verificar código"}</button>
            <button type="button" style={link} onClick={() => { setShowForgotPin(false); setRecoveryCodeInput(""); setAuthError(""); }}>Volver a entrar</button>
          </form>
        </Frame>
      );
    }
    return (
      <Frame>
        <form style={card} onSubmit={(e) => { e.preventDefault(); tryLogin(); }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <h2 style={h2}>Entrar</h2>
            <span style={{ fontSize: 14, color: "#566070" }}>Introduce tu PIN.</span>
          </div>
          <label style={label}>PIN
            <PinField value={pinInput} onChange={setPinInput} onEnter={tryLogin} show={showLoginPin} setShow={setShowLoginPin} autoFocus />
          </label>
          {authError && <p style={err}>{authError}</p>}
          <button type="submit" style={primary}>Entrar</button>
          <span style={{ fontSize: 12, color: "#566070", textAlign: "center" }}>¿No tienes PIN? Pídeselo a quien te dio acceso a esta pizarra.</span>
          <button type="button" style={link} onClick={() => setShowForgotPin(true)}>¿Eres el admin y olvidaste tu PIN?</button>
        </form>
      </Frame>
    );
  }
  return null;
}
