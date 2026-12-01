import { COLOR_PALETTE } from "../../calc/constants.js";
import { TOKEN_CHIP_GRADIENTS } from "./sketchArt.js";

// Degradados y filtros del boceto (fórmulas idénticas: mix(h,k) con k<0 oscurece y k>0 aclara).
export const mix = (h, k) => {
  const n = parseInt(h.slice(1), 16);
  const t = k > 0 ? 255 : 0, a = Math.abs(k);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (t - v) * a));
  return "#" + ch.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
};
export const idOf = (c) => c.replace("#", "").toUpperCase();

export default function SketchDefs() {
  return (
    <>
      {COLOR_PALETTE.map((c0) => {
        const c = "#" + idOf(c0), id = idOf(c0);
        return (
          <g key={c}>
            <linearGradient id={`cb${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={mix(c, -0.38)} /><stop offset=".3" stopColor={mix(c, 0.32)} /><stop offset=".58" stopColor={c} /><stop offset="1" stopColor={mix(c, -0.48)} /></linearGradient>
            <linearGradient id={`cp${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(c, -0.2)} /><stop offset="1" stopColor={mix(c, -0.52)} /></linearGradient>
            <linearGradient id={`pb${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={mix(c, -0.4)} /><stop offset=".25" stopColor={mix(c, 0.38)} /><stop offset=".5" stopColor={c} /><stop offset="1" stopColor={mix(c, -0.55)} /></linearGradient>
          </g>
        );
      })}
      <linearGradient id="cw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#CBD5E1" /><stop offset=".3" stopColor="#FFFFFF" /><stop offset=".6" stopColor="#F1F5F9" /><stop offset="1" stopColor="#94A3B8" /></linearGradient>
      <linearGradient id="pw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#CBD5E1" /><stop offset=".3" stopColor="#FFFFFF" /><stop offset=".6" stopColor="#F1F5F9" /><stop offset="1" stopColor="#94A3B8" /></linearGradient>
      <linearGradient id="gFoot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#64748B" /><stop offset="1" stopColor="#1E293B" /></linearGradient>
      <radialGradient id="gBall" cx=".36" cy=".3" r=".85"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".6" stopColor="#F1F5F9" /><stop offset="1" stopColor="#CBD5E1" /></radialGradient>
      <radialGradient id="gBallShade" cx=".38" cy=".32" r=".8"><stop offset=".45" stopColor="#0F172A" stopOpacity="0" /><stop offset="1" stopColor="#0F172A" stopOpacity=".55" /></radialGradient>
      <clipPath id="cBall"><circle r="10" /></clipPath>
      <filter id="fBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.7" /></filter>
      <filter id="fSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".7" /></filter>
      <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .9 .9 .9 0 -.62" /></filter>
      <g dangerouslySetInnerHTML={{ __html: TOKEN_CHIP_GRADIENTS }} />
      <linearGradient id="gGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#35895A" /><stop offset="1" stopColor="#2A7449" /></linearGradient>
    </>
  );
}
