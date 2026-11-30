// Iconos propios del interfaz (trazo simple, 24x24). Sin dependencias.
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
const svg = (children, size = 22, extra = {}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...S} {...extra}>{children}</svg>
);

export const Logo = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28">
    <rect width="28" height="28" rx="7" fill="#0B6B45" />
    <rect x="6" y="7" width="16" height="14" rx="1.5" fill="none" stroke="#fff" strokeWidth="1.6" />
    <path d="M14 7v14" stroke="#fff" strokeWidth="1.6" />
    <circle cx="14" cy="14" r="2.6" fill="none" stroke="#fff" strokeWidth="1.6" />
  </svg>
);
export const Cursor = (p) => svg(<path d="M5 3l14 7-6 2-2 6z" />, p?.size);
export const Pencil = (p) => svg(<><path d="M4 20l1-4L16 5l3 3L8 19z" /><path d="M14 7l3 3" /></>, p?.size);
export const Users = (p) => svg(<><circle cx="9" cy="8" r="3.2" /><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><circle cx="17" cy="9" r="2.6" /><path d="M17 14c2.5 0 4.5 1.7 4.5 4.5" /></>, p?.size);
export const Rotate = (p) => svg(<><path d="M4 12a8 8 0 1 0 3-6.2" /><path d="M4 4v4.5h4.5" /></>, p?.size);
export const Download = (p) => svg(<><path d="M12 4v11" /><path d="M7.5 11.5L12 16l4.5-4.5" /><path d="M5 20h14" /></>, p?.size ?? 18);
export const Info = (p) => svg(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><circle cx="12" cy="7.8" r="0.6" fill="currentColor" /></>, p?.size ?? 18);
export const Line = (p) => svg(<path d="M5 12h14" />, p?.size);
export const Arrow = (p) => svg(<><path d="M5 12h14" /><path d="M14 7l5 5-5 5" /></>, p?.size);
export const Zigzag = (p) => svg(<path d="M3 17l4-9 4 9 4-9 4 9" />, p?.size);
export const Shapes = (p) => svg(<><rect x="4" y="12" width="8" height="8" rx="1.5" /><circle cx="15.5" cy="8.5" r="4.5" /></>, p?.size);
export const TextT = (p) => svg(<><path d="M6 6h12" /><path d="M12 6v13" /></>, p?.size);
export const FullField = (p) => svg(<><rect x="3" y="6" width="18" height="12" rx="1.5" /><path d="M12 6v12" /></>, p?.size);
export const HalfField = (p) => svg(<><rect x="7" y="3" width="10" height="18" rx="1.5" /><path d="M7 12h10" /></>, p?.size);
export const Dashed = (p) => svg(<rect x="4" y="5" width="16" height="14" rx="2" strokeDasharray="3 3" />, p?.size);
export const Duplicate = (p) => svg(<><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>, p?.size);
export const Play = ({ size = 14 }) => <svg width={size} height={size} viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor" /></svg>;
export const Close = (p) => svg(<path d="M6 6l12 12M18 6L6 18" />, p?.size ?? 16);
export const Chevron = (p) => svg(<path d="M6 9l6 6 6-6" />, p?.size ?? 14);
export const Shirt = (p) => svg(<path d="M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3c-.8 1.4-2 2-4 2s-3.200-.6-4-2z" />, p?.size ?? 16);
export const CircleIcon = (p) => svg(<circle cx="12" cy="12" r="7" />, p?.size ?? 16);

// Material (ilustraciones pequeñas)
export const Cone = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28">
    <path d="M14 3l7 18H7z" fill="#F97316" /><path d="M11 12h6l1.200 3h-8.400z" fill="#fff" opacity=".9" />
    <rect x="4" y="21" width="20" height="3.500" rx="1.200" fill="#EA580C" />
  </svg>
);
export const Pole = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28">
    <rect x="11.500" y="3" width="5" height="21" rx="1.500" fill="#fff" stroke="#9CA3AF" strokeWidth=".8" />
    <rect x="11.500" y="6" width="5" height="3.500" fill="#DC2626" /><rect x="11.500" y="13" width="5" height="3.500" fill="#DC2626" /><rect x="11.500" y="20" width="5" height="3.500" fill="#DC2626" />
    <ellipse cx="14" cy="25.500" rx="6" ry="1.800" fill="#374151" />
  </svg>
);
export const Ball = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28">
    <circle cx="14" cy="14" r="11" fill="#fff" stroke="#1F2937" strokeWidth="1.400" />
    <path d="M14 8.500l4.500 3.300-1.700 5.300h-5.600l-1.700-5.300z" fill="#1F2937" />
    <path d="M14 8.500V3.500M18.500 11.800l4.400-1.500M16.800 17.100l2.700 4.200M11.200 17.100l-2.700 4.200M9.500 11.800L5.100 10.300" stroke="#1F2937" strokeWidth="1.200" />
  </svg>
);
export const GoalMini = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28">
    <rect x="3" y="9" width="22" height="12" rx="1.500" fill="#E5E7EB" stroke="#6B7280" strokeWidth="1.500" />
    <path d="M3 13h22M3 17h22M9 9v12M15 9v12M21 9v12" stroke="#9CA3AF" strokeWidth=".8" />
  </svg>
);
export const GoalBig = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28">
    <rect x="2" y="8" width="24" height="14" rx="1.500" fill="#E5E7EB" stroke="#374151" strokeWidth="2" />
    <path d="M2 12.500h24M2 17h24M8 8v14M14 8v14M20 8v14" stroke="#9CA3AF" strokeWidth=".8" />
  </svg>
);
