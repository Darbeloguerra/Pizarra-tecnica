import { GRID } from "./constants.js";
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
let gridStep = GRID;
export const setGridStep = (v) => { gridStep = v; };
export const snapGrid = (v) => Math.round(v / gridStep) * gridStep;
export const lighten = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255);
  const g = clamp(((n >> 8) & 0xff) + amt, 0, 255);
  const b = clamp((n & 0xff) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
};
export function curveControlPoint(x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const offset = len * 0.28;
  return { cx: (x1 + x2) / 2 - (dy / len) * offset, cy: (y1 + y2) / 2 + (dx / len) * offset };
}
// Genera una flecha en zigzag entre dos puntos: el tamaño (número de "dientes") se adapta
// a la longitud total, igual que una línea o flecha recta, para que se pueda dibujar corta o larga.
// El último tramo se endereza (vuelve al eje recto) antes de llegar a (x2,y2): así el tramo final
// queda alineado con la dirección general y la punta de flecha (que se orienta según ese último
// tramo) apunta bien, en vez de heredar el ángulo torcido del último diente del zigzag.
export function zigzagPathD(x1, y1, x2, y2, amplitude = 6, wavelength = 13) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const px = -uy, py = ux;
  const tail = Math.min(wavelength * 0.9, len * 0.3);
  const bodyLen = Math.max(len - tail, 0);
  const segments = Math.max(2, Math.round(bodyLen / wavelength));
  const step = bodyLen / segments;
  let d = `M ${x1} ${y1}`;
  for (let i = 1; i <= segments; i++) {
    const t = i * step;
    const side = i % 2 === 1 ? 1 : -1;
    const amp = i === segments ? 0 : amplitude; // último vértice del cuerpo: de vuelta al eje
    d += ` L ${x1 + ux * t + px * amp * side} ${y1 + uy * t + py * amp * side}`;
  }
  d += ` L ${x2} ${y2}`;
  return d;
}
// Portería con postes redondeados (degradado metálico) y red de verdad (patrón de rombos),
// en vez de un simple rectángulo plano. w/h son las medidas totales, centradas en (x, y).
