// Operaciones de edición de las formas del lápiz (mover, girar, redimensionar, extremos).
// Portado del boceto "Pizarra Técnica — Rediseño" (pMove). Todas devuelven una copia nueva.
import K from "./penKit.js";

const clone = (o) => JSON.parse(JSON.stringify(o));

export function moveShape(orig, a, p, sn) {
  const o = clone(orig);
  const nx = sn(a.ax + (p[0] - a.sx)), ny = sn(a.ay + (p[1] - a.sy));
  K.shift(o, nx - a.ax, ny - a.ay);
  return o;
}

export function rotCenter(o) {
  if (K.isLine(o)) return [(o.s[0] + o.e[0]) / 2, (o.s[1] + o.e[1]) / 2];
  const l = K.lbox(o);
  return [l.cx, l.cy];
}

export function rotateShape(orig, ctr, a0, p) {
  const o = clone(orig);
  const ang = (Math.atan2(p[1] - ctr[1], p[0] - ctr[0]) * 180) / Math.PI;
  if (K.rotKinds.includes(o.type)) {
    let r = ang + 90;
    r = ((r % 360) + 360) % 360;
    if (r > 180) r -= 360;
    const s15 = Math.round(r / 15) * 15;
    if (Math.abs(r - s15) < 4) r = s15;
    o.rot = Math.round(r);
    return { o, deg: o.rot };
  }
  let d = ang - a0;
  const og = orig;
  const rot = (q, dd) => K.rotP(q, ctr, dd);
  const b0 = (Math.atan2(og.e[1] - og.s[1], og.e[0] - og.s[0]) * 180) / Math.PI;
  let fin = b0 + d;
  fin = ((((fin + 180) % 360) + 360) % 360) - 180;
  const s15 = Math.round(fin / 15) * 15;
  if (Math.abs(fin - s15) < 4) d = s15 - b0;
  o.s = rot(og.s, d);
  o.e = rot(og.e, d);
  if (og.c) o.c = rot(og.c, d);
  return { o, deg: Math.round(((((b0 + d + 180) % 360) + 360) % 360) - 180) };
}

// Datos que se fijan al agarrar una esquina
export function resizeStart(o, cornerIdx) {
  const sg = K.CS[(cornerIdx + 2) % 4], l0 = K.lbox(o), rot0 = o.rot || 0;
  const F = K.rotP([l0.cx + (sg[0] * l0.w) / 2, l0.cy + (sg[1] * l0.h) / 2], [l0.cx, l0.cy], rot0);
  return { F, rot0, sg };
}

export function resizeShape(orig, r, p, g) {
  const o = clone(orig);
  const dd = K.rotP(p, r.F, -r.rot0), gm = g * 2;
  const sx = Math.sign(dd[0] - r.F[0]) || -r.sg[0], sy = Math.sign(dd[1] - r.F[1]) || -r.sg[1];
  let w = Math.max(gm, Math.round(Math.abs(dd[0] - r.F[0]) / g) * g), h = Math.max(gm, Math.round(Math.abs(dd[1] - r.F[1]) / g) * g);
  if (o.circle) { const m = Math.max(w, h); w = m; h = m; }
  const v = K.rotP([r.F[0] + (sx * w) / 2, r.F[1] + (sy * h) / 2], r.F, r.rot0);
  if (o.type === "rect") { o.x = v[0] - w / 2; o.y = v[1] - h / 2; o.w = w; o.h = h; }
  else if (o.type === "rtri") { o.cx = v[0]; o.cy = v[1]; o.w = w; o.h = h; }
  else { o.cx = v[0]; o.cy = v[1]; o.rx = w / 2; o.ry = h / 2; }
  return { o, w, h };
}

export function endpointShape(orig, k, p, spt, g) {
  const o = clone(orig), og = orig;
  let q = spt(p);
  if (k === "c") {
    o.c = [2 * q[0] - 0.5 * (o.s[0] + o.e[0]), 2 * q[1] - 0.5 * (o.s[1] + o.e[1])];
    return o;
  }
  const fix = k === "s" ? o.e : o.s;
  if (o.type === "line") {
    const dx = q[0] - fix[0], dy = q[1] - fix[1], Ln = Math.hypot(dx, dy);
    if (Ln > 0) {
      const a = (Math.atan2(dy, dx) * 180) / Math.PI, t = Math.round(a / 45) * 45;
      if (Math.abs(a - t) < 4) { const r = (t * Math.PI) / 180; q = spt([fix[0] + Math.cos(r) * Ln, fix[1] + Math.sin(r) * Ln]); }
    }
  }
  if (Math.hypot(q[0] - fix[0], q[1] - fix[1]) < g * 2) q = k === "s" ? o.s : o.e;
  if (k === "s") o.s = q; else o.e = q;
  if (o.type === "curve") {
    const f = k === "s" ? og.s : og.e, fx = k === "s" ? og.e : og.s;
    const ob = [f[0] - fx[0], f[1] - fx[1]], nb = [q[0] - fx[0], q[1] - fx[1]];
    const lo = Math.hypot(ob[0], ob[1]) || 1, ln = Math.hypot(nb[0], nb[1]), sc = ln / lo, d = Math.atan2(nb[1], nb[0]) - Math.atan2(ob[1], ob[0]);
    const v = [og.c[0] - fx[0], og.c[1] - fx[1]], cs = Math.cos(d), sn = Math.sin(d);
    o.c = [fx[0] + (v[0] * cs - v[1] * sn) * sc, fx[1] + (v[0] * sn + v[1] * cs) * sc];
  }
  return o;
}

// Resultado de un trazo terminado (pCommit): { shape, msg } | { erase: id } | null
export function commitStroke(pts, hold, { recog, open, tool, shapes, ctx, color }) {
  let r;
  if (tool === "line" || tool === "arrow" || tool === "zig") {
    const a0 = pts[0], b0 = pts[pts.length - 1];
    if (Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) < 14) return null;
    r = { type: tool === "zig" ? "zig" : "line", s: a0, e: b0, head: tool === "arrow" || !!hold };
  } else r = recog ? K.recognize(pts) : { type: "free" };
  if (!r || r.type === "tap") return null;
  if (hold && ["line", "curve", "zig"].includes(r.type)) r.head = true;
  if (r.type === "scribble") {
    const c = [r.bb.x + r.bb.w / 2, r.bb.y + r.bb.h / 2];
    for (let i = shapes.length - 1; i >= 0; i--) {
      const b = K.bbOf(shapes[i]);
      if (c[0] >= b.x - 14 && c[0] <= b.x + b.w + 14 && c[1] >= b.y - 14 && c[1] <= b.y + b.h + 14) return { erase: shapes[i].id, msg: "Borrado: " + (K.NAMES[shapes[i].type] || "trazo") };
    }
    return { msg: "Rayón sin nada debajo" };
  }
  const { s, msg } = K.build(r, pts, ctx);
  s.col = color;
  return { shape: s, msg, recognized: r };
}
