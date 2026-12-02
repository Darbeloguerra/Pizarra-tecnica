import { useState } from "react";
import { CLASS_SINGLE, CLASS_MULTI, normClass } from "../../calc/classification.js";

const F = "Inter, system-ui, sans-serif";
const chip = (on) => ({ minHeight: 36, padding: "0 12px", borderRadius: 999, fontFamily: F, fontSize: 13, cursor: "pointer", border: `1px solid ${on ? "#0B6B45" : "#E2E4DE"}`, background: on ? "#D1FAE5" : "#fff", color: on ? "#065F46" : "#0F172A", fontWeight: on ? 600 : 500 });

// Fase del juego y Estrategia didáctica: obligatorias (una de cada). El resto: opcional, varias por bloque.
export default function ClassificationFields({ value, onChange }) {
  const v = normClass(value);
  const [extra, setExtra] = useState(null);
  const showExtra = extra ?? CLASS_MULTI.some((f) => v[f.key].length > 0);
  const set = (k, x) => onChange({ ...v, [k]: x });
  const toggle = (k, o) => set(k, v[k].includes(o) ? v[k].filter((y) => y !== o) : [...v[k], o]);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {CLASS_SINGLE.map((f) => (
        <div key={f.key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 13, color: "#566070" }}>{f.label} <b style={{ color: "#9F1239" }}>*</b> <span style={{ fontSize: 12 }}>(elige una)</span></span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {f.options.map((o) => <button key={o} type="button" aria-pressed={v[f.key] === o} onClick={() => set(f.key, o)} style={chip(v[f.key] === o)}>{o}</button>)}
          </div>
        </div>
      ))}
      <button type="button" onClick={() => setExtra(!showExtra)} style={{ ...chip(false), width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", borderRadius: 10, minHeight: 40 }}>
        <span>Clasificación adicional (opcional)</span><span>{showExtra ? "▲" : "▼"}</span>
      </button>
      {showExtra && CLASS_MULTI.map((f) => (
        <div key={f.key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 13, color: "#566070" }}>{f.label}</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {f.options.map((o) => <button key={o} type="button" aria-pressed={v[f.key].includes(o)} onClick={() => toggle(f.key, o)} style={chip(v[f.key].includes(o))}>{o}</button>)}
          </div>
        </div>
      ))}
    </div>
  );
}
