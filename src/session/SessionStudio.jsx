import { useEffect, useMemo, useRef, useState } from "react";
import SessionView from "./SessionView.jsx";
import { buildView } from "./sessionLogic.js";
import { buildData } from "./adapt.js";
import { clubForSheet, playersForSheet } from "../team/teamStore.js";

// Hoja de sesión + biblioteca de sesiones. El diseño sale del boceto (SessionView.jsx, generado) y la lógica de sessionView.js.
// El estado (st) vive en App para que no se pierda al ir a la biblioteca de tareas a elegir una.
// El escudo (si hay) sustituye a las siglas; el color principal marca el aro y el secundario las siglas.
const clubFor = (team) => {
  const c = clubForSheet(team);
  return { ...c, noCrest: !c.crest, badgeSt: `width:32px;height:32px;border-radius:50%;border:2px solid ${c.color1};color:${c.color2};font-weight:800;font-size:9px;display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;box-sizing:border-box;background:#fff` };
};

export default function SessionStudio({ library, thresholds, team, st, setSt, sessions, setSessions, onOpenPick, onGoTasks, onGoTeams, onExit, apiRef }) {
  const D = useMemo(() => buildData(library, thresholds, playersForSheet(team)), [library, thresholds, team]);
  const rootRef = useRef(null);
  const [area, setArea] = useState({ w: 1208, h: 900 });
  useEffect(() => {
    const root = rootRef.current;
    const el = root && root.querySelector(".pr-area");
    if (!el) return undefined;
    const measure = () => setArea((a) => (a.w === el.clientWidth && a.h === el.clientHeight ? a : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    let ro = null;
    if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(measure); ro.observe(el); }
    window.addEventListener("resize", measure);
    return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  const set = (o) => setSt((p) => ({ ...p, ...o }));
  const env = {
    D, sessions, setSessions, area, club: clubFor(team), footDate: new Date().toLocaleDateString("es-ES"),
    openPick: onOpenPick, goTasks: onGoTasks, goTeams: onGoTeams, exit: onExit,
    expose: (api) => { if (apiRef) apiRef.current = api; },
  };
  let v;
  try {
    v = buildView(st, set, env);
  } catch (e) {
    return (
      <div style={{ padding: 24, fontFamily: "Outfit, system-ui, sans-serif" }}>
        <b>No se pudo preparar la hoja de sesión.</b>
        <div style={{ marginTop: 8, fontSize: 13, color: "#B42318" }}>{String((e && e.message) || e)}</div>
        <button type="button" onClick={onExit} style={{ marginTop: 12, height: 38, padding: "0 14px" }}>Volver al editor</button>
      </div>
    );
  }
  return <div ref={rootRef} style={{ display: "contents" }}><SessionView v={v} /></div>;
}
