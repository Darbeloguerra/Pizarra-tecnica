import { PLAYER_R, ROLE_RING } from "../../calc/constants.js";
import { LIGHT_TEAMS } from "../../calc/constants.js";

// Ficha de jugador o portero. Dos dibujos (círculo o camiseta) con el mismo tamaño visual,
// el mismo aro de rol y el mismo estilo de letra, para que todo se vea igual y coherente.
// team: clave de equipo, "comodin" o "keeper". role: "poseedor" | "defensor" | null (portero).
// rot: giro inverso para que camiseta y letra no giren con la vista de medio campo.
const JERSEY_SCALE = 0.92;
const JERSEY_PATH =
  "M-7.5 -15C-4 -12.6 4 -12.6 7.5 -15L15.5 -11.5L19.5 -3.2L13 0.6L10.5 -3.6L10.5 15.2Q0 17.2 -10.5 15.2L-10.5 -3.6L-13 0.6L-19.5 -3.2L-15.5 -11.5Z";

export default function PlayerToken({ x, y, team, role, label, jersey, rot = 0, onBodyDown, onRingDown, ringCursor = "pointer" }) {
  const light = LIGHT_TEAMS.includes(team);
  const fill = team === "keeper" ? "url(#grad-keeper)" : `url(#grad-${team})`;
  const ringColor = role ? ROLE_RING[role] : "#f8fafc";
  const letter = label ? (
    <text
      x={0} y={jersey ? 3.5 : 3.2} textAnchor="middle" fontSize="9" fontWeight="800"
      fill={light ? "#111827" : "#f8fafc"} stroke={light ? "#ffffff" : "#0f172a"} strokeWidth={0.6} paintOrder="stroke"
      pointerEvents="none"
    >
      {label}
    </text>
  ) : null;

  if (jersey) {
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${JERSEY_SCALE})`}>
        <ellipse cx={0} cy={16.4} rx={17.5} ry={5.4} fill="#000" opacity={0.3} />
        <ellipse cx={0} cy={15.6} rx={16.5} ry={5} fill="#0F172A" fillOpacity={0.35} stroke="#fff" strokeWidth={3.4}
          onPointerDown={onRingDown} style={{ cursor: ringCursor }} />
        <ellipse cx={0} cy={15.6} rx={16.5} ry={5} fill="none" stroke={ringColor} strokeWidth={1.8} pointerEvents="none" />
        <path d={JERSEY_PATH} fill={fill} stroke="#000" strokeOpacity={0.45} strokeWidth={1.1} strokeLinejoin="round"
          onPointerDown={onBodyDown} style={{ cursor: "grab" }} />
        <path d="M-10.5 -3.6L-10.5 15.2Q-8 15.7 -5.5 15.9L-5.5 -4Z M10.5 -3.6L10.5 15.2Q8 15.7 5.5 15.9L5.5 -4Z" fill="#000" fillOpacity={0.1} pointerEvents="none" />
        <path d="M-7.5 -15C-4 -12.6 4 -12.6 7.5 -15" fill="none" stroke="#000" strokeOpacity={0.38} strokeWidth={2.6} strokeLinecap="round" pointerEvents="none" />
        {letter}
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <ellipse cx={0} cy={PLAYER_R + 3} rx={PLAYER_R * 0.85} ry={PLAYER_R * 0.28} fill="#000" opacity={0.25} />
      {role && (
        <circle r={PLAYER_R + 4} fill={ringColor} stroke="#0f172a" strokeWidth={1}
          onPointerDown={onRingDown} style={{ cursor: ringCursor }} />
      )}
      <circle r={PLAYER_R} fill={fill} stroke={role ? "#111827" : "#f8fafc"} strokeWidth={1.5}
        onPointerDown={onBodyDown} style={{ cursor: "grab" }} filter="url(#softShadow)" />
      {letter}
    </g>
  );
}
