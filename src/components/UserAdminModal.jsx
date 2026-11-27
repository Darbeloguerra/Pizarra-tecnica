// Ventana "Usuarios y PIN" (solo administración): alta, PIN, borrado y código de recuperación.
export default function UserAdminModal({
  users, authedUser, setShowUserAdmin, newUserName, setNewUserName, addUser, userAdminError,
  newUserPinShown, setNewUserPinShown, regenerateRecoveryCode, visiblePinFor, setVisiblePinFor,
  resetPinFor, setResetPinFor, resetPinDraft, setResetPinDraft, resetPinAuto, deleteUser,
  showChangePin, setShowChangePin, changeOwnPin,
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setShowUserAdmin(false)}>
      <div className="bg-slate-900 rounded-lg border border-slate-700 w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <span className="text-sm font-semibold text-emerald-400">Usuarios y PIN</span>
          <button onClick={() => setShowUserAdmin(false)} className="text-slate-400 hover:text-slate-200">✕</button>
        </div>
        <div className="px-4 py-3 border-b border-slate-800 space-y-2">
          <div className="text-[10px] uppercase tracking-widest text-slate-500">Añadir usuario</div>
          <p className="text-[10px] text-slate-500">El PIN lo genera la app — así nunca hay que fiarse de que no se repita ninguno.</p>
          <div className="flex gap-2">
            <input placeholder="Nombre" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addUser(); }} className="flex-1 bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-sm text-slate-100" />
            <button onClick={addUser} className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium shrink-0">Añadir</button>
          </div>
          {userAdminError && <p className="text-xs text-rose-400">{userAdminError}</p>}
          {newUserPinShown && (
            <div className="p-2 rounded-md flex items-center justify-between gap-2" style={{ background: "rgba(34,197,94,0.12)", border: "1px solid #22C55E" }}>
              <span className="text-xs text-slate-200">PIN de <b>{newUserPinShown.name}</b>: <span className="font-mono tracking-widest text-emerald-400">{newUserPinShown.pin}</span> — pásaselo tú.</span>
              <button onClick={() => setNewUserPinShown(null)} className="text-slate-400 hover:text-slate-200 shrink-0">✕</button>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] text-slate-500 leading-snug flex-1">
              Acceso de nivel básico: el PIN se guarda en el almacenamiento de esta app, no es cifrado ni seguridad de grado profesional — pensado para controlar quién entra casualmente, no para proteger datos sensibles.
            </p>
            <button onClick={regenerateRecoveryCode} className="px-2 py-1.5 rounded-md bg-slate-700 hover:border-emerald-600 text-slate-200 text-[10px] shrink-0 whitespace-nowrap">
              Nuevo código recuperación
            </button>
          </div>
        </div>
        <div className="overflow-y-auto flex-1 p-3 space-y-2">
          {users.map((u) => (
            <div key={u.id} className="rounded-lg border border-slate-800 bg-slate-800/40 p-3">
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-100 truncate flex items-center gap-1.5">
                    {u.name}
                    {u.isAdmin && <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-semibold">ADMIN</span>}
                    {u.id === authedUser.id && <span className="text-[9px] text-slate-500">(tú)</span>}
                  </div>
                  <div className="text-[10px] text-slate-500 flex items-center gap-2">
                    <span>Desde {new Date(u.createdAt).toLocaleDateString("es-ES")}</span>
                    <span>·</span>
                    <button
                      onClick={() => setVisiblePinFor(visiblePinFor === u.id ? null : u.id)}
                      className="font-mono tracking-widest"
                      style={{ color: visiblePinFor === u.id ? "#F5C518" : "#4A6680" }}
                    >
                      PIN: {visiblePinFor === u.id ? u.pin : "•".repeat(u.pin.length)}
                    </button>
                  </div>
                </div>
                {u.isAdmin ? (
                  <button onClick={() => { setResetPinFor(resetPinFor === u.id ? null : u.id); setResetPinDraft(""); }} className="px-2 py-1.5 rounded-md bg-slate-700 hover:border-emerald-600 text-slate-200 text-xs shrink-0">Cambiar mi PIN</button>
                ) : (
                  <button onClick={() => resetPinAuto(u.id)} className="px-2 py-1.5 rounded-md bg-slate-700 hover:border-emerald-600 text-slate-200 text-xs shrink-0">Nuevo PIN</button>
                )}
                {!u.isAdmin && (
                  <button onClick={() => deleteUser(u.id)} className="px-2 py-1.5 rounded-md bg-slate-700 hover:bg-rose-700 text-slate-200 text-xs shrink-0">✕</button>
                )}
              </div>
              {resetPinFor === u.id && u.isAdmin && (
                <div className="flex gap-2 mt-2 pt-2 border-t border-slate-800">
                  <div className="relative flex-1">
                    <input
                      placeholder="Nuevo PIN" inputMode="numeric" autoFocus type={showChangePin ? "text" : "password"} value={resetPinDraft}
                      onChange={(e) => setResetPinDraft(e.target.value.replace(/\D/g, ""))}
                      onKeyDown={(e) => { if (e.key === "Enter") changeOwnPin(); }}
                      className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 pr-8 text-sm text-slate-100"
                    />
                    <button type="button" onClick={() => setShowChangePin((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 text-xs">
                      {showChangePin ? "🙈" : "👁"}
                    </button>
                  </div>
                  <button onClick={changeOwnPin} className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium">Guardar PIN</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
