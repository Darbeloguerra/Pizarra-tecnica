export default function GoalGraphic({ x, y, w, h, rotation = 0, opacity = 1 }) {
  const postR = Math.max(Math.min(w, h) * 0.1, 1.6);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation})`} opacity={opacity}>
      <ellipse cx={0} cy={h / 2 + postR + 1.5} rx={w / 2} ry={postR * 0.9} fill="#000" opacity={0.22} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="url(#netPattern)" opacity={0.85} />
      <rect x={-w / 2 - postR} y={-h / 2 - postR} width={postR * 2} height={h + postR * 2} rx={postR} fill="url(#postGrad)" stroke="#0f172a" strokeWidth={0.6} filter="url(#softShadow)" />
      <rect x={w / 2 - postR} y={-h / 2 - postR} width={postR * 2} height={h + postR * 2} rx={postR} fill="url(#postGrad)" stroke="#0f172a" strokeWidth={0.6} filter="url(#softShadow)" />
      <rect x={-w / 2 - postR} y={-h / 2 - postR} width={w + postR * 2} height={postR * 2} rx={postR} fill="url(#postGrad)" stroke="#0f172a" strokeWidth={0.6} filter="url(#softShadow)" />
    </g>
  );
}
