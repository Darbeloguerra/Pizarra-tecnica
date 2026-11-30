// Barra lateral izquierda: acceso a Seleccionar y a los paneles flotantes, y Reiniciar.
function RailBtn({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick}
      className={`w-[84px] flex flex-col items-center justify-center gap-1.5 py-2.5 rounded-2xl text-[11px] font-medium transition ${active ? "bg-slate-100 text-slate-900 shadow-md" : "text-slate-300 hover:bg-slate-800"}`}>
      {icon}
      {label}
    </button>
  );
}

export default function SideRail({ items, onReset, resetIcon }) {
  return (
    <nav className="shrink-0 w-24 border-r border-slate-800 bg-slate-900 flex flex-col items-center py-3 gap-1.5 z-30 overflow-y-auto">
      {items.map((it) => <RailBtn key={it.key} active={it.active} onClick={it.onClick} icon={it.icon} label={it.label} />)}
      <div className="mt-auto w-14 border-t border-slate-800 pt-2 flex justify-center">
        <RailBtn onClick={onReset} icon={resetIcon} label="Reiniciar" />
      </div>
    </nav>
  );
}
