import { useState } from "react";
import { Logo, Download, Info, Close } from "./icons.jsx";

// Barra superior: logo, tarea cargada, EII en vivo, Biblioteca, descargar, Datos, Guardar, ayuda y usuario.
const ghost = "px-3 py-2 rounded-xl border text-sm font-medium bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-200";

export default function TopBar({
  taskName, pill, libCount, onLibrary, onExportPNG, exportIncludeData, setExportIncludeData,
  dataOpen, onToggleData, saveOpen, onSave, onLegend, userName, isAdmin, onUsers, theme, onToggleTheme, onSettings, onLogout,
  zoomActive, onExitZoom,
}) {
  const [menu, setMenu] = useState(null); // "dl" | "user" | null
  const initials = (userName || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const toggle = (k) => setMenu((m) => (m === k ? null : k));
  return (
    <header className="shrink-0 relative z-40 px-4 h-14 border-b border-slate-800 bg-slate-900 flex items-center gap-3">
      <Logo />
      <h1 className="text-[17px] font-semibold tracking-tight text-slate-100">Pizarra Técnica</h1>
      <span className="hidden sm:inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-slate-800 text-slate-300 max-w-[220px]" title={taskName || "Sin tarea cargada"}>
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
        <span className="truncate">{taskName || "Tarea nueva"}</span>
      </span>
      {zoomActive && (
        <button onClick={onExitZoom} className="text-xs px-3 py-1.5 rounded-full bg-emerald-600 text-white font-medium">Salir del zoom</button>
      )}
      <div className="ml-auto flex items-center gap-2">
        {pill && (
          <span className="hidden md:inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full" style={{ background: pill.bg, color: pill.fg }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: pill.dot }} />{pill.text}
          </span>
        )}
        <button onClick={onLibrary} className={ghost}>
          Biblioteca {libCount > 0 && <span className="ml-1 text-[11px] px-1.5 py-0.5 rounded-full bg-slate-800 text-slate-300">{libCount}</span>}
        </button>
        <div className="relative">
          <button onClick={() => toggle("dl")} className={`${ghost} px-2.5`} title="Descargar imagen"><Download /></button>
          {menu === "dl" && (
            <div className="absolute right-0 top-11 w-64 rounded-xl border border-slate-700 bg-slate-900 shadow-xl p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-200">Descargar imagen (PNG)</p>
              <label className="flex items-center gap-2 text-xs text-slate-300 select-none">
                <input type="checkbox" checked={exportIncludeData} onChange={(e) => setExportIncludeData(e.target.checked)} />
                Incluir datos de la zona seleccionada
              </label>
              <button onClick={() => { setMenu(null); onExportPNG(); }} className="w-full px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">Generar imagen</button>
            </div>
          )}
        </div>
        <button onClick={onToggleData} className={`${ghost} ${dataOpen ? "!bg-slate-100 !text-slate-900" : ""}`}>Datos</button>
        <button onClick={onSave} className={`px-4 py-2 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 ${saveOpen ? "ring-2 ring-emerald-300" : ""}`}>Guardar tarea</button>
        <button onClick={onLegend} className={`${ghost} px-2.5`} title="Leyenda y ayuda"><Info /></button>
        <div className="relative">
          <button onClick={() => toggle("user")} className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 text-xs font-bold text-slate-100 flex items-center justify-center" title={userName}>{initials}</button>
          {menu === "user" && (
            <div className="absolute right-0 top-11 w-56 rounded-xl border border-slate-700 bg-slate-900 shadow-xl py-1.5 text-sm">
              <p className="px-3 py-1.5 text-xs text-slate-400">{userName}{isAdmin ? " · administrador" : ""}</p>
              {isAdmin && <button onClick={() => { setMenu(null); onUsers(); }} className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-800">Usuarios y PIN</button>}
              <button onClick={() => { setMenu(null); onSettings(); }} className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-800">Umbrales de recorrido</button>
              <button onClick={() => { setMenu(null); onToggleTheme(); }} className="w-full text-left px-3 py-2 text-slate-200 hover:bg-slate-800">{theme === "light" ? "Tema oscuro" : "Tema claro"}</button>
              <button onClick={() => { setMenu(null); onLogout(); }} className="w-full text-left px-3 py-2 text-rose-400 hover:bg-slate-800">Salir</button>
              <button onClick={() => setMenu(null)} className="hidden"><Close /></button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
