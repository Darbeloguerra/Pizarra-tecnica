// Etiqueta de datos flotante dibujada dentro del SVG del campo (así sale también en el PNG y en el GIF).
// El diseñador la mueve arrastrando el cuerpo y la reescala con el tirador de la esquina inferior derecha.
// (x, y) es el centro en coordenadas del campo; k la escala; rot el giro inverso de la vista (½ campo).
export const CARD_W = 210;
const HEAD_H = 24;
const BLOCK_H = 84;
const PAD = 12;

export const cardHeight = (blocks, hasHead) => PAD * 2 + (hasHead ? HEAD_H : 0) + Math.max(1, blocks.length) * BLOCK_H - (blocks.length > 1 ? 6 : 0);

export default function DataCard({ blocks, head, x, y, k, rot = 0, selected, onBodyDown, onResizeDown, onClose }) {
  const H = cardHeight(blocks, !!head);
  const W = CARD_W;
  let yy = PAD;
  return (
    <g data-datacard="1" transform={`translate(${x} ${y}) rotate(${rot}) scale(${k}) translate(${-W / 2} ${-H / 2})`} style={{ fontFamily: "Inter, sans-serif" }}>
      <rect width={W} height={H} rx="14" fill="#0F172A" fillOpacity=".93" stroke={selected ? "#F5C518" : "#fff"} strokeOpacity={selected ? 1 : 0.35} strokeWidth={selected ? 2.4 : 1.2} onPointerDown={onBodyDown} style={{ cursor: "grab", touchAction: "none" }} />
      {head && (
        <text x={W / 2} y={(yy += 14)} textAnchor="middle" fontSize="11" fontWeight="700" fill="#94A3B8" letterSpacing=".6" pointerEvents="none">{head}</text>
      )}
      {head && (yy += HEAD_H - 14, null)}
      {blocks.length === 0 && (
        <text x={W / 2} y={yy + 40} textAnchor="middle" fontSize="12" fill="#94A3B8" pointerEvents="none">Dibuja una zona para ver datos</text>
      )}
      {blocks.map((b, i) => {
        const top = yy + i * BLOCK_H;
        return (
          <g key={i} pointerEvents="none">
            {i > 0 && <line x1={PAD} x2={W - PAD} y1={top - 6} y2={top - 6} stroke="#fff" strokeOpacity=".14" />}
            <circle cx={PAD + 5} cy={top + 9} r="5" fill={b.color} />
            <text x={PAD + 16} y={top + 13} fontSize="11.5" fontWeight="700" fill="#E2E8F0">{b.title}</text>
            <text x={W - PAD} y={top + 13} textAnchor="end" fontSize="11" fill="#94A3B8">{b.dims}</text>
            <text x={PAD} y={top + 44} fontSize="26" fontWeight="800" fill="#fff">{b.eii}</text>
            <text x={PAD + b.eiiW} y={top + 44} fontSize="11.5" fontWeight="600" fill="#CBD5E1">m²/jug</text>
            <text x={W - PAD} y={top + 40} textAnchor="end" fontSize="13" fontWeight="800" fill={b.color === "#334155" ? "#CBD5E1" : b.light}>{b.demand}</text>
            <text x={PAD} y={top + 64} fontSize="11.5" fill="#CBD5E1">{b.line}</text>
          </g>
        );
      })}
      {selected && (
        <>
          <g onPointerDown={(e) => { e.stopPropagation(); onClose && onClose(); }} style={{ cursor: "pointer" }} data-noexport="1">
            <circle cx={W - 4} cy={4} r="11" fill="#9F1239" stroke="#fff" strokeWidth="2" />
            <text x={W - 4} y={8} textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff" pointerEvents="none">✕</text>
          </g>
          <g onPointerDown={onResizeDown} style={{ cursor: "nwse-resize", touchAction: "none" }} data-noexport="1">
            <circle cx={W} cy={H} r="13" fill="#F5C518" stroke="#fff" strokeWidth="2" />
            <path d={`M${W - 5} ${H + 4}L${W + 4} ${H - 5}M${W - 1} ${H + 4}L${W + 4} ${H - 1}`} stroke="#0F172A" strokeWidth="2" strokeLinecap="round" pointerEvents="none" />
          </g>
        </>
      )}
    </g>
  );
}
