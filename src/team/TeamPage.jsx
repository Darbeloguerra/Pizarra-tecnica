import { useEffect, useRef, useState } from "react";
import { LINES, STATES, abbrOf, emptyTeam, nextPid, teamComplete } from "./teamStore.js";

// Módulo "Crea tu equipo": datos del club, escudo, colores y plantilla. La hoja de sesión lee de aquí.
const F = "Inter, system-ui, sans-serif";
const SG = "'Space Grotesk', sans-serif";
const G = "#0B6B45";
const tl = { display: "inline-flex", alignItems: "center", gap: 8, height: 40, padding: "0 14px", border: "1px solid #E2E4DE", borderRadius: 10, background: "#fff", color: "#0F172A", fontSize: 13, fontWeight: 500, fontFamily: F, cursor: "pointer", boxSizing: "border-box" };
const card = { background: "#fff", border: "1px solid #E2E4DE", borderRadius: 16, padding: 16, display: "flex", flexDirection: "column", gap: 12 };
const lab = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#566070", fontWeight: 600, flex: "1 1 200px", minWidth: 0 };
const inp = { height: 40, border: "1px solid #E2E4DE", borderRadius: 10, padding: "0 10px", fontFamily: "inherit", fontSize: 14, fontWeight: 400, color: "#0F172A", background: "#fff", boxSizing: "border-box", width: "100%" };
const h2 = { margin: 0, fontFamily: SG, fontSize: 18, fontWeight: 600 };
const SWATCHES = ["#0B6B45", "#14231B", "#1D4ED8", "#DC2626", "#EAB308", "#F97316", "#7C3AED", "#0EA5E9", "#111827", "#FFFFFF"];

// Reduce el escudo a 256 px como máximo para que ocupe poco al guardarlo.
function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("No se pudo leer la imagen."));
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error("Ese archivo no es una imagen válida."));
      im.onload = () => {
        const k = Math.min(1, 256 / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/png"));
      };
      im.src = String(fr.result);
    };
    fr.readAsDataURL(file);
  });
}

export default function TeamPage({ state, onChange, onDeleteTeam, onBack, initials, needed }) {
  const [editId, setEditId] = useState(state.activeId || (state.teams[0] && state.teams[0].id) || null);
  const [confirmDel, setConfirmDel] = useState(false);
  // Sin equipos: se crea uno vacío para empezar a rellenarlo.
  useEffect(() => {
    if (!state.teams.length) { const t = emptyTeam(); onChange({ teams: [t], activeId: t.id }); setEditId(t.id); }
  }, [state.teams.length]);
  const team = state.teams.find((t) => t.id === editId) || state.teams[0] || emptyTeam("tmp");
  const setTeam = (t) => onChange({ ...state, teams: state.teams.map((x) => (x.id === t.id ? t : x)) });
  const isActive = state.activeId === team.id;
  const newTeam = () => { const t = emptyTeam(); onChange({ teams: [...state.teams, t], activeId: state.activeId || t.id }); setEditId(t.id); setConfirmDel(false); };
  const useTeam = () => onChange({ ...state, activeId: team.id });
  const del = () => {
    if (!confirmDel) return setConfirmDel(true);
    const rest = state.teams.filter((t) => t.id !== team.id);
    onDeleteTeam(team.id);
    onChange({ teams: rest, activeId: state.activeId === team.id ? (rest[0] ? rest[0].id : null) : state.activeId });
    setEditId(rest[0] ? rest[0].id : null); setConfirmDel(false);
  };
  const fileRef = useRef(null);
  const [msg, setMsg] = useState("");
  const [nn, setNn] = useState("");
  const [nl, setNl] = useState("CT");
  const set = (patch) => setTeam({ ...team, ...patch });
  const addPlayer = () => {
    const name = nn.trim();
    if (!name) return setMsg("Escribe el nombre del jugador.");
    set({ players: [...team.players, { d: nextPid(team.players), name, line: nl }] });
    setNn(""); setMsg("");
  };
  const editPlayer = (i, patch) => {
    setMsg("");
    set({ players: team.players.map((p, k) => (k === i ? { ...p, ...patch } : p)) });
  };
  const onCrest = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try { set({ crest: await shrinkImage(f) }); setMsg(""); } catch (err) { setMsg(err.message); }
  };
  const ok = teamComplete(state.teams.find((t) => t.id === state.activeId));
  const abbr = abbrOf(team);
  if (!state.teams.length) return null;
  return (
    <div style={{ minHeight: "100vh", background: "#F3F4F1", fontFamily: F, color: "#0F172A", display: "flex", flexDirection: "column" }}>
      <header style={{ background: "#fff", borderBottom: "1px solid #E2E4DE", padding: "12px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
          <span style={{ fontFamily: SG, fontWeight: 700, fontSize: 18 }}>Pizarra Técnica</span>
          <span style={{ fontSize: 12, color: "#566070" }}>Crea tu equipo</span>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" onClick={onBack} style={tl}>← {needed && !ok ? "Cancelar" : "Volver"}</button>
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#101828", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 600 }}>{initials}</div>
        </div>
      </header>
      <main style={{ padding: "28px 24px 40px", display: "flex", flexDirection: "column", gap: 16, maxWidth: 1100, width: "100%", boxSizing: "border-box", margin: "0 auto" }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: SG, fontSize: 32, fontWeight: 700, letterSpacing: "-0.02em" }}>Crea tu equipo</h1>
          <span style={{ fontSize: 14, color: "#566070" }}>Cada equipo tiene su propio escudo, colores y plantilla. El equipo activo es el que usan las sesiones.</span>
        </div>
        <section style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          {state.teams.map((t) => {
            const on = t.id === team.id;
            return (
              <button key={t.id} type="button" onClick={() => { setEditId(t.id); setConfirmDel(false); }} style={{ ...tl, height: 52, borderColor: on ? G : "#E2E4DE", borderWidth: 1.5, background: on ? "#E4F2EA" : "#fff", fontWeight: 700 }}>
                <span style={{ width: 32, height: 32, borderRadius: "50%", border: "2px solid " + t.color1, color: t.color2, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, background: "#fff", flex: "none" }}>
                  {t.crest ? <img src={t.crest} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : abbrOf(t) || "?"}
                </span>
                <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", lineHeight: 1.2 }}>
                  <span>{t.name || "Equipo sin nombre"}</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: t.id === state.activeId ? G : "#566070" }}>{t.id === state.activeId ? "● Equipo activo" : t.players.length + " jug."}</span>
                </span>
              </button>
            );
          })}
          <button type="button" onClick={newTeam} style={{ ...tl, height: 52, borderStyle: "dashed", color: G, fontWeight: 700 }}>＋ Nuevo equipo</button>
        </section>
        {needed && !ok && <div style={{ padding: "10px 14px", borderRadius: 10, background: "#FEF3C7", color: "#92400E", fontSize: 13, fontWeight: 600 }}>Para usar la hoja de sesión hace falta el nombre del club y al menos un jugador.</div>}
        {msg && <div style={{ padding: "10px 14px", borderRadius: 10, background: "#FFE4E6", color: "#9F1239", fontSize: 13 }}>{msg}</div>}

        <section style={card}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <h2 style={h2}>Club</h2>
            <span style={{ flex: 1 }} />
            {!isActive && <button type="button" onClick={useTeam} style={{ ...tl, background: G, borderColor: G, color: "#fff", fontWeight: 600 }}>Usar este equipo</button>}
            {isActive && <span style={{ fontSize: 12, fontWeight: 800, color: G }}>● EQUIPO ACTIVO</span>}
            <button type="button" onClick={del} style={{ ...tl, color: "#9F1239" }}>{confirmDel ? "Confirmar: se borran también sus sesiones" : "Eliminar equipo"}</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <label style={lab}>Nombre del club *<input style={inp} value={team.name} onChange={(e) => set({ name: e.target.value })} placeholder="Nombre del club" /></label>
            <label style={{ ...lab, flex: "0 1 140px" }}>Siglas<input style={inp} value={team.abbr} maxLength={5} onChange={(e) => set({ abbr: e.target.value })} placeholder={abbr || "Automáticas"} /></label>
            <label style={lab}>Categoría y competición<input style={inp} value={team.cat} onChange={(e) => set({ cat: e.target.value })} placeholder="Juvenil · División de Honor" /></label>
            <label style={lab}>Hora y lugar habituales<input style={inp} value={team.when} onChange={(e) => set({ when: e.target.value })} placeholder="18:30 · Campo anexo" /></label>
          </div>
        </section>

        <section style={card}>
          <h2 style={h2}>Escudo y colores</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "flex-start" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 84, height: 84, borderRadius: "50%", border: "3px solid " + team.color1, color: team.color2, background: "#fff", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 20, flex: "none" }}>
                {team.crest ? <img src={team.crest} alt="Escudo" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : abbr || "?"}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input ref={fileRef} type="file" accept="image/*" onChange={onCrest} style={{ display: "none" }} />
                <button type="button" onClick={() => fileRef.current && fileRef.current.click()} style={tl}>{team.crest ? "Cambiar escudo" : "Subir escudo"}</button>
                {team.crest && <button type="button" onClick={() => set({ crest: "" })} style={{ ...tl, color: "#9F1239" }}>Quitar escudo</button>}
              </div>
            </div>
            {[["color1", "Color principal (escudo y hoja de sesión)"], ["color2", "Color secundario"]].map(([k, l]) => (
              <div key={k} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 12, color: "#566070", fontWeight: 600 }}>{l}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", maxWidth: 300 }}>
                  <input type="color" value={team[k]} onChange={(e) => set({ [k]: e.target.value })} aria-label={l} style={{ width: 44, height: 36, border: "1px solid #E2E4DE", borderRadius: 8, padding: 2, background: "#fff" }} />
                  {SWATCHES.map((c) => <button key={c} type="button" aria-label={c} onClick={() => set({ [k]: c })} style={{ width: 26, height: 26, borderRadius: "50%", background: c, border: team[k].toLowerCase() === c.toLowerCase() ? "2px solid #0F172A" : "1px solid #D0D5DD", cursor: "pointer", padding: 0 }} />)}
                </div>
              </div>
            ))}
          </div>
          <span style={{ fontSize: 12, color: "#566070" }}>En la hoja de sesión el escudo va en la cabecera; el color principal marca su aro y el secundario las siglas. Se usan poco para ahorrar tinta al imprimir.</span>
        </section>

        <section style={card}>
          <h2 style={h2}>Plantilla · {team.players.length} {team.players.length === 1 ? "jugador" : "jugadores"}</h2>
          <span style={{ fontSize: 12, color: "#566070", marginTop: -6 }}>El estado de cada jugador (disponible, parcial, fuera, lesión) se guarda aquí y permanece. En cada sesión puedes cambiarlo solo para esa sesión.</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}>
            <label style={lab}>Nombre<input style={inp} value={nn} onChange={(e) => setNn(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addPlayer()} placeholder="Nombre y apellidos" /></label>
            <label style={{ ...lab, flex: "0 1 180px" }}>Línea<select style={inp} value={nl} onChange={(e) => setNl(e.target.value)}>{LINES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <button type="button" onClick={addPlayer} style={{ ...tl, background: G, borderColor: G, color: "#fff", fontWeight: 600, height: 40 }}>＋ Añadir</button>
          </div>
          {team.players.length === 0 && <p style={{ margin: 0, fontSize: 14, color: "#566070" }}>Todavía no hay jugadores. Añade el primero arriba.</p>}
          {LINES.map(([lk, ll]) => {
            const rows = team.players.map((p, i) => ({ p, i })).filter((x) => x.p.line === lk).sort((a, b) => a.p.d - b.p.d);
            if (!rows.length) return null;
            return (
              <div key={lk} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".12em", color: G }}>{ll.toUpperCase()} · {rows.length}</span>
                {rows.map(({ p, i }) => {
                  const cur = ["d", "p", "f", "l"].includes(p.s) ? p.s : "d";
                  const COL = { d: ["#16a34a", "#E6F6EC"], p: ["#F59E0B", "#FEF3DC"], f: ["#8A93A8", "#EEF0F4"], l: ["#DC2626", "#FDE7E7"] };
                  return (
                  <div key={p.d} style={{ display: "flex", flexDirection: "column", gap: 5, paddingBottom: 8, borderBottom: "1px solid #EEF0EA" }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <input style={{ ...inp, height: 36, flex: 1 }} value={p.name} onChange={(e) => editPlayer(i, { name: e.target.value })} />
                      <select style={{ ...inp, height: 36, width: 150 }} value={p.line} onChange={(e) => editPlayer(i, { line: e.target.value })}>{LINES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                      <button type="button" aria-label="Quitar jugador" onClick={() => set({ players: team.players.filter((_, k) => k !== i) })} style={{ ...tl, width: 36, height: 36, padding: 0, justifyContent: "center", color: "#9F1239" }}>✕</button>
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                      {STATES.map(([k, l]) => (
                        <button key={k} type="button" onClick={() => editPlayer(i, k === "d" ? { s: "d", why: "" } : { s: k })} style={{ height: 30, padding: "0 12px", borderRadius: 8, border: "1.5px solid " + (cur === k ? COL[k][0] : "#E2E4DE"), background: cur === k ? COL[k][1] : "#fff", color: cur === k ? "#0F172A" : "#566070", fontWeight: 700, fontSize: 12, fontFamily: F, cursor: "pointer" }}>{l}</button>
                      ))}
                      {cur !== "d" && <input style={{ ...inp, height: 30, flex: 1, minWidth: 140, fontSize: 14 }} value={p.why || ""} onChange={(e) => editPlayer(i, { why: e.target.value })} placeholder="Motivo (opcional)" />}
                    </div>
                  </div>
                  );
                })}
              </div>
            );
          })}
        </section>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="button" onClick={onBack} disabled={needed && !ok} style={{ ...tl, background: ok ? G : "#98A2B3", borderColor: ok ? G : "#98A2B3", color: "#fff", fontWeight: 600, height: 44, padding: "0 20px", cursor: ok || !needed ? "pointer" : "not-allowed" }}>{needed ? "Listo · ir a la hoja de sesión" : "Listo"}</button>
        </div>
      </main>
    </div>
  );
}
