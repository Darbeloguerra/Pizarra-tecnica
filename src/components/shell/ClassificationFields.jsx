import { useState } from "react";
import { CLASS_SINGLE, CLASS_MULTI, normClass } from "../../calc/classification.js";

const F = "Inter, system-ui, sans-serif";
const sel = { height: 44, border: "1px solid #D0D5DD", borderRadius: 10, padding: "0 10px", fontFamily: F, fontSize: 15, color: "#0F172A", background: "#fff", width: "100%", boxSizing: "border-box" };
const chip = (on) => ({ minHeight: 38, padding: "0 14px", borderRadius: 999, fontFamily: F, fontSize: 14, cursor: "pointer", border: `1px solid ${on ? "#0B6B45" : "#E2E4DE"}`, background: on ? "#D1FAE5" : "#fff", color: on ? "#065F46" : "#0F172A", fontWeight: on ? 600 : 500 });

// Todo en desplegables. Fase y estrategia: obligatorias (una). Bloques adicionales: opcionales, se marcan los que se quiera.
export default function ClassificationFields({ value, onChange }) {
  const v = normClass(value);
  const [open, setOpen] = useState({});
  const set = (k, x) => onChange({ ...v, [k]: x });
  const toggle = (k, o) => set(k, v[k].includes(o) ? v[k].filter((y) => y !== o) : [...v[k], o]);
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
      <span style={{ fontSize: 12, color: "#566070", marginTop: 4 }}>Clasificación adicional (opcional)</span>
      {CLASS_MULTI.map((f) => {
        const isOpen = !!open[f.key], n = v[f.key].length;
        return (
          <div key={f.key} style={{ border: "1px solid #E2E4DE", borderRadius: 10, overflow: "hidden" }}>
            <button type="button" aria-expanded={isOpen} onClick={() => setOpen({ ...open, [f.key]: !isOpen })} style={{ width: "100%", minHeight: 44, padding: "0 12px", display: "flex", alignItems: "center", justifyContent: "space-between", background: n ? "#F0FDF4" : "#fff", border: 0, fontFamily: F, fontSize: 14, fontWeight: 600, color: "#0F172A", cursor: "pointer" }}>
              <span>{f.label}{n ? ` (${n})` : ""}</span><span style={{ color: "#566070" }}>{isOpen ? "▲" : "▼"}</span>
            </button>
            {isOpen && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: 12, borderTop: "1px solid #E2E4DE" }}>
                {f.options.map((o) => <button key={o} type="button" aria-pressed={v[f.key].includes(o)} onClick={() => toggle(f.key, o)} style={chip(v[f.key].includes(o))}>{o}</button>)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
