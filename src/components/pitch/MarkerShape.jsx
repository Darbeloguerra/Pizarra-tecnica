export default function MarkerShape({ shape, x, y, w, h, color, rotation = 0, onPointerDown }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const common = {
    fill: color, fillOpacity: 0.18, stroke: color, strokeWidth: 2.2, strokeDasharray: "3 5",
    onPointerDown, style: { cursor: onPointerDown ? "move" : "inherit" },
    transform: rotation ? `rotate(${rotation} ${cx} ${cy})` : undefined,
  };
  if (shape === "circle") return <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} {...common} />;
  if (shape === "triangle") return <polygon points={`${cx},${y} ${x},${y + h} ${x + w},${y + h}`} {...common} />;
  if (shape === "rhombus") return <polygon points={`${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`} {...common} />;
  return <rect x={x} y={y} width={w} height={h} {...common} />;
}
