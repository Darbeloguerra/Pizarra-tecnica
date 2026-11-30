import { MAX_FRAMES } from "../calc/animation.js";

// Barra de fotogramas: elegir, añadir, borrar, reproducir, velocidad y bucle.
const chip = "px-2.5 py-1 rounded-md border text-xs font-semibold";
const on = "bg-emerald-600 border-emerald-500 text-white";
const off = "bg-slate-800 border-slate-700 text-slate-200 hover:border-slate-500";

function roleChanged(frames, i) {
  if (i === 0) return false;
  const prev = new Map((frames[i - 1].players || []).map((p) => [p.id, p.role]));
  return (frames[i].players || []).some((p) => prev.has(p.id) && prev.get(p.id) !== p.role);
}

export default function AnimationBar({ anim, onExportGif }) {
  const { frames, cur, playing, speed, setSpeed, loop, setLoop, goTo, addFrame, removeFrame, play, stop } = anim;
  return (
    <div className="shrink-0 flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-slate-800 bg-slate-900/60">
      <span className="text-xs text-slate-400 mr-1">Fotogramas</span>
      {frames.map((f, i) => (
        <button key={i} onClick={() => goTo(i)} disabled={playing} className={`${chip} ${i === cur ? on : off} ${playing ? "opacity-60" : ""}`}
          title={roleChanged(frames, i) ? "Cambia algún rol respecto al fotograma anterior" : `Fotograma ${i + 1}`}>
          {i + 1}{roleChanged(frames, i) ? " ⇄" : ""}
        </button>
      ))}
      <button onClick={addFrame} disabled={playing || frames.length >= MAX_FRAMES} className={`${chip} ${off} ${frames.length >= MAX_FRAMES ? "opacity-40" : ""}`}
        title="Duplica el fotograma actual a continuación">+ Fotograma</button>
      <button onClick={removeFrame} disabled={playing || frames.length <= 1} className={`${chip} ${off} ${frames.length <= 1 ? "opacity-40" : ""}`}>Borrar</button>
      <div className="w-px h-6 bg-slate-800 mx-1" />
      {playing ? (
        <button onClick={stop} className={`${chip} bg-rose-600 border-rose-500 text-white`}>■ Parar</button>
      ) : (
        <button onClick={play} disabled={frames.length < 2} className={`${chip} ${frames.length < 2 ? off + " opacity-40" : on}`}>▶ Reproducir</button>
      )}
      {[0.5, 1, 2].map((s) => (
        <button key={s} onClick={() => setSpeed(s)} className={`${chip} ${speed === s ? on : off}`}>x{String(s).replace(".", ",")}</button>
      ))}
      <button onClick={onExportGif} disabled={playing || frames.length < 2} className={`${chip} ${off} ${frames.length < 2 ? "opacity-40" : ""}`}
        title="Descarga la animación como GIF (sirve para WhatsApp o correo)">Exportar GIF</button>
      <label className="flex items-center gap-1 text-xs text-slate-300 ml-1">
        <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> Bucle
      </label>
      <span className="text-[11px] text-slate-500 ml-1">
        {playing ? "Edición bloqueada mientras se reproduce." : "Mueve las fichas en cada fotograma. EII y datos se recalculan al reproducir."}
      </span>
    </div>
  );
}
