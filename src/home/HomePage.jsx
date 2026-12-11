import { abbrOf } from "../team/teamStore.js";

// Pantalla de inicio: elegir equipo activo y a qué módulo ir.
const F = "Inter, system-ui, sans-serif";
const SG = "'Space Grotesk', sans-serif";
const G = "#0B6B45";
const tl = { display: "inline-flex", alignItems: "center", gap: 8, height: 40, padding: "0 14px", border: "1px solid #E2E4DE", borderRadius: 10, background: "#fff", color: "#0F172A", fontSize: 13, fontWeight: 500, fontFamily: F, cursor: "pointer", boxSizing: "border-box" };
const IC = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
const ICONS = {
  lib: <svg width="30" height="30" viewBox="0 0 24 24" {...IC}><rect x="3" y="4" width="7" height="7" rx="1.5" /><rect x="14" y="4" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>,
  task: <svg width="30" height="30" viewBox="0 0 24 24" {...IC}><rect x="3" y="6" width="18" height="12" rx="1.5" /><path d="M12 6v12" /><circle cx="12" cy="12" r="2.5" /></svg>,
  team: <svg width="30" height="30" viewBox="0 0 24 24" {...IC}><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.4" /><path d="M16 14.2c2.8.2 5 2.5 5 5.8" /></svg>,
  ses: <svg width="30" height="30" viewBox="0 0 24 24" {...IC}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8.5 8h7M8.5 12h7M8.5 16h4" /></svg>,
};

export default function HomePage({ initials, userName, isAdmin, onAdmin, onLogout, teams, activeId, onSelectTeam, counts, go }) {
  const active = teams.find((t) => t.id === activeId) || null;
  const cards = [
    { k: "lib", t: "Biblioteca", d: "Tus tareas guardadas, con filtros, y las sesiones ya hechas o en borrador.", s: counts.tasks + (counts.tasks === 1 ? " tarea" : " tareas"), on: go.library },
    { k: "task", t: "Diseñador de tareas", d: "Dibuja una tarea en el campo, calcula el EII y guárdala en la biblioteca.", s: "Editor de campo", on: go.editor },
    { k: "team", t: "Creador de equipos", d: "Datos del club, escudo, colores y plantilla. Cada equipo tiene sus jugadores.", s: teams.length + (teams.length === 1 ? " equipo" : " equipos"), on: go.teams },
    { k: "ses", t: "Diseñador de sesiones", d: "Monta la sesión con tareas de la biblioteca y descarga la hoja en PDF.", s: active ? counts.sessions + (counts.sessions === 1 ? " sesión" : " sesiones") + " de " + (active.name || "este equipo") : "Primero elige un equipo", on: go.sessions },
  ];
  return (
    <div style={{ minHeight: "100vh", background: "#F3F4F1", fontFamily: F, color: "#0F172A", display: "flex", flexDirection: "column" }}>
      <header style={{ background: "#fff", borderBottom: "1px solid #E2E4DE", padding: "12px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill={G} /><rect x="7" y="9" width="22" height="18" rx="2" fill="none" stroke="#fff" strokeWidth="1.8" /><path d="M18 9v18" stroke="#fff" strokeWidth="1.8" /><circle cx="18" cy="18" r="3.5" fill="none" stroke="#fff" strokeWidth="1.8" /></svg>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
            <span style={{ fontFamily: SG, fontWeight: 700, fontSize: 18 }}>Pizarra Técnica</span>
            <span style={{ fontSize: 12, color: "#566070" }}>Inicio</span>
          </div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {isAdmin && <button type="button" onClick={onAdmin} style={tl}>Usuarios y PIN</button>}
          <button type="button" onClick={onLogout} style={{ ...tl, color: "#9F1239" }}>Salir</button>
          <div title={userName} style={{ width: 40, height: 40, borderRadius: "50%", background: "#101828", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 600 }}>{initials}</div>
        </div>
      </header>
      <main style={{ padding: "28px 24px 40px", display: "flex", flexDirection: "column", gap: 20, maxWidth: 1100, width: "100%", boxSizing: "border-box", margin: "0 auto" }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: SG, fontSize: 32, fontWeight: 700, letterSpacing: "-0.02em" }}>¿Qué quieres hacer?</h1>
          <span style={{ fontSize: 14, color: "#566070" }}>Elige un módulo. Las sesiones se guardan por equipo.</span>
        </div>
        <section style={{ background: "#fff", border: "1px solid #E2E4DE", borderRadius: 16, padding: 12, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: "50%", border: "3px solid " + (active ? active.color1 : "#E2E4DE"), color: active ? active.color2 : "#98A2B3", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 13, background: "#fff", flex: "none" }}>
            {active && active.crest ? <img src={active.crest} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : active ? abbrOf(active) || "?" : "?"}
          </div>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 600, color: "#566070", flex: "1 1 240px", minWidth: 0 }}>
            Equipo activo
            <select value={activeId || ""} onChange={(e) => onSelectTeam(e.target.value)} disabled={!teams.length} style={{ height: 40, border: "1px solid #E2E4DE", borderRadius: 10, padding: "0 10px", fontFamily: "inherit", fontSize: 14, background: "#fff", color: "#0F172A" }}>
              {!teams.length && <option value="">Todavía no hay equipos</option>}
              {teams.map((t) => <option key={t.id} value={t.id}>{t.name || "Equipo sin nombre"}{t.cat ? " · " + t.cat : ""}</option>)}
            </select>
          </label>
          <button type="button" onClick={go.teams} style={tl}>{teams.length ? "Gestionar equipos" : "＋ Crear mi primer equipo"}</button>
        </section>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(440px,1fr))", gap: 16 }}>
          {cards.map((c) => (
            <button key={c.k} type="button" onClick={c.on} style={{ textAlign: "left", background: "#fff", border: "1px solid #E2E4DE", borderRadius: 16, padding: 20, display: "flex", flexDirection: "column", gap: 10, cursor: "pointer", fontFamily: F, color: "#0F172A", minHeight: 190, boxSizing: "border-box" }}>
              <span style={{ width: 52, height: 52, borderRadius: 14, background: "#E4F2EA", color: G, display: "flex", alignItems: "center", justifyContent: "center" }}>{ICONS[c.k]}</span>
              <span style={{ fontFamily: SG, fontSize: 21, fontWeight: 700 }}>{c.t}</span>
              <span style={{ fontSize: 14, color: "#566070", lineHeight: 1.4, flex: 1 }}>{c.d}</span>
              <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: ".06em", color: G }}>{c.s.toUpperCase()} →</span>
            </button>
          ))}
        </section>
      </main>
    </div>
  );
}
