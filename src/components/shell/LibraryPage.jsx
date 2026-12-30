import { useState } from "react";
import { computeStats } from "../../calc/stats.js";
import { SCALE, VB_W, VB_H, TEAM_COLOR } from "../../calc/constants.js";
import { Modal, dlg, ClassifyDialog } from "./Dialogs.jsx";
import { MultiSelect } from "./ClassificationFields.jsx";
import { CLASS_SINGLE, CLASS_MULTI, classTags } from "../../calc/classification.js";

// Página «Biblioteca de tareas» con el marcado y estilos del boceto (Library.dc.html), conectada a los datos reales.
const Q = {
  fuerza: { label: "Fuerza", chip: "background:#F1F5F9;color:#334155", fill: "#64748B" },
  resistencia: { label: "Resistencia", chip: "background:#FFE4E6;color:#9F1239", fill: "#E11D48" },
  velocidad: { label: "Velocidad", chip: "background:#DBEAFE;color:#1E40AF", fill: "#2563EB" },
  recuperatorio: { label: "Recuperación", chip: "background:#D1FAE5;color:#065F46", fill: "#10B981" },
};
const chipStyle = (s) => Object.fromEntries(s.split(";").filter(Boolean).map((d) => { const [k, v] = d.split(":"); return [k.replace(/-([a-z])/g, (_, c) => c.toUpperCase()), v]; }));
const F = "Inter, system-ui, sans-serif";
const SG = "'Space Grotesk', sans-serif";
const MONO = "'JetBrains Mono', monospace";
const tl = { display: "inline-flex", alignItems: "center", gap: 8, height: 40, padding: "0 14px", border: "1px solid #E2E4DE", borderRadius: 10, background: "#fff", color: "#0F172A", fontSize: 13, fontWeight: 500, textDecoration: "none", fontFamily: F, cursor: "pointer", boxSizing: "border-box" };
const segTab = { height: 42, padding: "0 22px", borderRadius: 10, border: "1.5px solid #E2E4DE", background: "#fff", color: "#0F172A", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: F };
const numIn = { width: 56, height: 36, border: "1px solid #E2E4DE", borderRadius: 8, padding: "0 8px", fontFamily: MONO, fontSize: 13, boxSizing: "border-box" };

const fl = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#566070", fontWeight: 600 };
const sl = { height: 40, border: "1px solid #E2E4DE", borderRadius: 10, padding: "0 8px", fontFamily: "inherit", fontSize: 14, fontWeight: 400, color: "#0F172A", background: "#fff", minWidth: 170 };

function preview(task, thresholds) {
  const d = task.data || {};
  const z = (d.zones || [])[0];
  const players = d.players || [];
  const sx = 202 / VB_W, sy = 128 / VB_H;
  const st = z ? computeStats(z, players, thresholds) : null;
  return {
    zone: z ? { x: 4 + z.x * sx, y: 4 + z.y * sy, w: z.w * sx, h: z.h * sy } : null,
    dots: players.map((p) => ({ x: 4 + p.x * sx, y: 4 + p.y * sy, c: TEAM_COLOR[p.team] || "#E2E8F0" })),
    eii: st && st.eii !== null ? Math.round(st.eii) : "–",
    players: players.length,
    size: z ? `${(z.w / SCALE).toFixed(0)}×${(z.h / SCALE).toFixed(0)}` : "—",
  };
}

export default function LibraryPage({ library, loaded, loadError, error, thresholds, initials, onRetry, onOpen, onRename, onDelete, onClassify, onBack, onNew, pick, backLabel, sessionsCount, onSessions, onHome }) {
  const [query, setQuery] = useState("");
  const [demand, setDemand] = useState("all");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [renaming, setRenaming] = useState(null);
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [classifying, setClassifying] = useState(null);
  const [moreF, setMoreF] = useState(false);
  const [cf, setCf] = useState({ fase: "", estrategia: "", objOf: [], objDef: [], contOf: [], contDef: [] });
  const base = library.filter((t) => (t.name + " " + (t.description || "")).toLowerCase().includes(query.trim().toLowerCase()) && (!min || t.summary.maxTeamPlayers >= Number(min)) && (!max || t.summary.maxTeamPlayers <= Number(max)));
  const nActive = CLASS_MULTI.reduce((n, f) => n + cf[f.key].length, 0);
  const byDemand = demand === "all" ? base : base.filter((t) => t.summary.demands.includes(demand));
  const tasks = byDemand.filter((t) => CLASS_SINGLE.every((f) => !cf[f.key] || t.classification?.[f.key] === cf[f.key]) && CLASS_MULTI.every((f) => cf[f.key].every((o) => (t.classification?.[f.key] || []).includes(o))));
  const keys = ["all", "fuerza", "resistencia", "velocidad", "recuperatorio"];
  return (
    <div style={{ minHeight: "100vh", background: "#F3F4F1", fontFamily: F, color: "#0F172A", display: "flex", flexDirection: "column" }}>
      <header style={{ background: "#fff", borderBottom: "1px solid #E2E4DE", padding: "12px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="#0B6B45" /><rect x="7" y="9" width="22" height="18" rx="2" fill="none" stroke="#fff" strokeWidth="1.8" /><path d="M18 9v18" stroke="#fff" strokeWidth="1.8" /><circle cx="18" cy="18" r="3.5" fill="none" stroke="#fff" strokeWidth="1.8" /></svg>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
            <span style={{ fontFamily: SG, fontWeight: 700, fontSize: 18, letterSpacing: "-0.01em" }}>Pizarra Técnica</span>
            <span style={{ fontSize: 12, color: "#566070" }}>Diseñador de tareas</span>
          </div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          {onHome && !pick && <button type="button" onClick={onHome} style={tl}>Inicio</button>}
          <button type="button" onClick={onBack} style={tl}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>{backLabel || "Volver al editor"}</button>
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#101828", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 600 }} aria-label="Sesión iniciada">{initials}</div>
        </div>
      </header>
      <main style={{ padding: "28px 24px 32px", display: "flex", flexDirection: "column", gap: 20, flex: 1, maxWidth: 1392, width: "100%", boxSizing: "border-box", margin: "0 auto" }}>
        {!pick && onSessions && (
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".14em", color: "#0B6B45", marginRight: 4 }}>BIBLIOTECA</span>
            <button type="button" style={{ ...segTab, background: "#0B6B45", borderColor: "#0B6B45", color: "#fff" }}>Tareas · {library.length}</button>
            <button type="button" onClick={onSessions} style={segTab}>Sesiones · {sessionsCount || 0}</button>
          </div>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {pick ? (
              <>
                <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".14em", color: "#0B6B45" }}>BIBLIOTECA DE TAREAS</span>
                <h1 style={{ margin: 0, fontFamily: SG, fontSize: 32, fontWeight: 700, letterSpacing: "-0.02em" }}>Elige la tarea para {pick.label}</h1>
                <span style={{ fontSize: 14, color: "#566070" }}>Elegir una tarea la coloca en este hueco de la sesión</span>
              </>
            ) : (
              <>
                <h1 style={{ margin: 0, fontFamily: SG, fontSize: 32, fontWeight: 700, letterSpacing: "-0.02em" }}>Biblioteca de tareas</h1>
                <span style={{ fontSize: 14, color: "#566070" }}>{library.length} {library.length === 1 ? "tarea guardada" : "tareas guardadas"} · compartidas con tu cuerpo técnico</span>
              </>
            )}
          </div>
          {!pick && <button type="button" onClick={onNew} style={{ ...tl, marginLeft: "auto", background: "#0B6B45", borderColor: "#0B6B45", color: "#fff", fontWeight: 600, height: 44, padding: "0 18px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Nueva tarea
          </button>}
        </div>
        {error && <div style={{ padding: "10px 14px", borderRadius: 10, background: "#FFE4E6", color: "#9F1239", fontSize: 13 }}>{error}</div>}
        <section aria-label="Filtros" style={{ background: "#fff", border: "1px solid #E2E4DE", borderRadius: 16, padding: 12, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 12 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, height: 40, padding: "0 12px", border: "1px solid #E2E4DE", borderRadius: 10, flex: "1 1 220px", boxSizing: "border-box" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#566070" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre o descripción" aria-label="Buscar tarea por nombre" style={{ border: 0, outline: 0, fontFamily: "inherit", fontSize: 14, width: "100%", background: "transparent", color: "#0F172A" }} />
          </label>
            <label style={fl}>
              Tipo de tarea
              <select value={demand} onChange={(e) => setDemand(e.target.value)} style={sl}>
                <option value="all">Todas</option>
                {keys.filter((k) => k !== "all").map((k) => <option key={k} value={k}>{Q[k].label}</option>)}
              </select>
            </label>
            {CLASS_SINGLE.map((f) => (
              <label key={f.key} style={fl}>
                {f.label}
                <select value={cf[f.key]} onChange={(e) => setCf({ ...cf, [f.key]: e.target.value })} style={sl}>
                  <option value="">Todas</option>
                  {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
            ))}
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#566070", height: 40 }}>
              Jugadores por equipo
              <input type="number" value={min} onChange={(e) => setMin(e.target.value)} placeholder="mín" aria-label="Mínimo de jugadores" style={numIn} />
              <span aria-hidden="true">–</span>
              <input type="number" value={max} onChange={(e) => setMax(e.target.value)} placeholder="máx" aria-label="Máximo de jugadores" style={numIn} />
            </div>
          </div>
          <div>
            <button type="button" aria-expanded={moreF} onClick={() => setMoreF(!moreF)} style={{ ...tl, height: 38 }}>
              Filtros adicionales{nActive ? ` (${nActive})` : ""} <span style={{ color: "#566070" }}>{moreF ? "▲" : "▼"}</span>
            </button>
          </div>
          {moreF && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12, paddingTop: 12, alignItems: "start", borderTop: "1px solid #E2E4DE" }}>
              {CLASS_MULTI.map((f) => <MultiSelect key={f.key} compact label={f.label} options={f.options} value={cf[f.key]} onChange={(x) => setCf({ ...cf, [f.key]: x })} empty="Todos" />)}
            </div>
          )}
        </section>
        {!loaded && !loadError && <p style={{ textAlign: "center", color: "#566070", fontSize: 14 }}>Cargando biblioteca…</p>}
        {loadError && (
          <div style={{ textAlign: "center", fontSize: 14, color: "#566070", display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
            <span style={{ color: "#9F1239", fontWeight: 600 }}>No se pudo cargar la biblioteca desde el servidor.</span>
            <span>No se muestra vacía a propósito: guardar ahora podría borrar tareas que sí existen. Reintenta antes de guardar o borrar nada.</span>
            <button type="button" onClick={onRetry} style={{ ...tl, background: "#0B6B45", borderColor: "#0B6B45", color: "#fff", fontWeight: 600 }}>Reintentar</button>
          </div>
        )}
        {loaded && tasks.length === 0 && <p style={{ textAlign: "center", color: "#566070", fontSize: 14 }}>{library.length === 0 ? "Todavía no has guardado ninguna tarea." : "Ninguna tarea coincide con estos filtros."}</p>}
        <section aria-label="Tareas" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(290px,1fr))", gap: 16 }}>
          {tasks.map((t) => {
            const p = preview(t, thresholds);
            const dm = t.summary.demands[0];
            const qd = dm ? Q[dm] : { label: "Sin demanda", chip: "background:#F3F4F1;color:#566070", fill: "#94A3B8" };
            return (
              <article key={t.id} style={{ background: "#fff", border: "1px solid #E2E4DE", borderRadius: 16, padding: 12, display: "flex", flexDirection: "column", gap: 12 }}>
                <svg viewBox="0 0 210 136" role="img" aria-label="Vista previa de la tarea" style={{ width: "100%", height: "auto", display: "block", borderRadius: 10 }}>
                  <rect width="210" height="136" fill="#2F7F51" />
                  <g fill="#2A7449"><rect x="25" width="21" height="136" /><rect x="67" width="21" height="136" /><rect x="109" width="21" height="136" /><rect x="151" width="21" height="136" /></g>
                  <g fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1"><rect x="4" y="4" width="202" height="128" /><path d="M105 4v128" /><circle cx="105" cy="68" r="18" /><rect x="4" y="27" width="33" height="82" /><rect x="173" y="27" width="33" height="82" /><rect x="4" y="49" width="11" height="38" /><rect x="195" y="49" width="11" height="38" /></g>
                  {p.zone && <rect x={p.zone.x} y={p.zone.y} width={p.zone.w} height={p.zone.h} fill={qd.fill} fillOpacity=".35" stroke="#fff" strokeWidth="1.2" strokeDasharray="4 3" />}
                  {p.dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r="3.4" fill={d.c} stroke="#fff" strokeWidth="1" />)}
                </svg>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                    {renaming === t.id ? (
                      <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { onRename(t.id, draft); setRenaming(null); } if (e.key === "Escape") setRenaming(null); }} style={{ ...dlg.input, height: 34, fontFamily: SG, fontSize: 16, fontWeight: 600 }} />
                    ) : (
                      <h2 style={{ margin: 0, fontFamily: SG, fontSize: 17, fontWeight: 600, lineHeight: 1.25 }}>{t.name}</h2>
                    )}
                    <span style={{ marginLeft: "auto", fontSize: 12, color: "#566070", whiteSpace: "nowrap", paddingTop: 3 }}>{new Date(t.savedAt).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontSize: 12 }}>
                    <span style={{ padding: "4px 10px", borderRadius: 999, fontWeight: 600, ...chipStyle(qd.chip) }}>{qd.label}</span>
                    <span style={{ color: "#566070", fontFamily: MONO }}>{p.size} m · {p.players} jug. · EII {p.eii}</span>
                  </div>
                  {t.description && <p style={{ margin: 0, fontSize: 13, color: "#566070", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", whiteSpace: "pre-wrap" }}>{t.description}</p>}
                  {classTags(t.classification).length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {classTags(t.classification).map((g, gi) => <span key={g + gi} style={{ padding: "2px 8px", borderRadius: 999, background: "#F3F4F1", color: "#566070", fontSize: 11 }}>{g}</span>)}
                    </div>
                  )}
                </div>
                {pick ? (() => {
                  const at = (pick.current || []).indexOf(t.id), cur = at === pick.slot, used = at >= 0 && !cur;
                  return (
                    <button type="button" onClick={() => pick.onPick(t)} style={{ height: 38, borderRadius: 10, border: cur || used ? "1.5px solid #0B6B45" : "none", background: cur || used ? "#fff" : "#0B6B45", color: cur || used ? "#0B6B45" : "#fff", fontWeight: 800, fontSize: 12, fontFamily: "inherit", cursor: "pointer" }}>
                      {cur ? "✓ Es la actual" : used ? `En T${at + 1} · intercambiar` : "Elegir esta tarea"}
                    </button>
                  );
                })() : (
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
                  <button type="button" onClick={() => onOpen(t)} style={{ ...tl, flex: 1, justifyContent: "center", height: 38, background: "#101828", borderColor: "#101828", color: "#fff", fontWeight: 600 }}>Abrir tarea</button>
                  <button type="button" aria-label="Renombrar" onClick={() => { if (renaming === t.id) { onRename(t.id, draft); setRenaming(null); } else { setRenaming(t.id); setDraft(t.name); } }} style={{ ...tl, width: 38, height: 38, padding: 0, justifyContent: "center" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>
                  </button>
                  <button type="button" aria-label="Editar descripción y clasificación" title="Descripción y clasificación" onClick={() => setClassifying(t)} style={{ ...tl, width: 38, height: 38, padding: 0, justifyContent: "center" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12l-8 8-9-9V3h8z" /><circle cx="7.5" cy="7.5" r="1" /></svg>
                  </button>
                  <button type="button" aria-label="Eliminar" onClick={() => setConfirm(t)} style={{ ...tl, width: 38, height: 38, padding: 0, justifyContent: "center", color: "#9F1239" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
                  </button>
                </div>
                )}
              </article>
            );
          })}
        </section>
      </main>
      {classifying && <ClassifyDialog task={classifying} onClose={() => setClassifying(null)} onSave={async (id, c, d, x) => { if (await onClassify(id, c, d, x)) setClassifying(null); }} />}
      {confirm && (
        <Modal title="Eliminar tarea" onClose={() => setConfirm(null)} width={380}>
          <span style={{ fontSize: 14, color: "#566070" }}>«{confirm.name}» se eliminará de la biblioteca compartida. No se puede deshacer.</span>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button type="button" onClick={() => setConfirm(null)} style={dlg.btn}>Cancelar</button>
            <button type="button" onClick={() => { onDelete(confirm.id); setConfirm(null); }} style={{ ...dlg.btn, background: "#9F1239", borderColor: "#9F1239", color: "#fff", fontWeight: 600 }}>Eliminar</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
