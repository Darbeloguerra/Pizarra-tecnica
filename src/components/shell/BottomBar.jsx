import { Play } from "./icons.jsx";

// Barra inferior: vista del campo, rejilla, leyenda y animación.
const VIEWS = [["full", "Completo"], ["half", "½ campo"], ["zone", "Zona"], ["blank", "Solo césped"]];

export default function BottomBar({ view, onView, canZone, legendOpen, onLegend, animOn, onAnim }) {
  return (
    <footer className="shrink-0 h-14 border-t border-slate-800 bg-slate-900 px-4 flex items-center gap-4">
      <div className="inline-flex p-1 rounded-xl bg-slate-800 gap-0.5">
        {VIEWS.map(([k, label]) => (
          <button key={k} onClick={() => onView(k)} disabled={k === "zone" && !canZone}
            title={k === "zone" && !canZone ? "Selecciona una zona para ampliarla" : undefined}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${view === k ? "bg-slate-900 text-slate-100 shadow" : "text-slate-400 hover:text-slate-200"} ${k === "zone" && !canZone ? "opacity-40" : ""}`}>
            {label}
          </button>
        ))}
      </div>
      <span className="text-xs text-slate-400">Rejilla de 0,5 m</span>
      <div className="ml-auto flex items-center gap-2">
        <button onClick={onLegend} className={`px-3 py-2 rounded-xl border text-sm font-medium bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-200 ${legendOpen ? "ring-2 ring-slate-400" : ""}`}>Leyenda</button>
        <button onClick={onAnim} className={`px-4 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 ${animOn ? "bg-emerald-600 border-emerald-600 text-white" : "bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-200"}`}>
          <Play /> Animación
        </button>
      </div>
    </footer>
  );
}
