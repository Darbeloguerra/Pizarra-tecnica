// Capa SVG del lápiz: formas, etiquetas Con/Sin EII, menú y tiradores. Portado del boceto (penVals).
import K from "../../calc/penKit.js";

const MARK = "#FACC15";
const arrowId = (c) => `url(#arrowhead-${(c || MARK).toLowerCase().replace("#", "")})`;

export default function PenLayer({ shapes, selId, menuId, ink, inkHold, inkColor, interactive, hitShapes, players, zoneCol, onShapeDown, onHandle, onLabel, onPickEii, onDelete, onToggle }) {
  const statsOf = (s) => {
    const a = K.area(s) / 100;
    const n = players.filter((p) => K.inside(s, [p.x, p.y])).length;
    return { a, n, eii: n ? a / n : null };
  };
  const sel = shapes.find((x) => x.id === selId);
  const handles = [];
  const conns = [];
  const H = (x, y, o) => handles.push({ x, y, r: 9, fill: "#fff", stroke: "#0B6B45", ...o });
  if (interactive && sel) {
    const rotH = (x, y, x2, y2, down) => { conns.push({ x1: x2, y1: y2, x2: x, y2: y }); H(x, y, { r: 14, fill: "#0B6B45", stroke: "#fff", rot: true, down }); };
    if (K.rotKinds.includes(sel.type)) {
      const l = K.lbox(sel), rot = sel.rot || 0, ctr = [l.cx, l.cy];
      const W = (dx, dy) => K.rotP([l.cx + dx, l.cy + dy], ctr, rot);
      K.CS.forEach((q, i) => { const pt = W((q[0] * l.w) / 2, (q[1] * l.h) / 2); H(pt[0], pt[1], { down: (e) => onHandle("corner", i, e) }); });
      const t = W(0, -l.h / 2 - 64), b0 = W(0, -l.h / 2);
      rotH(t[0], t[1], b0[0], b0[1], (e) => onHandle("rot", 0, e));
    } else if (K.isLine(sel)) {
      const m = [(sel.s[0] + sel.e[0]) / 2, (sel.s[1] + sel.e[1]) / 2], dx = sel.e[0] - sel.s[0], dy = sel.e[1] - sel.s[1], L = Math.hypot(dx, dy) || 1;
      let nx = -dy / L, ny = dx / L;
      if (ny > 0) { nx = -nx; ny = -ny; }
      const off = sel.type === "curve" ? 46 : 40;
      rotH(m[0] + nx * off, m[1] + ny * off, m[0], m[1], (e) => onHandle("rot", 0, e));
      H(sel.s[0], sel.s[1], { down: (e) => onHandle("ep", "s", e) });
      H(sel.e[0], sel.e[1], { down: (e) => onHandle("ep", "e", e) });
      if (sel.type === "curve") H(0.25 * sel.s[0] + 0.5 * sel.c[0] + 0.25 * sel.e[0], 0.25 * sel.s[1] + 0.5 * sel.c[1] + 0.25 * sel.e[1], { fill: "#FACC15", down: (e) => onHandle("ep", "c", e) });
    }
  }
  const bsel = sel ? K.bbOf(sel) : null;
  return (
    <g style={{ userSelect: "none", WebkitUserSelect: "none" }}>
      {shapes.map((s) => {
        const isSel = selId === s.id, z = !!s.eii, col = s.col || MARK;
        const pe = hitShapes ? undefined : "none";
        const down = (e) => onShapeDown(e, s.id);
        if (K.isLine(s) || s.type === "free") {
          let d;
          if (s.type === "line") d = `M${s.s[0]} ${s.s[1]}L${s.e[0]} ${s.e[1]}`;
          else if (s.type === "curve") d = `M${s.s[0]} ${s.s[1]}Q${s.c[0]} ${s.c[1]} ${s.e[0]} ${s.e[1]}`;
          else if (s.type === "zig") d = K.zigD(s);
          else d = "M" + s.pts.map((q) => q[0].toFixed(0) + " " + q[1].toFixed(0)).join("L");
          const free = s.type === "free";
          return (
            <g key={s.id} style={{ pointerEvents: pe, cursor: "pointer" }} onPointerDown={down}>
              <path d={d} fill="none" stroke="#fff" strokeOpacity={isSel ? 0.35 : 0} strokeWidth={free ? 10 : 12} strokeLinecap="round" strokeLinejoin="round" />
              <path d={d} fill="none" stroke={free ? s.col || "#fff" : col} strokeWidth={free ? 3 : 4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s.dash ? "10 10" : undefined} markerEnd={s.arrow ? arrowId(col) : undefined} />
              <path d={d} fill="none" stroke="transparent" strokeWidth={26} strokeLinecap="round" />
            </g>
          );
        }
        const zc = zoneCol ? zoneCol(s) : ["#94A3B8", "#E2E8F0"];
        const l = K.lbox(s);
        let d, ra = "";
        if (s.type === "rect") d = `M${s.x} ${s.y}h${s.w}v${s.h}h${-s.w}Z`;
        else if (s.type === "ellipse") d = `M${s.cx - s.rx} ${s.cy}a${s.rx} ${s.ry} 0 1 0 ${2 * s.rx} 0a${s.rx} ${s.ry} 0 1 0 ${-2 * s.rx} 0Z`;
        else {
          const pp = K.polyOf(s);
          d = "M" + pp.map((q) => q[0] + " " + q[1]).join("L") + "Z";
          if (s.type === "rtri") {
            const v = pp[0], u1 = [pp[1][0] - v[0], pp[1][1] - v[1]], u2 = [pp[2][0] - v[0], pp[2][1] - v[1]];
            const n1 = Math.hypot(u1[0], u1[1]) || 1, n2 = Math.hypot(u2[0], u2[1]) || 1, k = Math.min(14, n1 / 3, n2 / 3);
            const m1 = [(u1[0] / n1) * k, (u1[1] / n1) * k], m2 = [(u2[0] / n2) * k, (u2[1] / n2) * k];
            ra = `M${v[0] + m1[0]} ${v[1] + m1[1]}L${v[0] + m1[0] + m2[0]} ${v[1] + m1[1] + m2[1]}L${v[0] + m2[0]} ${v[1] + m2[1]}`;
          }
        }
        const fill = z ? zc[0] : col, stroke = z ? zc[1] : col;
        const tf = s.rot ? `rotate(${s.rot} ${l.cx} ${l.cy})` : undefined;
        return (
          <g key={s.id} style={{ pointerEvents: pe, cursor: "pointer" }} onPointerDown={down}>
            <g transform={tf}>
              <path d={d} fill={fill} fillOpacity={z ? 0.4 : 0.22} stroke="#fff" strokeOpacity={isSel ? 0.35 : 0} strokeWidth={10} strokeLinejoin="round" pointerEvents="none" />
              <path d={d} fill={fill} fillOpacity={z ? 0.4 : 0.22} stroke={stroke} strokeWidth={z ? 3 : 3.5} strokeDasharray={z ? "10 7" : "6 9"} strokeLinejoin="round" />
              {ra && <path d={ra} fill="none" stroke={stroke} strokeWidth={2} />}
            </g>
          </g>
        );
      })}
      {ink && ink.length > 1 && (
        <path d={"M" + ink.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L")} fill="none" stroke={inkHold ? "#FACC15" : inkColor || "#fff"} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
      )}
      {interactive && shapes.filter((s) => K.isZone(s)).map((s) => {
        const b = K.bbOf(s), r = statsOf(s), z = !!s.eii;
        const t = z ? (s.type === "rect" ? K.f1(s.w) + "×" + K.f1(s.h) + " m" : r.a.toFixed(0) + " m²") + " · EII " + (r.eii ? r.eii.toFixed(0) : "–") : "Sin EII";
        const w = t.length * 7 + 40, x = b.x, y = b.y - 32;
        return (
          <g key={"lb" + s.id} style={{ cursor: "pointer" }} onPointerDown={(e) => onLabel(s.id, e)}>
            <rect x={x} y={y} width={w} height={24} rx={12} fill="#0F172A" fillOpacity={z ? 1 : 0.82} />
            <text x={x + 11} y={y + 16} fontSize={12} fontWeight={600} fill="#fff" fontFamily="Inter,sans-serif">{t}</text>
            <path d={`M${x + w - 18} ${y + 10}l4 5 4-5z`} fill="#fff" />
          </g>
        );
      })}
      {interactive && menuId != null && (() => {
        const s = shapes.find((x) => x.id === menuId);
        if (!s) return null;
        const b = K.bbOf(s), x = b.x, y = b.y - 32 + 28;
        return [["Con EII", 1], ["Sin EII (marca)", 0]].map(([lab, v], i) => {
          const act = !!s.eii === !!v;
          return (
            <g key={lab} style={{ cursor: "pointer" }} onPointerDown={(e) => onPickEii(s.id, !!v, e)}>
              <rect x={x} y={y + i * 34} width={170} height={30} rx={10} fill="#fff" stroke={act ? "#0B6B45" : "#D0D5DD"} strokeWidth={act ? 2.5 : 1.2} />
              <text x={x + 14} y={y + i * 34 + 19} fontSize={13} fontWeight={600} fill="#0F172A" fontFamily="Inter,sans-serif">{(act ? "✓ " : "") + lab}</text>
            </g>
          );
        });
      })()}
      {interactive && sel && K.isLine(sel) && (() => {
        const mx = (sel.s[0] + sel.e[0]) / 2, my = (sel.s[1] + sel.e[1]) / 2;
        const items = [[sel.dash ? "Discontinua" : "Continua", "dash", 96], [sel.arrow ? "Con punta" : "Sin punta", "arrow", 84]];
        const total = items.reduce((a, i) => a + i[2] + 6, -6);
        let x = mx - total / 2;
        const y = Math.max(my, sel.s[1], sel.e[1]) + 26;
        return items.map(([lab, k, w]) => {
          const px = x; x += w + 6;
          return (
            <g key={k} style={{ cursor: "pointer" }} onPointerDown={(e) => onToggle(sel.id, k, e)}>
              <rect x={px} y={y} width={w} height={26} rx={13} fill="#fff" stroke="#D0D5DD" strokeWidth={1.2} />
              <text x={px + w / 2} y={y + 17} textAnchor="middle" fontSize={12} fontWeight={600} fill="#0F172A" fontFamily="Inter,sans-serif">{lab}</text>
            </g>
          );
        });
      })()}
      {conns.map((c, i) => <line key={i} x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2} stroke="#0B6B45" strokeWidth={2} pointerEvents="none" />)}
      {handles.map((h, i) => (
        <g key={i} style={{ cursor: h.rot ? "grab" : "crosshair" }} onPointerDown={h.down}>
          <circle cx={h.x} cy={h.y} r={h.r} fill={h.fill} stroke={h.stroke} strokeWidth={2.5} />
          {h.rot && <text x={h.x} y={h.y + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill="#fff" pointerEvents="none">↻</text>}
        </g>
      ))}
      {interactive && sel && bsel && (
        <g style={{ cursor: "pointer" }} onPointerDown={(e) => onDelete(sel.id, e)}>
          <circle cx={bsel.x + bsel.w + 24} cy={bsel.y - 26} r={13} fill="#9F1239" stroke="#fff" strokeWidth={2} />
          <path d={`M${bsel.x + bsel.w + 19} ${bsel.y - 31}l10 10M${bsel.x + bsel.w + 29} ${bsel.y - 31}l-10 10`} stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}
