import { TEAM_COLOR, TEAM_TEXT, ROLE_RING } from "../../calc/constants.js";

// Ficha de jugador o portero, tal cual el boceto (relleno plano, halo blanco y aro de rol).
// team: clave de equipo, "comodin" o "keeper". rot: giro inverso para que la camiseta y la letra no giren con la vista.
const JERSEY =
  "M-7.5 -15C-4 -12.6 4 -12.6 7.5 -15L15.5 -11.5L19.5 -3.2L13 0.6L10.5 -3.6L10.5 15.2Q0 17.2 -10.5 15.2L-10.5 -3.6L-13 0.6L-19.5 -3.2L-15.5 -11.5Z";

// Tamaño por defecto de la ficha respecto al boceto (1 = igual que el boceto).
export const TOKEN_SCALE = 0.84;

export default function PlayerToken({ x, y, team, role, label, jersey, rot = 0, scale = TOKEN_SCALE, compact = false, onBodyDown, onRingDown, ringCursor = "pointer" }) {
  const fill = team === "keeper" ? "#7C3AED" : TEAM_COLOR[team] || "#94A3B8";
  const txt = TEAM_TEXT[team] || "#ffffff";
  const ring = team === "comodin" || role === "poseedor" ? ROLE_RING.poseedor : team === "keeper" && !role ? "#64748B" : ROLE_RING.defensor;
  const hit = { onPointerDown: onRingDown, style: { cursor: ringCursor } };
  if (jersey) {
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
        <g transform="scale(1.28)">
          <ellipse cx="0" cy="16.4" rx="17.5" ry="5.4" fill="#000" opacity=".38" filter="url(#fBlur)" pointerEvents="none" />
          <ellipse cx="0" cy="15.6" rx="16.5" ry="5" fill="#0F172A" fillOpacity=".35" stroke="#fff" strokeWidth="3.4" {...hit} />
          <ellipse cx="0" cy="15.6" rx="16.5" ry="5" fill="none" stroke={ring} strokeWidth="1.8" pointerEvents="none" />
          <path d={JERSEY} fill={fill} stroke="#000" strokeOpacity=".45" strokeWidth="1.1" strokeLinejoin="round" onPointerDown={onBodyDown} style={{ cursor: "grab" }} />
          <path d="M-10.5 -3.6L-10.5 15.2Q-8 15.7 -5.5 15.9L-5.5 -4Z M10.5 -3.6L10.5 15.2Q8 15.7 5.5 15.9L5.5 -4Z" fill="#000" fillOpacity=".1" pointerEvents="none" />
          <path d="M-13 0.6L-19.5 -3.2M13 0.6L19.5 -3.2" stroke="#000" strokeOpacity=".28" strokeWidth="2.2" pointerEvents="none" />
          <path d="M-7.5 -15C-4 -12.6 4 -12.6 7.5 -15" fill="none" stroke="#000" strokeOpacity=".38" strokeWidth="2.6" strokeLinecap="round" pointerEvents="none" />
        </g>
        {label && <text y="9.6" textAnchor="middle" fontSize="13.6" fontWeight="800" fill={txt} stroke="rgba(255,255,255,.55)" strokeWidth="3.1" paintOrder="stroke fill" pointerEvents="none" fontFamily="Inter, sans-serif">{label}</text>}
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
      <ellipse cx="2" cy="16" rx="14" ry="4.4" fill="#000" opacity=".4" filter="url(#fBlur)" pointerEvents="none" />
      {compact ? (
        <circle r="17.6" fill="none" stroke={ring} strokeWidth="2.4" pointerEvents="none" />
      ) : (
        <>
          <circle r="20.8" fill="none" stroke="#fff" strokeWidth="5.4" opacity=".96" pointerEvents="none" />
          <circle r="20.8" fill="none" stroke={ring} strokeWidth="2.6" pointerEvents="none" />
        </>
      )}
      <circle r="15.2" fill={fill} stroke="#fff" strokeWidth="2.2" onPointerDown={onBodyDown} style={{ cursor: "grab" }} />
      <circle r="13.6" fill="none" stroke="#000" strokeOpacity=".16" strokeWidth="2" pointerEvents="none" />
      {label && <text y="3.9" textAnchor="middle" fontSize="11" fontWeight="700" fill={txt} pointerEvents="none" fontFamily="Inter, sans-serif">{label}</text>}
      <circle r={compact ? 17.6 : 20.8} fill="none" stroke="transparent" strokeWidth="10" pointerEvents="stroke" {...hit} />
    </g>
  );
}
