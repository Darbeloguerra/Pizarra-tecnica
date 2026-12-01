import { BALL_SVG, MINI_GOAL_SVG, BIG_GOAL_SVG } from "./sketchArt.js";
import { idOf, mix } from "./SketchDefs.jsx";

// Material con volumen: mismas formas, medidas y opacidades que el boceto (sin reescalar: 1 unidad = 1 unidad).
export function ConeArt({ x, y, color = "#f97316", rotation = 0 }) {
  const c = "#" + idOf(color), id = idOf(color);
  const edge = mix(c, -0.55), top = mix(c, -0.62);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation})`}>
      <g transform="scale(1.3)"><g transform="translate(0 0) scale(0.8)">
        <ellipse cx="4" cy="9.5" rx="12.5" ry="4" fill="#000" opacity=".4" filter="url(#fBlur)" />
        <ellipse cx="0" cy="8" rx="11.6" ry="4.1" fill={`url(#cp${id})`} stroke={edge} strokeWidth=".5" />
        <path d="M-8.8 7.6A8.8 3.1 0 0 0 8.8 7.6L2.7 -11.4A2.7 .9 0 0 0 -2.7 -11.4Z" fill={`url(#cb${id})`} stroke={edge} strokeWidth=".5" strokeLinejoin="round" />
        <path d="M-5.1 -3.6A5.1 1.5 0 0 0 5.1 -3.6L6.4 .6A6.4 2 0 0 1 -6.4 .6Z" fill="url(#cw)" transform="translate(0 .4)" />
        <path d="M-5.1 -3.6A5.1 1.5 0 0 0 5.1 -3.6L6.4 .6A6.4 2 0 0 1 -6.4 .6Z" fill={`url(#cb${id})`} opacity=".25" transform="translate(0 .4)" />
        <ellipse cx="0" cy="-11.4" rx="2.7" ry=".95" fill={top} stroke={edge} strokeWidth=".4" />
        <path d="M-4.2 4.5L-1.4 -9.5" stroke="#fff" strokeOpacity=".28" strokeWidth="1.1" strokeLinecap="round" />
      </g></g>
    </g>
  );
}

export function PoleArt({ x, y, color = "#ef4444", rotation = 0 }) {
  const c = "#" + idOf(color), id = idOf(color);
  const edge = mix(c, -0.55);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation})`}>
      <g transform="scale(1.3)"><g transform="translate(0 0) scale(0.62)">
        <ellipse cx="5" cy="16.5" rx="10" ry="3" fill="#000" opacity=".4" filter="url(#fBlur)" />
        <ellipse cx="0" cy="15.6" rx="6.6" ry="2.5" fill="url(#gFoot)" stroke="#0F172A" strokeOpacity=".7" strokeWidth=".5" />
        <rect x="-2.6" y="-16.4" width="5.2" height="32" rx=".8" fill={`url(#pb${id})`} />
        <rect x="-2.6" y="-12" width="5.2" height="5.4" fill="url(#pw)" />
        <rect x="-2.6" y="-1" width="5.2" height="5.4" fill="url(#pw)" />
        <ellipse cx="0" cy="15.6" rx="2.6" ry=".9" fill={mix(c, -0.45)} />
        <ellipse cx="0" cy="-16.4" rx="2.6" ry="1" fill={mix(c, 0.4)} stroke={edge} strokeWidth=".4" />
        <rect x="-2.6" y="-16.4" width="5.2" height="32" rx=".8" fill="none" stroke={edge} strokeWidth=".45" />
      </g></g>
    </g>
  );
}

export function BallArt({ x, y }) {
  return <g transform={`translate(${x} ${y})`} dangerouslySetInnerHTML={{ __html: BALL_SVG }} />;
}
export function MiniGoalArt({ x, y, rotation = 0 }) {
  return <g transform={`translate(${x} ${y}) rotate(${rotation})`} dangerouslySetInnerHTML={{ __html: MINI_GOAL_SVG }} />;
}
export function BigGoalArt({ x, y, rotation = 0 }) {
  return <g transform={`translate(${x} ${y}) rotate(${rotation})`} dangerouslySetInnerHTML={{ __html: BIG_GOAL_SVG }} />;
}
