import { CLASS_SINGLE, CLASS_MULTI, normClass } from "../../calc/classification.js";

const F = "Inter, system-ui, sans-serif";
const sel = { height: 40, border: "1px solid #D0D5DD", borderRadius: 10, padding: "0 10px", fontFamily: F, fontSize: 14, color: "#0F172A", background: "#fff", width: "100%", boxSizing: "border-box" };

// Campos opcionales de clasificación; ninguno es obligatorio.
export default function ClassificationFields({ value, onChange }) {
  const v = normClass(value);
  const set = (k, x) => onChange({ ...v, [k]: x });
  const toggle = (k, o) => set(k, v[k].includes(o) ? v[k].filter((y) => y !== o) : [...v[k], o]);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {CLASS_SINGLE.map((f) => (
        <label key={f.key} style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, color: "#566070" }}>
          {f.label}
          <select value={v[f.key]} onChange={(e) => set(f.key, e.target.value)} style={sel}>
            <option value="">Sin indicar</option>
            {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
      ))}
      {CLASS_MULTI.map((f) => (
        <div key={f.key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 13, color: "#566070" }}>{f.label}</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {f.options.map((o) => {
              const on = v[f.key].includes(o);
              return (
                <button key={o} type="button" onClick={() => toggle(f.key, o)} aria-pressed={on}
                  style={{ minHeight: 34, padding: "0 12px", borderRadius: 999, fontFamily: F, fontSize: 13, cursor: "pointer", border: `1px solid ${on ? "#0B6B45" : "#E2E4DE"}`, background: on ? "#D1FAE5" : "#fff", color: on ? "#065F46" : "#0F172A", fontWeight: on ? 600 : 500 }}>
                  {o}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
