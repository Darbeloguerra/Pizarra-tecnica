import { useState } from "react";
import ClassificationFields from "./ClassificationFields.jsx";
import { cleanClass, classComplete } from "../../calc/classification.js";
// Diálogos con el estilo claro del boceto (tarjeta blanca, borde #E2E4DE, acento #0B6B45).
const F = "Inter, system-ui, sans-serif";
const btn = { height: 40, padding: "0 16px", border: "1px solid #E2E4DE", borderRadius: 10, background: "#fff", color: "#0F172A", fontSize: 13, fontWeight: 500, fontFamily: F, cursor: "pointer", boxSizing: "border-box" };
const btnMain = { ...btn, background: "#0B6B45", borderColor: "#0B6B45", color: "#fff", fontWeight: 600 };
const btnDark = { ...btn, background: "#101828", borderColor: "#101828", color: "#fff", fontWeight: 600 };
const input = { height: 40, border: "1px solid #D0D5DD", borderRadius: 10, padding: "0 12px", fontFamily: F, fontSize: 14, color: "#0F172A", boxSizing: "border-box", width: "100%", background: "#fff" };
const num = { height: 36, width: 70, border: "1px solid #D0D5DD", borderRadius: 8, padding: "0 8px", fontFamily: "'JetBrains Mono', monospace", fontSize: 13, boxSizing: "border-box" };
export const dlg = { btn, btnMain, btnDark, input };

export function Modal({ title, onClose, children, width = 420, dismissable = true }) {
  return (
    <div
      onClick={dismissable ? onClose : undefined}
      style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(15,23,42,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, fontFamily: F, color: "#0F172A" }}
    >
      <div
        role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}
        style={{ background: "#fff", border: "1px solid #E2E4DE", borderRadius: 16, boxShadow: "0 14px 40px rgba(15,23,42,.22)", padding: 20, width: `min(${width}px, 100%)`, maxHeight: "92vh", overflow: "auto", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 14 }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <h3 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: 18, fontWeight: 600, flex: 1 }}>{title}</h3>
          {onClose && dismissable && <button type="button" aria-label="Cerrar" onClick={onClose} style={{ ...btn, width: 36, height: 36, padding: 0 }}>✕</button>}
        </div>
        {children}
      </div>
    </div>
  );
}

export const EXTRA_FIELDS = [["norms", "Normas"], ["cues", "Consignas"], ["important", "Importante"], ["variant", "Variante"]];
export const cleanExtras = (x) => { const o = {}; EXTRA_FIELDS.forEach(([k]) => { const v = ((x && x[k]) || "").trim(); if (v) o[k] = v; }); return Object.keys(o).length ? o : null; };
// Apartados opcionales de la descripción: normas, consignas, importante y variante. Salen en la hoja de sesión solo si se rellenan.
function ExtraFields({ value, onChange }) {
  const v = value || {};
  const filled = EXTRA_FIELDS.some(([k]) => (v[k] || "").trim());
  return (
    <details open={filled} style={{ border: "1px solid #E2E4DE", borderRadius: 12, padding: "8px 12px" }}>
      <summary style={{ fontSize: 14, color: "#0F172A", cursor: "pointer", minHeight: 36, display: "flex", alignItems: "center" }}>Normas, consignas, importante, variante (opcional)</summary>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 8 }}>
        {EXTRA_FIELDS.map(([k, label]) => (
          <label key={k} style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, color: "#566070" }}>
            {label}
            <textarea value={v[k] || ""} onChange={(e) => onChange({ ...v, [k]: e.target.value })} rows={2} style={{ ...input, height: "auto", padding: 12, resize: "vertical", lineHeight: 1.4 }} />
          </label>
        ))}
      </div>
    </details>
  );
}

export function SaveDialog({ loadedTask, name, setName, classification, setClassification, description, setDescription, extras, setExtras, busy, error, onSave, onOverwrite, onClose }) {
  const [miss, setMiss] = useState(false);
  const guard = (fn) => () => { if (!classComplete(classification)) { setMiss(true); return; } setMiss(false); fn(); };
  return (
    <Modal title="Guardar tarea" onClose={onClose}>
      {loadedTask && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 12, borderRadius: 12, background: "#F3F4F1" }}>
          <span style={{ fontSize: 13, color: "#566070" }}>Estás editando «{loadedTask.name}»</span>
          <button type="button" disabled={busy} onClick={guard(onOverwrite)} style={{ ...btnMain, opacity: busy ? 0.6 : 1 }}>{busy ? "Guardando…" : "Sobrescribir cambios"}</button>
        </div>
      )}
      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "#566070" }}>
        {loadedTask ? "O guardar como nueva" : "Nombre de la tarea"}
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") guard(onSave)(); }} placeholder={`Tarea ${new Date().toLocaleDateString("es-ES")}`} style={input} />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, color: "#566070" }}>
        Descripción (opcional)
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Objetivo, normas, variantes…" style={{ ...input, height: "auto", padding: 12, resize: "vertical", lineHeight: 1.4 }} />
      </label>
      <ExtraFields value={extras} onChange={setExtras} />
      <ClassificationFields value={classification} onChange={setClassification} />
      {miss && <span style={{ fontSize: 12, color: "#9F1239" }}>Elige la fase del juego y la estrategia didáctica para guardar.</span>}
      {error && <span style={{ fontSize: 12, color: "#9F1239" }}>{error}</span>}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="button" onClick={onClose} style={btn}>Cancelar</button>
        <button type="button" disabled={busy} onClick={guard(onSave)} style={{ ...(loadedTask ? btnDark : btnMain), opacity: busy ? 0.6 : 1 }}>{busy ? "Guardando…" : loadedTask ? "Guardar como nueva" : "Guardar"}</button>
      </div>
    </Modal>
  );
}

export function NewTaskDialog({ loadedTask, onSaveFirst, onNew, onClose }) {
  return (
    <Modal title="Nueva tarea" onClose={onClose} width={420}>
      <span style={{ fontSize: 14, color: "#566070", lineHeight: 1.5 }}>
        Se vacía la pizarra para empezar una tarea nueva.
        {loadedTask ? ` «${loadedTask.name}» sigue guardada tal cual está en la biblioteca; solo se pierden los cambios que no hayas guardado.` : " Lo que no hayas guardado se perderá."}
      </span>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <button type="button" onClick={onClose} style={btn}>Cancelar</button>
        <button type="button" onClick={onSaveFirst} style={btn}>Guardar primero</button>
        <button type="button" onClick={onNew} style={btnMain}>Nueva tarea</button>
      </div>
    </Modal>
  );
}

export function CloseTabDialog({ name, onCancel, onClose }) {
  return (
    <Modal title="Cerrar pestaña" onClose={onCancel} width={420}>
      <span style={{ fontSize: 14, color: "#566070", lineHeight: 1.5 }}>«{name}» tiene cambios sin guardar. Si la cierras ahora se perderán. Para conservarlos, cancela, guarda la tarea y ciérrala después.</span>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="button" onClick={onCancel} style={btn}>Cancelar</button>
        <button type="button" onClick={onClose} style={{ ...btn, background: "#9F1239", borderColor: "#9F1239", color: "#fff", fontWeight: 600 }}>Cerrar sin guardar</button>
      </div>
    </Modal>
  );
}

export function TextDialog({ value, setValue, onOk, onClose }) {
  return (
    <Modal title="Texto" onClose={onClose} width={380}>
      <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onOk(); }} style={input} />
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="button" onClick={onClose} style={btn}>Cancelar</button>
        <button type="button" onClick={onOk} style={btnMain}>Aceptar</button>
      </div>
    </Modal>
  );
}

export function PosDialog({ positions, current, onPick, onClose }) {
  return (
    <Modal title="Posición de la ficha" onClose={onClose} width={400}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {positions.map((pp) => (
          <button key={pp} type="button" onClick={() => onPick(pp)} style={{ ...btn, fontFamily: "'JetBrains Mono', monospace", ...(current === pp ? { background: "#101828", color: "#fff", borderColor: "#101828" } : {}) }}>{pp}</button>
        ))}
        <button type="button" onClick={() => onPick("")} style={btn}>Sin posición</button>
      </div>
    </Modal>
  );
}

export function SettingsDialog({ thresholds, setThresholds, onClose }) {
  const row = (label, key) => (
    <label key={key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, fontSize: 14 }}>
      {label}
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#566070", fontSize: 13 }}>
        ≥ <input type="number" value={thresholds[key]} onChange={(e) => setThresholds((t) => ({ ...t, [key]: Number(e.target.value) }))} style={num} /> m
      </span>
    </label>
  );
  return (
    <Modal title="Umbrales de velocidad" onClose={onClose} width={400}>
      <span style={{ fontSize: 13, color: "#566070" }}>Recorrido lineal mínimo (lado corto de la zona) para activar cada variable.</span>
      {row("HSR", "minDistHSR")}
      {row("Sprint", "minDistSprint")}
      {row("Velocidad máxima", "minDistVelMax")}
      <div style={{ display: "flex", justifyContent: "flex-end" }}><button type="button" onClick={onClose} style={btnMain}>Listo</button></div>
    </Modal>
  );
}

export function PngDialog({ url, onClose }) {
  const ok = url !== "loading" && url !== "error";
  return (
    <Modal title={url === "loading" ? "Generando imagen…" : url === "error" ? "No se pudo generar" : "Vista previa PNG"} onClose={onClose} width={760}>
      {url === "loading" && <span style={{ fontSize: 14, color: "#566070" }}>Un momento…</span>}
      {url === "error" && <span style={{ fontSize: 14, color: "#9F1239" }}>No se pudo generar la imagen. Prueba de nuevo.</span>}
      {ok && (
        <>
          <img src={url} alt="Vista previa de la tarea" style={{ width: "100%", maxHeight: "62vh", objectFit: "contain", borderRadius: 10, background: "#E9ECE6" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <a href={url} download={`tarea-eii-${Date.now()}.png`} style={{ ...btnMain, display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Descargar PNG</a>
            <span style={{ fontSize: 12, color: "#566070" }}>Si no descarga solo, mantén pulsada la imagen y elige «Guardar imagen».</span>
          </div>
        </>
      )}
    </Modal>
  );
}

export function GifDialog({ g, onClose }) {
  const busy = "progress" in g;
  const title = busy ? `Generando GIF… ${Math.round(g.progress * 100)}%` : g.error ? "No se pudo generar el GIF" : g.video ? `Vídeo · ${(g.size / 1048576).toFixed(1)} MB` : `Animación GIF · ${(g.size / 1048576).toFixed(1)} MB`;
  return (
    <Modal title={title} onClose={onClose} width={760} dismissable={!busy}>
      {busy && <div style={{ height: 8, borderRadius: 4, background: "#EEF0EB" }}><div style={{ height: 8, borderRadius: 4, background: "#0B6B45", width: `${Math.round(g.progress * 100)}%` }} /></div>}
      {g.url && !g.video && (
        <>
          <img src={g.url} alt="Animación" style={{ width: "100%", maxHeight: "60vh", objectFit: "contain", borderRadius: 10, background: "#E9ECE6" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <a href={g.url} download="animacion.gif" style={{ ...btnMain, display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Descargar GIF</a>
            <span style={{ fontSize: 12, color: "#566070" }}>También puedes mantener pulsada la imagen para guardarla o compartirla.</span>
          </div>
        </>
      )}
      {g.url && g.video && (
        <>
          <video src={g.url} controls loop playsInline style={{ width: "100%", maxHeight: "60vh", borderRadius: 10, background: "#101828" }} />
          <a href={g.url} download={g.ext ? `animacion.${g.ext}` : "animacion.webm"} style={{ ...btnMain, display: "inline-flex", alignItems: "center", textDecoration: "none", alignSelf: "flex-start" }}>Descargar vídeo</a>
        </>
      )}
      {g.error && <span style={{ fontSize: 14, color: "#566070" }}>{g.message || "Inténtalo de nuevo. Si falla otra vez, prueba con menos fotogramas."}</span>}
    </Modal>
  );
}

export function RoleDialog({ next, teamLabel, onApply }) {
  return (
    <Modal title={`Cambiar a ${next}`} onClose={() => onApply(null)} width={340}>
      <span style={{ fontSize: 13, color: "#566070" }}>Se aplica desde este fotograma en adelante.</span>
      <button type="button" onClick={() => onApply("one")} style={btnMain}>Solo este jugador</button>
      <button type="button" onClick={() => onApply("team")} style={btnDark}>Todo el equipo {teamLabel}</button>
      <button type="button" onClick={() => onApply(null)} style={btn}>Cancelar</button>
    </Modal>
  );
}

export function ClassifyDialog({ task, onSave, onClose }) {
  const [c, setC] = useState(task.classification || null);
  const [d, setD] = useState(task.description || "");
  const [ex, setEx] = useState(task.extras || {});
  const [miss, setMiss] = useState(false);
  return (
    <Modal title={`Editar «${task.name}»`} onClose={onClose} width={520}>
      <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, color: "#566070" }}>
        Descripción (opcional)
        <textarea value={d} onChange={(e) => setD(e.target.value)} rows={3} placeholder="Objetivo, normas, variantes…" style={{ ...input, height: "auto", padding: 12, resize: "vertical", lineHeight: 1.4 }} />
      </label>
      <ExtraFields value={ex} onChange={setEx} />
      <ClassificationFields value={c} onChange={setC} />
      {miss && <span style={{ fontSize: 12, color: "#9F1239" }}>Elige la fase del juego y la estrategia didáctica.</span>}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="button" onClick={onClose} style={btn}>Cancelar</button>
        <button type="button" onClick={() => { if (!classComplete(c)) { setMiss(true); return; } onSave(task.id, cleanClass(c), d.trim(), cleanExtras(ex)); }} style={btnMain}>Guardar cambios</button>
      </div>
    </Modal>
  );
}
