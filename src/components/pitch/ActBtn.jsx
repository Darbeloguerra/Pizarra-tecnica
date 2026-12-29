// Botón de acción de los elementos del campo (girar, eliminar, editar…): grande y con zona táctil amplia.
// No sale en el PNG ni en el GIF (data-noexport).
const ICONS = {
  del: "M6 6l12 12M18 6L6 18",
  cw: "M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5",
  ccw: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5",
  dup: "M9 9h11v11H9zM5 15V4h11",
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z",
};

export default function ActBtn({ x, y, icon, onDown, title }) {
  const del = icon === "del";
  return (
    <g data-noexport="1" onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onDown(e); }} style={{ cursor: "pointer", touchAction: "none" }}>
      {title && <title>{title}</title>}
      <circle cx={x} cy={y} r={19} fill="transparent" />
      <circle cx={x} cy={y} r={14} fill={del ? "#9F1239" : "#0F172A"} fillOpacity={0.95} stroke="#fff" strokeWidth={2} />
      <g transform={`translate(${x} ${y}) scale(0.64) translate(-12 -12)`} pointerEvents="none">
        <path d={ICONS[icon]} fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
}
