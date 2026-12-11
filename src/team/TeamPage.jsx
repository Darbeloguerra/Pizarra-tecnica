import { useRef, useState } from "react";
import { LINES, abbrOf, teamComplete } from "./teamStore.js";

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

export default function TeamPage({ team, setTeam, onBack, initials, needed }) {
  const fileRef = useRef(null);
  const [msg, setMsg] = useState("");
  const [nd, setNd] = useState("");
  const [nn, setNn] = useState("");
  const [nl, setNl] = useState("CT");
  const set = (patch) => setTeam({ ...team, ...patch });
  const taken = (d, except) => team.players.some((p, i) => i !== except && Number(p.d) === Number(d));
  const addPlayer = () => {
    const d = Number(nd), name = nn.trim();
    if (!Number.isInteger(d) || d < 1 || d > 99) return setMsg("El dorsal debe ser un número entre 1 y 99.");
    if (!name) return setMsg("Escribe el nombre del jugador.");
    if (taken(d, -1)) return setMsg("Ya hay un jugador con el dorsal " + d + ".");
    set({ players: [...team.players, { d, name, line: nl }] });
    setNd(""); setNn(""); setMsg("");
  };
  const editPlayer = (i, patch) => {
    if (patch.d !== undefined) {
      const d = Number(patch.d);
      if (!Number.isInteger(d) || d < 1 || d > 99) return setMsg("El dorsal debe ser un número entre 1 y 99.");
      if (taken(d, i)) return setMsg("Ya hay un jugador con el dorsal " + d + ".");
      patch = { ...patch, d };
    }
    setMsg("");
    set({ players: team.players.map((p, k) => (k === i ? { ...p, ...patch } : p)) });
  };
  const onCrest = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try { set({ crest: await shrinkImage(f) }); setMsg(""); } catch (err) { setMsg(err.message); }
  };
  const ok = teamComplete(team);
  const abbr = abbrOf(team);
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
          <span style={{ fontSize: 14, color: "#566070" }}>Estos datos se guardan solos y la hoja de sesión los usa para la cabecera, los colores y la plantilla.</span>
        </div>
        {needed && !ok && <div style={{ padding: "10px 14px", borderRadius: 10, background: "#FEF3C7", color: "#92400E", fontSize: 13, fontWeight: 600 }}>Para usar la hoja de sesión hace falta el nombre del club y al menos un jugador.</div>}
        {msg && <div style={{ padding: "10px 14px", borderRadius: 10, background: "#FFE4E6", color: "#9F1239", fontSize: 13 }}>{msg}</div>}

        <section style={card}>
          <h2 style={h2}>Club</h2>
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
            {[["color1", "Color principal"], ["color2", "Color secundario"]].map(([k, l]) => (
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
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}>
            <label style={{ ...lab, flex: "0 1 90px" }}>Dorsal<input style={inp} type="number" inputMode="numeric" min={1} max={99} value={nd} onChange={(e) => setNd(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addPlayer()} /></label>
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
                {rows.map(({ p, i }) => (
                  <div key={i + "-" + p.d} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input style={{ ...inp, width: 72, height: 36, fontWeight: 700 }} type="number" inputMode="numeric" defaultValue={p.d} onBlur={(e) => { if (Number(e.target.value) !== Number(p.d)) editPlayer(i, { d: e.target.value }); }} />
                    <input style={{ ...inp, height: 36, flex: 1 }} value={p.name} onChange={(e) => editPlayer(i, { name: e.target.value })} />
                    <select style={{ ...inp, height: 36, width: 150 }} value={p.line} onChange={(e) => editPlayer(i, { line: e.target.value })}>{LINES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                    <button type="button" aria-label="Quitar jugador" onClick={() => set({ players: team.players.filter((_, k) => k !== i) })} style={{ ...tl, width: 36, height: 36, padding: 0, justifyContent: "center", color: "#9F1239" }}>✕</button>
                  </div>
                ))}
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
