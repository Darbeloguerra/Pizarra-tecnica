// Pantallas previas a la app: cargando / error de conexión, código de recuperación y acceso con PIN.
// Devuelve null cuando ya hay un usuario dentro (se muestra la pizarra).
const gateInputStyle = { background: "#122440", border: "1px solid transparent", color: "#F0F4FF" };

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
        <div className="h-screen w-full flex items-center justify-center p-4" style={{ background: "#060D1A" }}>
          <div className="w-full max-w-sm rounded-xl p-6 text-center" style={{ background: "#0E1E35", border: "1px solid #1A3050" }}>
            <p className="text-sm mb-4" style={{ color: "#F0F4FF" }}>No se pudo conectar con el servidor para comprobar los usuarios.</p>
            <p className="text-xs mb-4" style={{ color: "#8BA4C0" }}>Por seguridad, nunca se muestra "crear primer usuario" cuando esto pasa: podría borrar el acceso de tus compañeros. Comprueba tu conexión y reintenta.</p>
            <button onClick={reloadUsers} className="w-full py-2 rounded-md text-sm font-semibold" style={{ background: "#F5C518", color: "#060D1A" }}>
              Reintentar
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="h-screen w-full flex items-center justify-center text-sm" style={{ background: "#060D1A", color: "#8BA4C0" }}>
        Cargando…
      </div>
    );
  }
  if (showNewRecoveryCode) {
    return (
      <div className="h-screen w-full flex items-center justify-center p-4" style={{ background: "#060D1A" }}>
        <div className="w-full max-w-sm rounded-xl p-6" style={{ background: "#0E1E35", border: "1px solid #F5C518" }}>
          <h1 className="text-lg font-bold mb-2" style={{ color: "#F0F4FF" }}>Guarda este código</h1>
          <p className="text-xs mb-4 leading-snug" style={{ color: "#8BA4C0" }}>
            Es tu <b style={{ color: "#F0F4FF" }}>código de recuperación</b>. Solo se muestra esta vez. Si algún día olvidas tu PIN de administrador, lo necesitarás para poder restablecer el acceso — sin él, no hay forma de recuperarlo. Anótalo en un sitio seguro (no en esta pantalla, no se guarda para ti).
          </p>
          <div className="w-full mb-4 px-3 py-3 rounded-md text-center text-xl font-bold tracking-[4px]" style={{ background: "#122440", border: "1px solid #1A3050", color: "#F5C518" }}>
            {showNewRecoveryCode.code}
          </div>
          <button
            onClick={() => { if (showNewRecoveryCode.pendingUser) setAuthedUser(showNewRecoveryCode.pendingUser); setShowNewRecoveryCode(null); }}
            className="w-full py-2 rounded-md text-sm font-semibold"
            style={{ background: "#F5C518", color: "#060D1A" }}
          >
            Ya lo he guardado, continuar
          </button>
        </div>
      </div>
    );
  }
  if (!authedUser) {
    return (
      <div className="h-screen w-full flex items-center justify-center p-4" style={{ background: "#060D1A" }}>
        <style>{`
          .gate-input { transition: border-color .15s, box-shadow .15s; }
          .gate-input:focus { border-color: #F5C518 !important; outline: none; box-shadow: 0 0 0 3px rgba(245,197,24,0.18); }
        `}</style>
        <div className="w-full max-w-sm rounded-xl p-6" style={{ background: "#0E1E35", border: "1px solid #1A3050" }}>
          <h1 className="text-xl font-bold mb-1" style={{ color: "#F0F4FF" }}>Pizarra Técnica</h1>
          <p className="text-xs mb-5" style={{ color: "#8BA4C0" }}>Diseñador de tareas</p>
          {users.length === 0 ? (
            <>
              <p className="text-xs mb-3" style={{ color: "#8BA4C0" }}>Primer acceso: crea tu usuario administrador.</p>
              <input
                placeholder="Tu nombre" value={setupNameDraft}
                onChange={(e) => setSetupNameDraft(e.target.value)}
                className="w-full mb-2 px-3 py-2 gate-input rounded-md text-sm outline-none"
                style={gateInputStyle}
              />
              <div className="relative mb-3">
                <input
                  placeholder="PIN (4-8 dígitos)" inputMode="numeric" type={showSetupPin ? "text" : "password"} value={setupPinDraft}
                  onChange={(e) => setSetupPinDraft(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={(e) => { if (e.key === "Enter") createFirstAdmin(); }}
                  className="w-full px-3 py-2 pr-9 gate-input rounded-md text-sm tracking-widest outline-none"
                  style={gateInputStyle}
                />
                <button type="button" onClick={() => setShowSetupPin((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs" style={{ color: "#8BA4C0" }}>
                  {showSetupPin ? "🙈" : "👁"}
                </button>
              </div>
              {authError && <p className="text-xs mb-2" style={{ color: "#EF4444" }}>{authError}</p>}
              <button onClick={createFirstAdmin} className="w-full py-2 rounded-md text-sm font-semibold" style={{ background: "#F5C518", color: "#060D1A" }}>
                Crear y entrar
              </button>
            </>
          ) : (
            <>
              <div className="relative mb-3">
                <input
                  placeholder="PIN" inputMode="numeric" autoFocus type={showLoginPin ? "text" : "password"} value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={(e) => { if (e.key === "Enter") tryLogin(); }}
                  className="w-full px-3 py-2.5 pr-9 gate-input rounded-md text-lg text-center tracking-[8px] outline-none"
                  style={gateInputStyle}
                />
                <button type="button" onClick={() => setShowLoginPin((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs" style={{ color: "#8BA4C0" }}>
                  {showLoginPin ? "🙈" : "👁"}
                </button>
              </div>
              {authError && <p className="text-xs mb-2" style={{ color: "#EF4444" }}>{authError}</p>}
              <button onClick={tryLogin} className="w-full py-2 rounded-md text-sm font-semibold" style={{ background: "#F5C518", color: "#060D1A" }}>
                Entrar
              </button>
              <p className="text-[10px] mt-4" style={{ color: "#4A6680" }}>¿No tienes PIN? Pídeselo a quien te dio acceso a esta pizarra.</p>
              {!showForgotPin ? (
                <button onClick={() => setShowForgotPin(true)} className="text-[10px] mt-2 underline" style={{ color: "#8BA4C0" }}>
                  ¿Eres el admin y olvidaste tu PIN?
                </button>
              ) : !recoveryVerified ? (
                <div className="mt-3 p-3 rounded-md" style={{ background: "#122440", border: "1px solid #1A3050" }}>
                  <p className="text-xs mb-2 leading-snug" style={{ color: "#F0F4FF" }}>
                    Introduce el código de recuperación que se te mostró al crear el usuario administrador. Solo te dejará elegir un PIN nuevo para el admin — nadie más se ve afectado.
                  </p>
                  <input
                    placeholder="XXXX-XXXX" value={recoveryCodeInput}
                    onChange={(e) => setRecoveryCodeInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") verifyRecoveryCode(); }}
                    className="w-full mb-2 px-3 py-2 gate-input rounded-md text-sm tracking-widest uppercase outline-none"
                    style={gateInputStyle}
                  />
                  {authError && <p className="text-xs mb-2" style={{ color: "#EF4444" }}>{authError}</p>}
                  <div className="flex gap-2">
                    <button onClick={verifyRecoveryCode} className="flex-1 py-1.5 rounded-md text-xs font-semibold" style={{ background: "#F5C518", color: "#060D1A" }}>
                      Verificar código
                    </button>
                    <button onClick={() => { setShowForgotPin(false); setRecoveryCodeInput(""); setAuthError(""); }} className="flex-1 py-1.5 rounded-md text-xs" style={{ background: "#1A3050", color: "#8BA4C0" }}>
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 p-3 rounded-md" style={{ background: "#122440", border: "1px solid #22C55E" }}>
                  <p className="text-xs mb-2 leading-snug" style={{ color: "#F0F4FF" }}>
                    Código correcto. Elige tu nuevo PIN de administrador.
                  </p>
                  <div className="relative mb-2">
                    <input
                      placeholder="Nuevo PIN (4-8 dígitos)" inputMode="numeric" autoFocus type={showRecoveryNewPin ? "text" : "password"} value={recoveryNewPin}
                      onChange={(e) => setRecoveryNewPin(e.target.value.replace(/\D/g, ""))}
                      onKeyDown={(e) => { if (e.key === "Enter") setNewAdminPinAfterRecovery(); }}
                      className="w-full px-3 py-2 pr-9 gate-input rounded-md text-sm tracking-widest outline-none"
                      style={gateInputStyle}
                    />
                    <button type="button" onClick={() => setShowRecoveryNewPin((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs" style={{ color: "#8BA4C0" }}>
                      {showRecoveryNewPin ? "🙈" : "👁"}
                    </button>
                  </div>
                  {authError && <p className="text-xs mb-2" style={{ color: "#EF4444" }}>{authError}</p>}
                  <button onClick={setNewAdminPinAfterRecovery} className="w-full py-1.5 rounded-md text-xs font-semibold" style={{ background: "#22C55E", color: "#060D1A" }}>
                    Guardar PIN y entrar
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }
  return null;
}
