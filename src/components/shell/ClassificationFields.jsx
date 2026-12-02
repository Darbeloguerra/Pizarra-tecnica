import { useState } from "react";
import { CLASS_SINGLE, CLASS_MULTI, normClass } from "../../calc/classification.js";

const F = "Inter, system-ui, sans-serif";
const sel = { height: 44, border: "1px solid #D0D5DD", borderRadius: 10, padding: "0 10px", fontFamily: F, fontSize: 15, color: "#0F172A", background: "#fff", width: "100%", boxSizing: "border-box" };
const _chip = (on) => ({ minHeight: 38, padding: "0 14px", borderRadius: 999, fontFamily: F, fontSize: 14, cursor: "pointer", border: `1px solid ${on ? "#0B6B45" : "#E2E4DE"}`, background: on ? "#D1FAE5" : "#fff", color: on ? "#065F46" : "#0F172A", fontWeight: on ? 600 : 500 });


// Desplegable con lista de casillas: se pueden marcar varias opciones y la lista se mantiene abierta.
export function MultiSelect({ label, options, value, onChange, empty = "Seleccionar…", compact = false }) {
  const [isOpen, setOpen] = useState(false);
  const toggle = (o) => onChange(value.includes(o) ? value.filter((y) => y !== o) : [...value, o]);
  const box = compact ? { ...sel, height: 40, fontSize: 14 } : sel;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <span style={{ fontSize: 13, color: "#566070" }}>{label}</span>
      <button type="button" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)} style={{ ...box, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, textAlign: "left", cursor: "pointer", color: value.length ? "#0F172A" : "#566070" }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value.length ? value.join(", ") : empty}</span>
        <span style={{ color: "#0F172A", fontSize: 12 }}>⌃⌄</span>
      </button>
      {isOpen && (
        <div role="listbox" aria-multiselectable="true" style={{ border: "1px solid #D0D5DD", borderRadius: 10, overflow: "hidden", background: "#fff" }}>
          {options.map((o, i) => {
            const on = value.includes(o);
            return (
              <div key={o} role="option" aria-selected={on} onClick={() => toggle(o)} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 46, padding: "0 14px", cursor: "pointer", fontFamily: F, fontSize: 15, borderTop: i ? "1px solid #F1F2EE" : 0, background: on ? "#F0FDF4" : "#fff", color: "#0F172A" }}>
                <span style={{ width: 22, height: 22, borderRadius: 6, border: `2px solid ${on ? "#0B6B45" : "#B8BEC8"}`, background: on ? "#0B6B45" : "#fff", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 14, flex: "none" }}>{on ? "✓" : ""}</span>
                {o}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Todo en desplegables. Fase y estrategia: obligatorias (una). Bloques adicionales: opcionales, se marcan los que se quiera.
export default function ClassificationFields({ value, onChange }) {
  const v = normClass(value);
  const set = (k, x) => onChange({ ...v, [k]: x });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {CLASS_SINGLE.map((f) => (
        <label key={f.key} style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, color: "#566070" }}>
          <span>{f.label} <b style={{ color: "#9F1239" }}>*</b></span>
          <select value={v[f.key]} onChange={(e) => set(f.key, e.target.value)} style={sel}>
            <option value="">Elige una opción…</option>
            {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
      ))}
      <span style={{ fontSize: 12, color: "#566070", marginTop: 4 }}>Clasificación adicional (opcional, puedes marcar varias)</span>
      {CLASS_MULTI.map((f) => <MultiSelect key={f.key} label={f.label} options={f.options} value={v[f.key]} onChange={(x) => set(f.key, x)} />)}
    </div>
  );
}
