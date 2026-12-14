// Dibujo de una tarea tal y como se diseñó (solo lectura): zonas, marcadores, líneas y flechas, trazos libres,
// material, porterías pequeñas, balones y textos. Las fichas de jugadores NO se dibujan aquí (las pone la hoja).
// Se usa dentro de un <svg> cuyo sistema de coordenadas es el del editor (origen en la esquina del campo).
import PenLayer from "./PenLayer.jsx";
import MarkerShape from "./MarkerShape.jsx";
import SketchDefs from "./SketchDefs.jsx";
import { ConeArt, PoleArt, BallArt, MiniGoalArt, BigGoalArt } from "./MaterialArt.jsx";
import { COLOR_PALETTE } from "../../calc/constants.js";
import { curveControlPoint, zigzagPathD } from "../../calc/geometry.js";
import { computeStats } from "../../calc/stats.js";

const ZC = { resistencia: ["#EF4444", "#FCA5A5"], fuerza: ["#8B5CF6", "#C4B5FD"], velocidad: ["#3B82F6", "#93C5FD"], recuperatorio: ["#10B981", "#6EE7B7"] };
const noop = () => {};

export const zoneColors = (z, players, thresholds) => {
  let q = null;
  try { q = computeStats(z, players || [], thresholds).quadrant; } catch (e) { q = null; }
  return ZC[q] || ["#94A3B8", "#E2E8F0"];
};

export default function TaskDiagram({ data, thresholds, zcols, zoneFill = 0.4 }) {
  const d = data || {};
  const zones = d.zones || [], players = d.players || [], markers = d.markers || [], lines = d.lines || [], pens = d.pens || [];
  const materials = d.materials || [], miniGoals = d.miniGoals || [], balls = d.balls || [], texts = d.texts || [];
  return (
    <g>
      <defs>
        {COLOR_PALETTE.map((c) => (
          <marker key={c} id={`arrowhead-${c.replace("#", "")}`} markerWidth="9" markerHeight="9" refX="6.5" refY="3.5" orient="auto">
            <path d="M0,0 L7,3.5 L0,7 Z" fill={c} />
          </marker>
        ))}
        <SketchDefs />
        <filter id="softShadow" x="-60%" y="-60%" width="220%" height="220%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.3" floodColor="#000" floodOpacity="0.4" />
        </filter>
        <pattern id="netPattern" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0,6 L6,0 M-1.5,1.5 L1.5,-1.5 M4.5,7.5 L7.5,4.5" stroke="#f8fafc" strokeWidth="0.5" opacity="0.5" />
        </pattern>
        <linearGradient id="postGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" /><stop offset="55%" stopColor="#dbe4ee" /><stop offset="100%" stopColor="#9fb0c3" />
        </linearGradient>
        <radialGradient id="grad-ball" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" /><stop offset="100%" stopColor="#c3cbd6" />
        </radialGradient>
        <linearGradient id="coneGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fdba74" /><stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id="poleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fca5a5" /><stop offset="50%" stopColor="#ef4444" /><stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
      </defs>
      {zones.map((z) => {
        const zc = (zcols && zcols[z.id]) || zoneColors(z, players, thresholds);
        return <rect key={z.id} x={z.x} y={z.y} width={z.w} height={z.h} fill={zc[0]} fillOpacity={zoneFill} stroke={zc[1]} strokeWidth={3} strokeDasharray="10 7" />;
      })}
      {markers.map((m) => (
        <MarkerShape key={m.id} shape={m.shape || "rect"} x={m.x} y={m.y} w={m.w} h={m.h} color={m.color || "#f97316"} rotation={m.rotation || 0} />
      ))}
      {lines.map((l) => {
        const color = l.color || "#facc15";
        const dash = l.style === "dashed" ? "10 8" : undefined;
        const markerEnd = l.arrow ? `url(#arrowhead-${color.replace("#", "")})` : undefined;
        let pathD = null;
        if (l.curve) { const { cx, cy } = curveControlPoint(l.x1, l.y1, l.x2, l.y2); pathD = `M ${l.x1} ${l.y1} Q ${cx} ${cy} ${l.x2} ${l.y2}`; }
        else if (l.zigzag) { pathD = zigzagPathD(l.x1, l.y1, l.x2, l.y2); }
        return pathD ? (
          <path key={l.id} d={pathD} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} markerEnd={markerEnd} />
        ) : (
          <line key={l.id} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeDasharray={dash} markerEnd={markerEnd} />
        );
      })}
      <PenLayer
        shapes={pens} selId={null} menuId={null} ink={null} inkHold={null} inkColor="#facc15"
        interactive={false} hitShapes={false} players={players}
        onShapeDown={noop} onHandle={noop} onLabel={noop} onPickEii={noop} onDelete={noop} onToggle={noop}
      />
      {materials.map((m) => (
        <g key={m.id}>
          {m.type === "cone" && <ConeArt x={m.x} y={m.y} color={m.color || "#f97316"} rotation={m.rotation || 0} />}
          {m.type === "pole" && <PoleArt x={m.x} y={m.y} color={m.color || "#ef4444"} rotation={m.rotation || 0} />}
          {m.type === "biggoal" && <BigGoalArt x={m.x} y={m.y} rotation={m.rotation || 0} />}
        </g>
      ))}
      {miniGoals.map((g) => (<g key={g.id}><MiniGoalArt x={g.x} y={g.y} rotation={g.rotation || 0} /></g>))}
      {balls.map((b) => (<g key={b.id}><BallArt x={b.x} y={b.y} /></g>))}
      {texts.map((t) => (
        <text key={t.id} x={t.x} y={t.y} fontSize="20" fontWeight="700" fill={t.color || "#facc15"} fontFamily="sans-serif">{t.content}</text>
      ))}
    </g>
  );
}
