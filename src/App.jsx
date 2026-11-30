import { useState, useRef, useEffect, useCallback } from "react";
import { apiGet, apiPost } from "./lib/backend";
import { Square, Copy, Circle, Disc, RectangleHorizontal, RotateCcw, Info, Settings2, Columns2, Rows2, MousePointer2, Minus, ArrowRight, Shapes, Download, Zap } from "lucide-react";
import {
  PITCH_W_M, PITCH_H_M, SCALE, VB_W, VB_H, PLAYER_R, MIN_ZONE_PX, MARGIN_M, MARGIN, GRID, CENTER_SNAP,
  QUADRANT_COLOR, QUADRANT_LABEL, NEUTRAL_COLOR, COLOR_PALETTE, DOSAGE_BY_BAND, TEAMS, LIGHT_TEAMS, POSITIONS, COMODIN_COLOR, TEAM_COLOR, ROLE_RING,
} from "./calc/constants.js";
import { clamp, snapGrid, lighten, curveControlPoint, zigzagPathD } from "./calc/geometry.js";
import { computeStats } from "./calc/stats.js";
import { apiGetWithRetry, fetchFreshListOrNull } from "./core/api.js";
import useAuth from "./core/useAuth.js";
import AuthGate from "./screens/AuthGate.jsx";
import UserAdminModal from "./components/UserAdminModal.jsx";
import { encodeGif } from "./calc/gif.js";
import { sceneAt, SEGMENT_MS } from "./calc/animation.js";
import useAnimation from "./core/useAnimation.js";
import AnimationBar from "./components/AnimationBar.jsx";
import PlayerToken from "./components/pitch/PlayerToken.jsx";
import MarkerShape from "./components/pitch/MarkerShape.jsx";
import GoalGraphic from "./components/pitch/GoalGraphic.jsx";
export default function EIIEditor() {
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const zonesRef = useRef([]);
  const auth = useAuth();
  const {
    users,
    setUsers,
    usersLoadError,
    setUsersLoadError,
    authedUser,
    setAuthedUser,
    pinInput,
    setPinInput,
    authError,
    setAuthError,
    setupNameDraft,
    setSetupNameDraft,
    setupPinDraft,
    setSetupPinDraft,
    showUserAdmin,
    setShowUserAdmin,
    newUserName,
    setNewUserName,
    resetPinFor,
    setResetPinFor,
    resetPinDraft,
    setResetPinDraft,
    userAdminError,
    setUserAdminError,
    showForgotPin,
    setShowForgotPin,
    recoveryCode,
    setRecoveryCode,
    recoveryCodeInput,
    setRecoveryCodeInput,
    showNewRecoveryCode,
    setShowNewRecoveryCode,
    newUserPinShown,
    setNewUserPinShown,
    recoveryVerified,
    setRecoveryVerified,
    recoveryNewPin,
    setRecoveryNewPin,
    visiblePinFor,
    setVisiblePinFor,
    showSetupPin,
    setShowSetupPin,
    showLoginPin,
    setShowLoginPin,
    showRecoveryNewPin,
    setShowRecoveryNewPin,
    showChangePin,
    setShowChangePin,
    reloadUsers,
    persistUsers,
    generateRecoveryCode,
    generateUniquePin,
    createFirstAdmin,
    tryLogin,
    addUser,
    resetPinAuto,
    changeOwnPin,
    deleteUser,
    regenerateRecoveryCode,
    verifyRecoveryCode,
    setNewAdminPinAfterRecovery,
  } = auth;
  const [zones, setZones] = useState([]);
  const [selectedZoneId, setSelectedZoneId] = useState(null);
  const [dimDraft, setDimDraft] = useState({ w: "", h: "" });
  const [nextZoneId, setNextZoneId] = useState(1);
  const [draftZone, setDraftZone] = useState(null);
  const [drawing, setDrawing] = useState(false);
  const [players, setPlayers] = useState([]);
  const [nextId, setNextId] = useState(1);
  const [balls, setBalls] = useState([]);
  const [nextBallId, setNextBallId] = useState(1);
  const [goalkeepers, setGoalkeepers] = useState([]);
  const [nextKeeperId, setNextKeeperId] = useState(1);
  const [miniGoals, setMiniGoals] = useState([]);
  const [nextGoalId, setNextGoalId] = useState(1);
  const [drawTool, setDrawTool] = useState(null); 
  const [lineStyle, setLineStyle] = useState("solid"); 
  const [lineCurve, setLineCurve] = useState(false);
  const [markerShape, setMarkerShape] = useState("rect"); 
  const [drawColor, setDrawColor] = useState("#facc15");
  const [lines, setLines] = useState([]);
  const [nextLineId, setNextLineId] = useState(1);
  const [lineDraft, setLineDraft] = useState(null);
  const [markers, setMarkers] = useState([]);
  const [nextMarkerId, setNextMarkerId] = useState(1);
  const [markerDraft, setMarkerDraft] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [nextMaterialId, setNextMaterialId] = useState(1);
  const [materialColor, setMaterialColor] = useState("#f97316");
  const [texts, setTexts] = useState([]);
  const [nextTextId, setNextTextId] = useState(1);
  const [editingTextId, setEditingTextId] = useState(null);
  const [editTextDraft, setEditTextDraft] = useState("");
  const [showInfo, setShowInfo] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [openPanel, setOpenPanel] = useState(null); // "herramientas" | "zonas" | "equipos" | "material" | null
  const togglePanel = (key) => setOpenPanel((cur) => (cur === key ? null : key));
  const [sidebarTab, setSidebarTab] = useState("datos");
  const [sidebarSource, setSidebarSource] = useState("zone"); // "zone" | "marker", solo relevante si hay ambas
  const [thresholds, setThresholds] = useState({ minDistHSR: 15, minDistSprint: 18, minDistVelMax: 25 });
  const [pngUrl, setPngUrl] = useState(null);
  const [exportIncludeData, setExportIncludeData] = useState(false);
  const [library, setLibrary] = useState([]);
  const [libraryLoaded, setLibraryLoaded] = useState(false);
  const [libraryLoadError, setLibraryLoadError] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [renamingTaskId, setRenamingTaskId] = useState(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [loadedTaskId, setLoadedTaskId] = useState(null);
  const [tokenStyle, setTokenStyleRaw] = useState(() => {
    try { return localStorage.getItem("pizarra.ficha") === "jersey" ? "jersey" : "circle"; } catch (err) { return "circle"; }
  });
  const setTokenStyle = (v) => {
    setTokenStyleRaw(v);
    try { localStorage.setItem("pizarra.ficha", v); } catch (err) {}
  };
  const [theme, setThemeRaw] = useState(() => {
    try { return localStorage.getItem("pizarra.tema") === "dark" ? "dark" : "light"; } catch (err) { return "light"; }
  });
  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setThemeRaw(next);
    try { localStorage.setItem("pizarra.tema", next); } catch (err) {}
  };
  const [newPos, setNewPos] = useState("");
  const [newRole, setNewRole] = useState("poseedor");
  const [editingPlayerPosId, setEditingPlayerPosId] = useState(null);
  const [playerPosDraft, setPlayerPosDraft] = useState("");
  const [markerDimDraft, setMarkerDimDraft] = useState({ w: "", h: "" });
  const [saveNameDraft, setSaveNameDraft] = useState("");
  const [libFilter, setLibFilter] = useState({ demand: "all", minPlayers: "", maxPlayers: "" });
  const [libBusy, setLibBusy] = useState(false);
  const [libError, setLibError] = useState(null);
  const [activeObj, setActiveObj] = useState(null);
  const isActive = (kind, id) => !!activeObj && activeObj.kind === kind && activeObj.id === id;
  // Vista: "full" muestra todo el campo; "half" recorta EXACTAMENTE la mitad izquierda
  // (sin invadir nada del campo contrario) y la gira 90° para que ocupe el ancho
  // horizontal completo. Portería arriba, línea de medio campo abajo.
  const [viewMode, setViewMode] = useState("full");
  const [zoomedZoneId, setZoomedZoneId] = useState(null);
  const halfMode = viewMode === "half";
  const vbX = -MARGIN;
  const vbY = -MARGIN;
  const vbW = VB_W + 2 * MARGIN;
  const vbH = VB_H + 2 * MARGIN;
  // Ancho visible = altura del campo (+márgenes arriba/abajo). Alto visible = hasta la línea
  // de medio campo + un pequeño colchón (para que no se corte nada colocado justo ahí),
  // sin llegar a invadir de verdad el campo contrario.
  const HALF_END_PAD = 8 * SCALE;
  const halfDispW = VB_H + 2 * MARGIN;
  const halfDispH = VB_W / 2 + MARGIN + HALF_END_PAD;
  const halfTransform = `matrix(0,1,-1,0,${VB_H + MARGIN},${MARGIN})`;
  const ZOOM_PAD = 2 * SCALE; // 2 m de aire alrededor de la zona al hacer zoom
  const zoomedZone = zoomedZoneId ? zones.find((z) => z.id === zoomedZoneId) || null : null;
  const zoomVB = zoomedZone
    ? { x: zoomedZone.x - ZOOM_PAD, y: zoomedZone.y - ZOOM_PAD, w: zoomedZone.w + 2 * ZOOM_PAD, h: zoomedZone.h + 2 * ZOOM_PAD }
    : null;
  // "preserveAspectRatio=xMidYMid meet" hace que el SVG deje bandas vacías (arriba/abajo
  // o a los lados) cuando la proporción del contenedor no coincide EXACTAMENTE con la del
  // viewBox (algo muy habitual en móvil). Sin contar esas bandas, un clic cerca de los
  // bordes se traduce a un punto desplazado del real, y arrastrar líneas, zonas o tiradores
  // de resize se siente impreciso o directamente "no funciona". fitBox calcula el recuadro
  // real donde se dibuja el contenido dentro del elemento, para restar el desplazamiento.
  const fitBox = useCallback((rect, vbWidth, vbHeight) => {
    const boxAspect = rect.width / rect.height;
    const vbAspect = vbWidth / vbHeight;
    if (boxAspect > vbAspect) {
      const w = rect.height * vbAspect;
      return { w, h: rect.height, offX: (rect.width - w) / 2, offY: 0 };
    }
    const h = rect.width / vbAspect;
    return { w: rect.width, h, offX: 0, offY: (rect.height - h) / 2 };
  }, []);
  const toSvgPoint = useCallback((clientX, clientY) => {
    const rect = svgRef.current.getBoundingClientRect();
    if (zoomVB) {
      const { w, h, offX, offY } = fitBox(rect, zoomVB.w, zoomVB.h);
      const sx = zoomVB.w / w, sy = zoomVB.h / h;
      return { x: (clientX - rect.left - offX) * sx + zoomVB.x, y: (clientY - rect.top - offY) * sy + zoomVB.y };
    }
    if (halfMode) {
      const { w, h, offX, offY } = fitBox(rect, halfDispW, halfDispH);
      const sx = halfDispW / w, sy = halfDispH / h;
      const vx = (clientX - rect.left - offX) * sx;
      const vy = (clientY - rect.top - offY) * sy;
      return { x: vy - MARGIN, y: VB_H + MARGIN - vx };
    }
    const { w, h, offX, offY } = fitBox(rect, vbW, vbH);
    const sx = vbW / w, sy = vbH / h;
    return { x: (clientX - rect.left - offX) * sx + vbX, y: (clientY - rect.top - offY) * sy + vbY };
  }, [halfMode, vbW, vbH, vbX, vbY, halfDispW, halfDispH, zoomVB, fitBox]);
  // Imán invisible: al soltar un objeto puntual (portería, jugador, material...) cerca de
  // cualquier "guía" de la zona o subzona ACTIVA en ese momento (borde izq./der./arriba/abajo,
  // centro, o el punto medio de cada lado) — solo la seleccionada, no todas las zonas del campo
  // a la vez, para que no "salte" a una zona distinta sin querer.
  zonesRef.current = zones;
  const sceneRef = useRef(null);
  sceneRef.current = { zones, players, goalkeepers, balls, miniGoals, materials, lines, markers, texts };
  const applyScene = (s) => {
    setZones(s.zones || []);
    setPlayers(s.players || []);
    setGoalkeepers(s.goalkeepers || []);
    setBalls(s.balls || []);
    setMiniGoals(s.miniGoals || []);
    setMaterials(s.materials || []);
    setLines(s.lines || []);
    setMarkers(s.markers || []);
    setTexts(s.texts || []);
  };
  const anim = useAnimation({ getScene: () => sceneRef.current, applyScene });
  const [gifExport, setGifExport] = useState(null); // { progress } | { url, size } | { error }
  // Exporta la animación como GIF: recorre la reproducción, fotografía el campo (SVG) cada 100 ms y codifica.
  const exportGif = async () => {
    const svgEl = svgRef.current;
    const frames = anim.exportFrames();
    if (!svgEl || frames.length < 2) return;
    setGifExport({ progress: 0 });
    setSelectedZoneId(null);
    setActiveObj(null);
    try {
      const vb = svgEl.viewBox.baseVal;
      const w = Math.round((vb.width * 0.5) / 2) * 2, h = Math.round((vb.height * 0.5) / 2) * 2;
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const nextPaint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const capture = () => new Promise((resolve, reject) => {
        const clone = svgEl.cloneNode(true);
        clone.setAttribute("width", w);
        clone.setAttribute("height", h);
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        const img = new Image();
        img.onload = () => { ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h); resolve(ctx.getImageData(0, 0, w, h).data); };
        img.onerror = reject;
        img.src = "data:image/svg+xml;charset=utf-8;base64," + btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(clone))));
      });
      const total = SEGMENT_MS * (frames.length - 1);
      const times = [];
      for (let t = 0; t < total; t += 100) times.push(t);
      times.push(total);
      const out = [];
      for (let i = 0; i < times.length; i++) {
        const { scene } = sceneAt(frames, times[i], 1);
        applyScene(scene);
        await nextPaint();
        const data = await capture();
        out.push({ rgba: data, delayCs: i === 0 ? 40 : i === times.length - 1 ? 100 : 10 });
        setGifExport({ progress: (i + 1) / times.length });
      }
      applyScene(frames[anim.cur] || frames[0]);
      const bytes = encodeGif(out, w, h);
      const blob = new Blob([bytes], { type: "image/gif" });
      setGifExport({ url: URL.createObjectURL(blob), size: bytes.length });
    } catch (err) {
      applyScene(frames[anim.cur] || frames[0]);
      setGifExport({ error: true });
    }
  };
  const closeGif = () => {
    setGifExport((g) => { if (g && g.url) URL.revokeObjectURL(g.url); return null; });
  };
  const selectedZone = zones.find((z) => z.id === selectedZoneId) || null;
  const activeMarker = activeObj?.kind === "marker" ? markers.find((m) => m.id === activeObj.id) || null : null;
  const snapToZoneCenter = useCallback(
    (x, y) => {
      const targets = [];
      if (selectedZone) targets.push(selectedZone);
      if (activeMarker) targets.push(activeMarker);
      if (targets.length === 0) return { x, y };
      let sx = x, sy = y, bestDx = CENTER_SNAP, bestDy = CENTER_SNAP;
      for (const z of targets) {
        const xGuides = [z.x, z.x + z.w / 2, z.x + z.w];
        const yGuides = [z.y, z.y + z.h / 2, z.y + z.h];
        for (const gx of xGuides) {
          const d = Math.abs(x - gx);
          if (d < bestDx) { bestDx = d; sx = gx; }
        }
        for (const gy of yGuides) {
          const d = Math.abs(y - gy);
          if (d < bestDy) { bestDy = d; sy = gy; }
        }
      }
      return { x: sx, y: sy };
    },
    [selectedZone, activeMarker]
  );
  const reloadLibrary = () => {
    setLibraryLoadError(false);
    (async () => {
      try {
        const tasks = await apiGetWithRetry("getTasks", 3);
        setLibrary(Array.isArray(tasks) ? tasks : []);
        setLibraryLoaded(true);
      } catch (err) {
        setLibraryLoadError(true);
      }
    })();
  };
  useEffect(() => { reloadLibrary(); }, []);
  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current) return;
      const p = toSvgPoint(e.clientX, e.clientY);
      const d = dragRef.current;
      const gridOn = viewMode !== "blank";
      const sg = (v) => (gridOn ? snapGrid(v) : v);
      if (d.type === "create") {
        const sx1 = sg(d.startX), sy1 = sg(d.startY), sx2 = sg(p.x), sy2 = sg(p.y);
        setDraftZone({ x: Math.min(sx1, sx2), y: Math.min(sy1, sy2), w: Math.abs(sx2 - sx1), h: Math.abs(sy2 - sy1) });
      } else if (d.type === "moveZone") {
        setZones((zs) =>
          zs.map((z) => (z.id === d.id ? { ...z, x: clamp(sg(p.x - d.offX), 0, VB_W - z.w), y: clamp(sg(p.y - d.offY), 0, VB_H - z.h) } : z))
        );
      } else if (d.type === "resize") {
        setZones((zs) =>
          zs.map((z) => {
            if (z.id !== d.id) return z;
            let { x, y, w, h } = d.orig;
            const sxp = sg(p.x), syp = sg(p.y);
            if (d.corner.includes("e")) w = clamp(sxp - x, MIN_ZONE_PX, VB_W - x);
            if (d.corner.includes("s")) h = clamp(syp - y, MIN_ZONE_PX, VB_H - y);
            if (d.corner.includes("w")) {
              const newX = clamp(sxp, 0, d.orig.x + d.orig.w - MIN_ZONE_PX);
              w = d.orig.x + d.orig.w - newX;
              x = newX;
            }
            if (d.corner.includes("n")) {
              const newY = clamp(syp, 0, d.orig.y + d.orig.h - MIN_ZONE_PX);
              h = d.orig.y + d.orig.h - newY;
              y = newY;
            }
            return { ...z, x, y, w, h };
          })
        );
      } else if (d.type === "movePlayer") {
        setPlayers((ps) =>
          ps.map((pl) => {
            if (pl.id !== d.id) return pl;
            const raw = { x: clamp(p.x - d.offX, -MARGIN + PLAYER_R, VB_W + MARGIN - PLAYER_R), y: clamp(p.y - d.offY, -MARGIN + PLAYER_R, VB_H + MARGIN - PLAYER_R) };
            return { ...pl, ...snapToZoneCenter(raw.x, raw.y) };
          })
        );
      } else if (d.type === "moveBall") {
        setBalls((bs) => bs.map((b) => {
          if (b.id !== d.id) return b;
          const raw = { x: clamp(p.x - d.offX, -MARGIN + 8, VB_W + MARGIN - 8), y: clamp(p.y - d.offY, -MARGIN + 8, VB_H + MARGIN - 8) };
          return { ...b, ...snapToZoneCenter(raw.x, raw.y) };
        }));
      } else if (d.type === "moveKeeper") {
        setGoalkeepers((ks) => ks.map((k) => {
          if (k.id !== d.id) return k;
          const raw = { x: clamp(p.x - d.offX, -MARGIN + PLAYER_R, VB_W + MARGIN - PLAYER_R), y: clamp(p.y - d.offY, -MARGIN + PLAYER_R, VB_H + MARGIN - PLAYER_R) };
          return { ...k, ...snapToZoneCenter(raw.x, raw.y) };
        }));
      } else if (d.type === "moveGoal") {
        setMiniGoals((gs) => gs.map((g) => {
          if (g.id !== d.id) return g;
          const raw = { x: clamp(p.x - d.offX, -MARGIN + 20, VB_W + MARGIN - 20), y: clamp(p.y - d.offY, -MARGIN + 8, VB_H + MARGIN - 8) };
          return { ...g, ...snapToZoneCenter(raw.x, raw.y) };
        }));
      } else if (d.type === "drawLine") {
        setLineDraft({ x1: d.startX, y1: d.startY, x2: p.x, y2: p.y });
      } else if (d.type === "drawMarker") {
        const sx1 = sg(d.startX), sy1 = sg(d.startY), sx2 = sg(p.x), sy2 = sg(p.y);
        setMarkerDraft({ x: Math.min(sx1, sx2), y: Math.min(sy1, sy2), w: Math.abs(sx2 - sx1), h: Math.abs(sy2 - sy1) });
      } else if (d.type === "moveLine") {
        setLines((ls) => ls.map((l) => (l.id === d.id ? { ...l, x1: l.x1 + (p.x - d.lastX), y1: l.y1 + (p.y - d.lastY), x2: l.x2 + (p.x - d.lastX), y2: l.y2 + (p.y - d.lastY) } : l)));
        dragRef.current = { ...d, lastX: p.x, lastY: p.y };
      } else if (d.type === "resizeLineEnd") {
        setLines((ls) => ls.map((l) => (l.id === d.id ? (d.end === 1 ? { ...l, x1: p.x, y1: p.y } : { ...l, x2: p.x, y2: p.y }) : l)));
      } else if (d.type === "moveMarker") {
        setMarkers((ms) => ms.map((m) => (m.id === d.id ? { ...m, x: clamp(sg(p.x - d.offX), -MARGIN, VB_W + MARGIN - m.w), y: clamp(sg(p.y - d.offY), -MARGIN, VB_H + MARGIN - m.h) } : m)));
      } else if (d.type === "moveMaterial") {
        setMaterials((ms) => ms.map((m) => {
          if (m.id !== d.id) return m;
          const raw = { x: clamp(p.x - d.offX, -MARGIN + 10, VB_W + MARGIN - 10), y: clamp(p.y - d.offY, -MARGIN + 10, VB_H + MARGIN - 10) };
          return { ...m, ...snapToZoneCenter(raw.x, raw.y) };
        }));
      } else if (d.type === "moveText") {
        setTexts((ts) => ts.map((t) => (t.id === d.id ? { ...t, x: clamp(p.x - d.offX, -MARGIN, VB_W + MARGIN), y: clamp(p.y - d.offY, -MARGIN, VB_H + MARGIN) } : t)));
      }
    };
    const onUp = () => {
      const d = dragRef.current;
      if (d && d.type === "create") {
        setDraftZone((dz) => {
          if (dz && dz.w >= MIN_ZONE_PX && dz.h >= MIN_ZONE_PX) {
            const id = nextZoneId;
            setZones((zs) => [...zs, { id, ...dz }]);
            setSelectedZoneId(id);
            setNextZoneId((n) => n + 1);
            if (viewMode === "blank") setZoomedZoneId(id);
          } else {
            // Un toque sin arrastrar sobre una zona ya hecha: la selecciona y apaga Manual
            // para que salgan las asas y la cruz roja de eliminar.
            const hit = [...zonesRef.current].reverse().find((z) => d.startX >= z.x && d.startX <= z.x + z.w && d.startY >= z.y && d.startY <= z.y + z.h);
            if (hit) {
              setSelectedZoneId(hit.id);
              setDrawing(false);
            }
          }
          return null;
        });
      }
      if (d && d.type === "drawLine") {
        setLineDraft((ld) => {
          if (ld && Math.hypot(ld.x2 - ld.x1, ld.y2 - ld.y1) >= 10) {
            const id = nextLineId;
            setLines((ls) => [
              ...ls,
              {
                id, ...ld,
                style: lineStyle,
                arrow: drawTool === "arrow" || drawTool === "zigzag",
                color: drawColor,
                curve: drawTool === "line" || drawTool === "arrow" ? lineCurve : false,
                zigzag: drawTool === "zigzag",
              },
            ]);
            setNextLineId((n) => n + 1);
          }
          return null;
        });
      }
      if (d && d.type === "drawMarker") {
        setMarkerDraft((md) => {
          if (md && md.w >= MIN_ZONE_PX && md.h >= MIN_ZONE_PX) {
            const id = nextMarkerId;
            setMarkers((ms) => [...ms, { id, ...md, shape: markerShape, color: drawColor }]);
            setNextMarkerId((n) => n + 1);
          }
          return null;
        });
      }
      dragRef.current = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [toSvgPoint, nextZoneId, drawTool, lineStyle, lineCurve, markerShape, drawColor, nextLineId, nextMarkerId, viewMode, snapToZoneCenter]);
  const startCreate = (e) => {
    if (drawTool === "line" || drawTool === "arrow" || drawTool === "zigzag") {
      const p = toSvgPoint(e.clientX, e.clientY);
      dragRef.current = { type: "drawLine", startX: p.x, startY: p.y };
      setLineDraft({ x1: p.x, y1: p.y, x2: p.x, y2: p.y });
      return;
    }
    if (drawTool === "marker") {
      const p = toSvgPoint(e.clientX, e.clientY);
      dragRef.current = { type: "drawMarker", startX: p.x, startY: p.y };
      setMarkerDraft({ x: p.x, y: p.y, w: 0, h: 0 });
      return;
    }
    if (drawTool === "text") {
      const p = toSvgPoint(e.clientX, e.clientY);
      const id = nextTextId;
      setTexts((ts) => [...ts, { id, x: p.x, y: p.y, content: "Texto", color: drawColor }]);
      setNextTextId((n) => n + 1);
      setActiveObj({ kind: "text", id });
      setEditingTextId(id);
      setEditTextDraft("Texto");
      setDrawTool(null);
      return;
    }
    if (!drawing) {
      setSelectedZoneId(null);
      setActiveObj(null);
      return;
    }
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "create", startX: p.x, startY: p.y };
    setDraftZone({ x: p.x, y: p.y, w: 0, h: 0 });
  };
  const addFullFieldZone = () => {
    const id = nextZoneId;
    setZones((zs) => [...zs, { id, x: 0, y: 0, w: VB_W, h: VB_H }]);
    setSelectedZoneId(id);
    setNextZoneId((n) => n + 1);
  };
  const addHalfFieldZone = () => {
    const id = nextZoneId;
    setZones((zs) => [...zs, { id, x: 0, y: 0, w: VB_W / 2, h: VB_H }]);
    setSelectedZoneId(id);
    setNextZoneId((n) => n + 1);
  };
  const startMoveZone = (zone) => (e) => {
    e.stopPropagation();
    setSelectedZoneId(zone.id);
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveZone", id: zone.id, offX: p.x - zone.x, offY: p.y - zone.y };
  };
  const startResize = (zone, corner) => (e) => {
    e.stopPropagation();
    dragRef.current = { type: "resize", id: zone.id, corner, orig: { ...zone } };
  };
  const removeZone = (id) => {
    setZones((zs) => zs.filter((z) => z.id !== id));
    setSelectedZoneId((sel) => (sel === id ? null : sel));
    setZoomedZoneId((z) => (z === id ? null : z));
  };
  const duplicateZone = () => {
    const z = zones.find((z) => z.id === selectedZoneId);
    if (!z) return;
    const id = nextZoneId;
    const nx = clamp(z.x + 20, 0, VB_W - z.w);
    const ny = clamp(z.y + 20, 0, VB_H - z.h);
    setZones((zs) => [...zs, { id, x: nx, y: ny, w: z.w, h: z.h }]);
    setSelectedZoneId(id);
    setNextZoneId((n) => n + 1);
  };
  const setZoneDimensionMeters = (axis, meters) => {
    if (!selectedZoneId || !Number.isFinite(meters) || meters <= 0) return;
    setZones((zs) =>
      zs.map((z) => {
        if (z.id !== selectedZoneId) return z;
        const px = clamp(meters * SCALE, MIN_ZONE_PX, axis === "w" ? VB_W - z.x : VB_H - z.y);
        return { ...z, [axis]: px };
      })
    );
  };
  const startMovePlayer = (id) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "player", id });
    const pl = players.find((p) => p.id === id);
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "movePlayer", id, offX: p.x - pl.x, offY: p.y - pl.y };
  };
  const startMoveBall = (id) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "ball", id });
    const b = balls.find((x) => x.id === id);
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveBall", id, offX: p.x - b.x, offY: p.y - b.y };
  };
  const startMoveGoal = (id) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "goal", id });
    const g = miniGoals.find((x) => x.id === id);
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveGoal", id, offX: p.x - g.x, offY: p.y - g.y };
  };
  const addPlayer = (team) => {
    const cx = zones.find((z) => z.id === selectedZoneId);
    const base = cx ? { x: cx.x + cx.w / 2, y: cx.y + cx.h / 2 } : { x: VB_W / 2, y: VB_H / 2 };
    setPlayers((ps) => [...ps, { id: nextId, team, role: team === "comodin" ? "poseedor" : newRole, pos: newPos, x: base.x + ((ps.length * 17) % 80) - 40, y: base.y + ((ps.length * 11) % 60) - 30 }]);
    setNextId((n) => n + 1);
  };
  const removePlayer = (id) => setPlayers((ps) => ps.filter((p) => p.id !== id));
  const [rolePrompt, setRolePrompt] = useState(null);
  // Al tocar el aro se pregunta el alcance; el comodín siempre ataca y no se puede cambiar.
  const toggleRolePlayer = (id) => {
    const p = players.find((q) => q.id === id);
    if (!p || p.team === "comodin") return;
    setRolePrompt({ id });
  };
  const applyRoleChange = (scope) => {
    const p = rolePrompt ? players.find((q) => q.id === rolePrompt.id) : null;
    setRolePrompt(null);
    if (!p || !scope) return;
    const role = p.role === "poseedor" ? "defensor" : "poseedor";
    const targets = players.filter((q) => q.team !== "comodin" && (scope === "team" ? q.team === p.team : q.id === p.id));
    const ids = new Set(targets.map((q) => q.id));
    setPlayers((ps) => ps.map((q) => (ids.has(q.id) ? { ...q, role } : q)));
    targets.forEach((q) => anim.propagateRole(q.id, role));
  };
  const startEditPlayerPos = (p) => {
    setEditingPlayerPosId(p.id);
    setPlayerPosDraft(p.pos || "");
  };
  const setPlayerPos = (pos) => {
    setPlayers((ps) => ps.map((p) => (p.id === editingPlayerPosId ? { ...p, pos } : p)));
    setEditingPlayerPosId(null);
  };
  const commitPlayerPos = () => {
    setPlayers((ps) => ps.map((p) => (p.id === editingPlayerPosId ? { ...p, pos: playerPosDraft.trim().slice(0, 4).toUpperCase() } : p)));
    setEditingPlayerPosId(null);
  };
  const addBall = () => {
    setBalls((bs) => [...bs, { id: nextBallId, x: VB_W / 2, y: VB_H / 2 }]);
    setNextBallId((n) => n + 1);
  };
  const removeBall = (id) => setBalls((bs) => bs.filter((b) => b.id !== id));
  const startMoveKeeper = (id) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "keeper", id });
    const k = goalkeepers.find((x) => x.id === id);
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveKeeper", id, offX: p.x - k.x, offY: p.y - k.y };
  };
  const addGoalkeeper = () => {
    const cx = zones.find((z) => z.id === selectedZoneId);
    const base = cx ? { x: cx.x + cx.w / 2, y: cx.y + cx.h / 2 } : { x: VB_W / 2, y: VB_H / 2 };
    setGoalkeepers((ks) => [...ks, { id: nextKeeperId, x: base.x + ((ks.length * 15) % 50) - 25, y: base.y + ((ks.length * 10) % 40) - 20 }]);
    setNextKeeperId((n) => n + 1);
  };
  const removeGoalkeeper = (id) => setGoalkeepers((ks) => ks.filter((k) => k.id !== id));
  const addMiniGoal = () => {
    const cx = zones.find((z) => z.id === selectedZoneId);
    const base = cx ? { x: cx.x + cx.w / 2, y: cx.y - 20 } : { x: VB_W / 2, y: VB_H / 2 - 100 };
    setMiniGoals((gs) => [...gs, { id: nextGoalId, ...base, rotation: 0 }]);
    setNextGoalId((n) => n + 1);
  };
  const removeMiniGoal = (id) => setMiniGoals((gs) => gs.filter((g) => g.id !== id));
  const rotateMiniGoal = (id) => setMiniGoals((gs) => gs.map((g) => (g.id === id ? { ...g, rotation: ((g.rotation || 0) + 45) % 360 } : g)));
  const startMoveLine = (id) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "line", id });
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveLine", id, lastX: p.x, lastY: p.y };
  };
  const startResizeLineEnd = (id, end) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "line", id });
    dragRef.current = { type: "resizeLineEnd", id, end };
  };
  const removeLine = (id) => setLines((ls) => ls.filter((l) => l.id !== id));
  const flipLine = (id) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, x1: l.x2, y1: l.y2, x2: l.x1, y2: l.y1 } : l)));
  const rotateLine = (id) =>
    setLines((ls) =>
      ls.map((l) => {
        if (l.id !== id) return l;
        const cx = (l.x1 + l.x2) / 2, cy = (l.y1 + l.y2) / 2;
        const rad = (15 * Math.PI) / 180;
        const rot = (px, py) => ({
          x: cx + (px - cx) * Math.cos(rad) - (py - cy) * Math.sin(rad),
          y: cy + (px - cx) * Math.sin(rad) + (py - cy) * Math.cos(rad),
        });
        const p1 = rot(l.x1, l.y1), p2 = rot(l.x2, l.y2);
        return { ...l, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
      })
    );
  const startMoveMarker = (marker) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "marker", id: marker.id });
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveMarker", id: marker.id, offX: p.x - marker.x, offY: p.y - marker.y };
  };
  const removeMarker = (id) => setMarkers((ms) => ms.filter((m) => m.id !== id));
  const rotateMarker = (id) => setMarkers((ms) => ms.map((m) => (m.id === id ? { ...m, rotation: ((m.rotation || 0) + 45) % 360 } : m)));
  const startMoveMaterial = (id) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "material", id });
    const m = materials.find((x) => x.id === id);
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveMaterial", id, offX: p.x - m.x, offY: p.y - m.y };
  };
  const addMaterial = (type) => {
    const cx = zones.find((z) => z.id === selectedZoneId);
    const base = cx ? { x: cx.x + cx.w / 2, y: cx.y + cx.h / 2 } : { x: VB_W / 2, y: VB_H / 2 };
    const color = type === "cone" || type === "pole" ? materialColor : undefined;
    setMaterials((ms) => [...ms, { id: nextMaterialId, type, color, x: base.x + ((ms.length * 13) % 60) - 30, y: base.y + ((ms.length * 9) % 40) - 20, rotation: 0 }]);
    setNextMaterialId((n) => n + 1);
  };
  // Cambia el color: si hay un cono/pica seleccionado en ese momento, lo recolorea directamente;
  // si no, solo actualiza el color por defecto para el próximo que se coloque.
  const pickMaterialColor = (c) => {
    setMaterialColor(c);
    if (activeObj?.kind === "material") {
      setMaterials((ms) => ms.map((m) => (m.id === activeObj.id && (m.type === "cone" || m.type === "pole") ? { ...m, color: c } : m)));
    }
  };
  const removeMaterial = (id) => setMaterials((ms) => ms.filter((m) => m.id !== id));
  const startMoveText = (id) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "text", id });
    const t = texts.find((x) => x.id === id);
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveText", id, offX: p.x - t.x, offY: p.y - t.y };
  };
  const removeText = (id) => setTexts((ts) => ts.filter((t) => t.id !== id));
  const startEditText = (t) => {
    setEditingTextId(t.id);
    setEditTextDraft(t.content);
  };
  const commitEditText = () => {
    setTexts((ts) => ts.map((t) => (t.id === editingTextId ? { ...t, content: editTextDraft.trim() || "Texto" } : t)));
    setEditingTextId(null);
  };
  const rotateMaterial = (id) => setMaterials((ms) => ms.map((m) => (m.id === id ? { ...m, rotation: ((m.rotation || 0) + 45) % 360 } : m)));
  const persistLibrary = async (lib) => {
    try {
      const res = await apiPost("setTasks", { tasks: lib });
      if (!res || res.error) { setLibError("No se pudo guardar la biblioteca."); return false; }
      return true;
    } catch (err) {
      setLibError("No se pudo guardar la biblioteca (sin conexión con el servidor).");
      return false;
    }
  };
  const saveCurrentTask = async () => {
    setLibBusy(true);
    setLibError(null);
    try {
      const fresh = await fetchFreshListOrNull("getTasks");
      if (fresh === null) {
        setLibError("No se pudo comprobar la biblioteca antes de guardar (sin conexión). No se ha guardado nada todavía: inténtalo de nuevo.");
        return;
      }
      const demands = [...new Set(zones.map((z) => computeStats(z, players, thresholds).quadrant).filter(Boolean))];
      const maxTeamPlayers = Math.max(0, ...zones.map((z) => computeStats(z, players, thresholds).teamCount || 0));
      const task = {
        id: Date.now(),
        name: saveNameDraft.trim() || `Tarea ${new Date().toLocaleDateString("es-ES")}`,
        savedAt: Date.now(),
        summary: {
          zoneCount: zones.length,
          dims: zones.map((z) => `${(z.w / SCALE).toFixed(1)}×${(z.h / SCALE).toFixed(1)}m`),
          demands,
          maxTeamPlayers,
          playerTotal: players.length,
        },
        data: { zones, players, goalkeepers, balls, miniGoals, lines, markers, materials, texts, frames: anim.exportFrames() },
      };
      const newLib = [task, ...fresh];
      const ok = await persistLibrary(newLib);
      if (ok) {
        setLibrary(newLib);
        setLoadedTaskId(task.id);
        setShowSaveForm(false);
        setSaveNameDraft("");
      }
    } finally {
      setLibBusy(false);
    }
  };
  const loadedTask = loadedTaskId ? library.find((t) => t.id === loadedTaskId) || null : null;
  const overwriteCurrentTask = async () => {
    if (!loadedTaskId) return;
    setLibBusy(true);
    setLibError(null);
    try {
      const fresh = await fetchFreshListOrNull("getTasks");
      if (fresh === null) {
        setLibError("No se pudo comprobar la biblioteca antes de guardar (sin conexión). No se ha sobrescrito nada: inténtalo de nuevo.");
        return;
      }
      if (!fresh.some((t) => t.id === loadedTaskId)) {
        setLibError("Esta tarea ya no existe en la biblioteca (puede que otra persona la haya eliminado). Recarga la biblioteca antes de seguir.");
        return;
      }
      const demands = [...new Set(zones.map((z) => computeStats(z, players, thresholds).quadrant).filter(Boolean))];
      const maxTeamPlayers = Math.max(0, ...zones.map((z) => computeStats(z, players, thresholds).teamCount || 0));
      const newLib = fresh.map((t) =>
        t.id === loadedTaskId
          ? {
              ...t,
              savedAt: Date.now(),
              summary: {
                zoneCount: zones.length,
                dims: zones.map((z) => `${(z.w / SCALE).toFixed(1)}×${(z.h / SCALE).toFixed(1)}m`),
                demands,
                maxTeamPlayers,
                playerTotal: players.length,
              },
              data: { zones, players, goalkeepers, balls, miniGoals, lines, markers, materials, texts, frames: anim.exportFrames() },
            }
          : t
      );
      const ok = await persistLibrary(newLib);
      if (ok) {
        setLibrary(newLib);
        setShowSaveForm(false);
      }
    } finally {
      setLibBusy(false);
    }
  };
  const loadTask = (task) => {
    const d = task.data || {};
    setZones(d.zones || []);
    setPlayers(d.players || []);
    setBalls(d.balls || []);
    setGoalkeepers(d.goalkeepers || []);
    setMiniGoals(d.miniGoals || []);
    setLines(d.lines || []);
    setMarkers(d.markers || []);
    setMaterials(d.materials || []);
    setTexts(d.texts || []);
    anim.loadFrames(d.frames);
    setSelectedZoneId(null);
    setActiveObj(null);
    setLoadedTaskId(task.id);
    setShowLibrary(false);
  };
  const deleteTask = async (id) => {
    setLibError(null);
    const fresh = await fetchFreshListOrNull("getTasks");
    if (fresh === null) {
      setLibError("No se pudo comprobar la biblioteca antes de borrar (sin conexión). No se ha borrado nada: inténtalo de nuevo.");
      return;
    }
    const newLib = fresh.filter((t) => t.id !== id);
    const ok = await persistLibrary(newLib);
    if (ok) {
      setLibrary(newLib);
      if (loadedTaskId === id) setLoadedTaskId(null);
    }
  };
  const renameTask = async (id, newName) => {
    const name = newName.trim();
    if (!name) return;
    setLibError(null);
    const fresh = await fetchFreshListOrNull("getTasks");
    if (fresh === null) {
      setLibError("No se pudo comprobar la biblioteca antes de renombrar (sin conexión). No se ha renombrado nada: inténtalo de nuevo.");
      return;
    }
    const newLib = fresh.map((t) => (t.id === id ? { ...t, name } : t));
    const ok = await persistLibrary(newLib);
    if (ok) setLibrary(newLib);
  };
  const filteredLibrary = library.filter((t) => {
    if (libFilter.demand !== "all" && !t.summary.demands.includes(libFilter.demand)) return false;
    if (libFilter.minPlayers && t.summary.maxTeamPlayers < Number(libFilter.minPlayers)) return false;
    if (libFilter.maxPlayers && t.summary.maxTeamPlayers > Number(libFilter.maxPlayers)) return false;
    return true;
  });
  const roundRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const exportPNG = (includeData) => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    setPngUrl("loading");
    const scale = 3;
    const clone = svgEl.cloneNode(true);
    clone.setAttribute("width", VB_W * scale);
    clone.setAttribute("height", VB_H * scale);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const svgString = new XMLSerializer().serializeToString(clone);
    const svgData = "data:image/svg+xml;charset=utf-8;base64," + btoa(unescape(encodeURIComponent(svgString)));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = VB_W * scale;
      canvas.height = VB_H * scale;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      if (includeData && selectedZone && stats) {
        const pad = 16 * scale;
        const lineH = 26 * scale;
        const lines = [
          `Área: ${stats.areaM2.toFixed(0)} m²  ·  EII: ${stats.eii !== null ? stats.eii.toFixed(1) : "—"} m²/jug`,
          `Jugadores/equipo: ${stats.teamCount || "—"}   Dentro: ${stats.inside.length}`,
          `Rol: 🟢 ${stats.poseedores} atacan · 🔴 ${stats.defensores} defienden`,
          `Demanda: ${stats.quadrant ? QUADRANT_LABEL[stats.quadrant] : "—"}`,
        ];
        const panelW = 440 * scale;
        const panelH = pad * 2 + lines.length * lineH;
        const x = canvas.width - panelW - 14 * scale;
        const y = canvas.height - panelH - 14 * scale;
        ctx.fillStyle = "rgba(15,23,42,0.9)";
        ctx.strokeStyle = stats.quadrant ? QUADRANT_COLOR[stats.quadrant] : "#475569";
        ctx.lineWidth = 2 * scale;
        roundRect(ctx, x, y, panelW, panelH, 10 * scale);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.font = `${17 * scale}px ui-monospace, monospace`;
        ctx.textBaseline = "middle";
        lines.forEach((t, i) => ctx.fillText(t, x + pad, y + pad + (i + 0.5) * lineH));
      }
      try {
        setPngUrl(canvas.toDataURL("image/png"));
      } catch (err) {
        setPngUrl("error");
      }
    };
    img.onerror = () => setPngUrl("error");
    img.src = svgData;
  };
  const reset = () => {
    anim.clearAll();
    setZones([]);
    setSelectedZoneId(null);
    setNextZoneId(1);
    setPlayers([]);
    setNextId(1);
    setBalls([]);
    setNextBallId(1);
    setGoalkeepers([]);
    setNextKeeperId(1);
    setMiniGoals([]);
    setNextGoalId(1);
    setLines([]);
    setNextLineId(1);
    setLineDraft(null);
    setMarkers([]);
    setNextMarkerId(1);
    setMarkerDraft(null);
    setMaterials([]);
    setNextMaterialId(1);
    setTexts([]);
    setNextTextId(1);
    setEditingTextId(null);
    setDrawTool(null);
    setActiveObj(null);
    setPngUrl(null);
    setLoadedTaskId(null);
    setZoomedZoneId(null);
  };
  const stats = computeStats(selectedZone, players, thresholds);
  useEffect(() => {
    if (selectedZone) {
      setDimDraft({ w: (selectedZone.w / SCALE).toFixed(1), h: (selectedZone.h / SCALE).toFixed(1) });
    }
  }, [selectedZoneId]);
  const commitDim = (axis) => {
    if (!selectedZone) return;
    const raw = Number(dimDraft[axis]);
    if (!Number.isFinite(raw) || raw <= 0) {
      setDimDraft((d) => ({ ...d, [axis]: (selectedZone[axis] / SCALE).toFixed(1) }));
      return;
    }
    const maxM = axis === "w" ? (VB_W - selectedZone.x) / SCALE : (VB_H - selectedZone.y) / SCALE;
    const clampedM = Math.min(Math.max(raw, MIN_ZONE_PX / SCALE), maxM);
    setZoneDimensionMeters(axis, clampedM);
    setDimDraft((d) => ({ ...d, [axis]: clampedM.toFixed(1) }));
  };
  useEffect(() => {
    if (activeMarker) {
      setMarkerDimDraft({ w: (activeMarker.w / SCALE).toFixed(1), h: (activeMarker.h / SCALE).toFixed(1) });
    }
  }, [activeObj?.kind, activeObj?.id]);
  const commitMarkerDim = (axis) => {
    if (!activeMarker) return;
    const raw = Number(markerDimDraft[axis]);
    if (!Number.isFinite(raw) || raw <= 0) {
      setMarkerDimDraft((d) => ({ ...d, [axis]: (activeMarker[axis] / SCALE).toFixed(1) }));
      return;
    }
    const clampedPx = Math.max(raw * SCALE, MIN_ZONE_PX);
    setMarkers((ms) => ms.map((m) => (m.id === activeMarker.id ? { ...m, [axis]: clampedPx } : m)));
    setMarkerDimDraft((d) => ({ ...d, [axis]: (clampedPx / SCALE).toFixed(1) }));
  };
  const toggleMarkerCountsData = () => {
    if (!activeMarker) return;
    setMarkers((ms) => ms.map((m) => (m.id === activeMarker.id ? { ...m, countsData: !m.countsData } : m)));
  };
  const activeMarkerStats = activeMarker?.countsData ? computeStats(activeMarker, players, thresholds) : null;
  // Si hay zona seleccionada Y subzona con datos activados a la vez, se deja elegir cuál ver;
  // si solo hay una de las dos disponibles, se muestra esa directamente.
  const dualDataAvailable = !!selectedZone && !!activeMarkerStats;
  const effectiveSource = dualDataAvailable ? sidebarSource : selectedZone ? "zone" : activeMarkerStats ? "marker" : null;
  const dStats = effectiveSource === "marker" ? activeMarkerStats : stats;
  const distTag = (active, gateOk, distOk) => (active ? "Activa" : gateOk && !distOk ? "Forma" : "—");
  const variables = stats
    ? [
        { key: "dist", label: "Distancia total", tag: stats.quadrant === "resistencia" ? "Dominante" : "—" },
        { key: "acel", label: "Acel. / Decel.", tag: stats.quadrant === "fuerza" ? "Dominante" : "—" },
        { key: "hsr", label: "HSR", tag: distTag(stats.hsrActive, stats.quadrant === "velocidad", stats.hsrActive) },
        { key: "sprint", label: "Sprint", tag: distTag(stats.sprintActive, stats.quadrant === "velocidad", stats.sprintActive) },
        { key: "velmax", label: "Vel. máxima", tag: distTag(stats.velmaxActive, stats.quadrant === "velocidad", stats.velmaxActive) },
      ]
    : [];
  const dVariables = dStats
    ? [
        { key: "dist", label: "Distancia total", tag: dStats.quadrant === "resistencia" ? "Dominante" : "—" },
        { key: "acel", label: "Acel. / Decel.", tag: dStats.quadrant === "fuerza" ? "Dominante" : "—" },
        { key: "hsr", label: "HSR", tag: distTag(dStats.hsrActive, dStats.quadrant === "velocidad", dStats.hsrActive) },
        { key: "sprint", label: "Sprint", tag: distTag(dStats.sprintActive, dStats.quadrant === "velocidad", dStats.sprintActive) },
        { key: "velmax", label: "Vel. máxima", tag: distTag(dStats.velmaxActive, dStats.quadrant === "velocidad", dStats.velmaxActive) },
      ]
    : [];
  const iconBtn = "flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-lg text-[10px] font-medium border transition min-w-[56px]";
  const iconBtnOff = "bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-300";
  const iconBtnOn = "bg-emerald-600 border-emerald-500 text-white";
  if (users === null || showNewRecoveryCode || !authedUser) return <AuthGate {...auth} />;
  return (
    <div className={`h-screen w-full bg-slate-950 text-slate-100 font-sans flex flex-col overflow-hidden ${theme === "light" ? "theme-light" : ""}`}>
      <style>{`
        .bg-slate-950 { background-color: #060D1A !important; }
        .bg-slate-900 { background-color: #0E1E35 !important; }
        .bg-slate-900\\/80 { background-color: rgba(14,30,53,0.92) !important; }
        .bg-slate-900\\/60 { background-color: rgba(14,30,53,0.78) !important; }
        .bg-slate-800 { background-color: #122440 !important; }
        .bg-slate-800\\/60 { background-color: rgba(18,36,64,0.6) !important; }
        .bg-slate-800\\/50 { background-color: rgba(18,36,64,0.5) !important; }
        .bg-slate-800\\/40 { background-color: rgba(18,36,64,0.4) !important; }
        .bg-slate-700 { background-color: #1A3050 !important; }
        .border-slate-700, .border-slate-800 { border-color: #1A3050 !important; }
        .border-slate-500 { border-color: #4A6680 !important; }
        .hover\\:border-slate-500:hover { border-color: #4A6680 !important; }
        .text-slate-100, .text-slate-200, .text-slate-300 { color: #F0F4FF !important; }
        .text-slate-400 { color: #8BA4C0 !important; }
        .text-slate-500, .text-slate-600 { color: #4A6680 !important; }
        .hover\\:text-slate-200:hover { color: #F0F4FF !important; }
        .text-emerald-400, .text-emerald-500 { color: #F5C518 !important; }
        .bg-emerald-600 { background-color: #F5C518 !important; }
        .hover\\:bg-emerald-500:hover { background-color: #f8d34e !important; }
        .border-emerald-400, .border-emerald-500, .border-emerald-600 { border-color: #F5C518 !important; }
        .hover\\:border-emerald-600:hover { border-color: #F5C518 !important; }
        .bg-emerald-600.text-white, .hover\\:bg-emerald-500.text-white { color: #060D1A !important; }
        .text-amber-400, .text-amber-400\\/90 { color: #F97316 !important; }
        .text-rose-300, .text-rose-400 { color: #EF4444 !important; }
        .bg-rose-700, .hover\\:bg-rose-700:hover { background-color: #EF4444 !important; }
      `}</style>
      <header className="shrink-0 px-3 py-1.5 border-b border-slate-800 flex items-center gap-3">
        <h1 className="text-base font-semibold tracking-tight text-emerald-400">Pizarra Técnica</h1>
        {loadedTask && (
          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 truncate max-w-[160px]" title={`Editando: ${loadedTask.name}`}>
            📝 {loadedTask.name}
          </span>
        )}
        {zoomedZone && (
          <button onClick={() => setZoomedZoneId(null)} className="text-[11px] px-2 py-0.5 rounded bg-emerald-700 text-white font-medium">
            🔍 Salir del zoom
          </button>
        )}
        <span className="text-[10px] text-slate-500 uppercase tracking-widest hidden md:inline">Diseñador de tareas · Sub-19 · Tabla 4.2, Castellano &amp; Casamichana (2016)</span>
        <div className="ml-auto flex items-center gap-1.5">
          {authedUser?.isAdmin && (
            <button onClick={() => setShowUserAdmin(true)} className="px-2.5 py-1.5 rounded-md border text-xs font-medium bg-slate-900 border-slate-700 hover:border-emerald-600">
              Usuarios
            </button>
          )}
          <button onClick={() => setAuthedUser(null)} className="px-2.5 py-1.5 rounded-md border text-xs font-medium bg-slate-900 border-slate-700 hover:border-slate-500" title={authedUser?.name}>
            Salir
          </button>
          <button onClick={() => setShowSaveForm((v) => !v)} className={`px-2.5 py-1.5 rounded-md border text-xs font-medium ${showSaveForm ? "bg-slate-700 border-slate-500" : "bg-slate-900 border-slate-700 hover:border-emerald-600"}`}>
            Guardar
          </button>
          <button onClick={toggleTheme} title="Cambiar entre tema claro y oscuro" className="px-2.5 py-1.5 rounded-md border text-xs font-medium bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-300">
            {theme === "light" ? "🌙 Oscuro" : "☀ Claro"}
          </button>
          <button onClick={() => setShowLibrary(true)} className="px-2.5 py-1.5 rounded-md border text-xs font-medium bg-slate-900 border-slate-700 hover:border-emerald-600">
            Biblioteca {library.length > 0 && <span className="text-emerald-400">({library.length})</span>}
          </button>
          <label className="flex items-center gap-1 text-[10px] text-slate-400 select-none" title="Incluir el panel de datos de la zona seleccionada en la imagen exportada">
            <input type="checkbox" checked={exportIncludeData} onChange={(e) => setExportIncludeData(e.target.checked)} />
            +Datos
          </label>
          <button onClick={() => exportPNG(exportIncludeData)} className="p-1.5 rounded-md border bg-slate-900 border-slate-700 hover:border-emerald-600" title="Exportar como PNG">
            <Download size={15} />
          </button>
          <button onClick={() => setShowInfo((v) => !v)} className={`p-1.5 rounded-md border ${showInfo ? "bg-slate-700 border-slate-500" : "bg-slate-900 border-slate-700"}`} title="Fuentes">
            <Info size={15} />
          </button>
          <button onClick={() => setShowSettings((v) => !v)} className={`p-1.5 rounded-md border ${showSettings ? "bg-slate-700 border-slate-500" : "bg-slate-900 border-slate-700"}`} title="Ajustes">
            <Settings2 size={15} />
          </button>
        </div>
      </header>
      {showSaveForm && (
        <div className="shrink-0 px-3 py-2 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center gap-2 text-xs">
          {loadedTask && (
            <>
              <span className="text-slate-400">Editando "<b className="text-slate-200">{loadedTask.name}</b>":</span>
              <button onClick={overwriteCurrentTask} disabled={libBusy} className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50">
                {libBusy ? "Guardando…" : "Sobrescribir cambios"}
              </button>
              <span className="text-slate-600">o</span>
            </>
          )}
          <span className="text-slate-400">{loadedTask ? "Guardar como nueva:" : "Nombre de la tarea:"}</span>
          <input
            type="text" autoFocus value={saveNameDraft}
            onChange={(e) => setSaveNameDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") saveCurrentTask(); }}
            placeholder={`Tarea ${new Date().toLocaleDateString("es-ES")}`}
            className="flex-1 max-w-xs bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100"
          />
          <button onClick={saveCurrentTask} disabled={libBusy} className="px-2.5 py-1 rounded-md bg-slate-700 hover:border-emerald-600 text-slate-200 font-medium disabled:opacity-50">
            {libBusy ? "Guardando…" : "Guardar como nueva"}
          </button>
          <button onClick={() => setShowSaveForm(false)} className="text-slate-400 hover:text-slate-200">✕</button>
        </div>
      )}
      {editingTextId !== null && (
        <div className="shrink-0 px-3 py-2 bg-slate-900/80 border-b border-slate-800 flex items-center gap-2 text-xs">
          <span className="text-slate-400">Texto:</span>
          <input
            type="text" autoFocus value={editTextDraft}
            onChange={(e) => setEditTextDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") commitEditText(); }}
            className="flex-1 max-w-xs bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100"
          />
          <button onClick={commitEditText} className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-medium">Aceptar</button>
          <button onClick={() => setEditingTextId(null)} className="text-slate-400 hover:text-slate-200">✕</button>
        </div>
      )}
      {editingPlayerPosId !== null && (
        <div className="shrink-0 px-3 py-2 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400">Posición:</span>
          {POSITIONS.map((pp) => (
            <button key={pp} onClick={() => setPlayerPos(pp)} className={`px-2.5 py-1 rounded-md border font-semibold ${players.find((q) => q.id === editingPlayerPosId)?.pos === pp ? "bg-emerald-600 border-emerald-500 text-white" : "bg-slate-800 border-slate-700 text-slate-200 hover:border-slate-500"}`}>{pp}</button>
          ))}
          <button onClick={() => setPlayerPos("")} className="px-2.5 py-1 rounded-md border bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500">Sin posición</button>
          <button onClick={() => setEditingPlayerPosId(null)} className="text-slate-400 hover:text-slate-200 ml-1">✕</button>
        </div>
      )}
      {gifExport && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => { if (!("progress" in gifExport)) closeGif(); }}>
          <div className="bg-slate-900 rounded-lg border border-slate-700 max-w-full max-h-full flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
              <span className="text-sm font-medium text-slate-200">
                {"progress" in gifExport ? `Generando GIF… ${Math.round(gifExport.progress * 100)}%` : gifExport.error ? "No se pudo generar el GIF" : `Animación GIF · ${(gifExport.size / 1048576).toFixed(1)} MB`}
              </span>
              {!("progress" in gifExport) && <button onClick={closeGif} className="text-slate-400 hover:text-slate-200">✕</button>}
            </div>
            <div className="p-3 overflow-auto flex flex-col items-center gap-3 min-h-[120px] justify-center">
              {"progress" in gifExport && <div className="w-64 h-2 bg-slate-800 rounded"><div className="h-2 bg-emerald-500 rounded" style={{ width: `${Math.round(gifExport.progress * 100)}%` }} /></div>}
              {gifExport.url && (
                <>
                  <img src={gifExport.url} alt="Animación" className="max-w-full max-h-[60vh]" />
                  <a href={gifExport.url} download="animacion.gif" className="px-3 py-2 rounded-md bg-emerald-600 text-white text-sm">Descargar GIF</a>
                  <span className="text-[11px] text-slate-400">También puedes mantener pulsada la imagen para guardarla o compartirla.</span>
                </>
              )}
              {gifExport.error && <span className="text-sm text-slate-300">Inténtalo de nuevo. Si falla otra vez, prueba con menos fotogramas.</span>}
            </div>
          </div>
        </div>
      )}
      {rolePrompt && (() => {
        const p = players.find((q) => q.id === rolePrompt.id);
        const teamLabel = p ? (TEAMS.find((t) => t.key === p.team)?.label || p.team) : "";
        const next = p && p.role === "poseedor" ? "Defensa" : "Ataque";
        return (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setRolePrompt(null)}>
            <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 w-72 space-y-2" onClick={(e) => e.stopPropagation()}>
              <p className="text-sm text-slate-200 font-medium">Cambiar a {next}</p>
              <p className="text-[11px] text-slate-400">Se aplica desde este fotograma en adelante.</p>
              <button onClick={() => applyRoleChange("one")} className="w-full px-3 py-2 rounded-md bg-emerald-600 text-white text-sm">Solo este jugador</button>
              <button onClick={() => applyRoleChange("team")} className="w-full px-3 py-2 rounded-md bg-slate-700 text-slate-100 text-sm">Todo el equipo {teamLabel}</button>
              <button onClick={() => applyRoleChange(null)} className="w-full px-3 py-2 rounded-md bg-slate-800 text-slate-300 text-sm">Cancelar</button>
            </div>
          </div>
        );
      })()}
      {activeMarker && (
        <div className="shrink-0 px-3 py-2 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400">Marca — Ancho (m):</span>
          <input
            type="number" step="0.5" min="0.3" value={markerDimDraft.w}
            onChange={(e) => setMarkerDimDraft((d) => ({ ...d, w: e.target.value }))}
            onBlur={() => commitMarkerDim("w")}
            onKeyDown={(e) => { if (e.key === "Enter") { commitMarkerDim("w"); e.target.blur(); } }}
            className="w-16 bg-slate-800 border border-slate-700 rounded px-1.5 py-1 text-slate-100"
          />
          <span className="text-slate-400">Alto (m):</span>
          <input
            type="number" step="0.5" min="0.3" value={markerDimDraft.h}
            onChange={(e) => setMarkerDimDraft((d) => ({ ...d, h: e.target.value }))}
            onBlur={() => commitMarkerDim("h")}
            onKeyDown={(e) => { if (e.key === "Enter") { commitMarkerDim("h"); e.target.blur(); } }}
            className="w-16 bg-slate-800 border border-slate-700 rounded px-1.5 py-1 text-slate-100"
          />
          <span className="text-slate-400 ml-1">Color:</span>
          <div className="flex items-center gap-1">
            {COLOR_PALETTE.map((c) => (
              <button
                key={c}
                onClick={() => setMarkers((ms) => ms.map((m) => (m.id === activeMarker.id ? { ...m, color: c } : m)))}
                title="Color de la marca"
                className="w-5 h-5 rounded-full"
                style={{ background: c, outline: (activeMarker.color || "#f97316") === c ? "2px solid #34d399" : "1px solid #475569", outlineOffset: 1 }}
              />
            ))}
          </div>
          <label className="flex items-center gap-1.5 text-slate-400 select-none ml-2">
            <input type="checkbox" checked={!!activeMarker.countsData} onChange={toggleMarkerCountsData} />
            Contar datos (EII) de esta subzona
          </label>
          {activeMarkerStats && (
            <span className="text-emerald-400 font-mono text-[11px]">
              {activeMarkerStats.eii !== null ? `${activeMarkerStats.eii.toFixed(1)} m²/jug` : "—"} · {activeMarkerStats.quadrant ? QUADRANT_LABEL[activeMarkerStats.quadrant] : "sin jug."}
            </span>
          )}
        </div>
      )}
      {pngUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setPngUrl(null)}>
          <div className="bg-slate-900 rounded-lg border border-slate-700 max-w-full max-h-full flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
              <span className="text-sm font-medium text-slate-200">
                {pngUrl === "loading" ? "Generando imagen…" : pngUrl === "error" ? "Error al generar" : "Vista previa PNG"}
              </span>
              <button onClick={() => setPngUrl(null)} className="text-slate-400 hover:text-slate-200">✕</button>
            </div>
            <div className="p-3 overflow-auto flex items-center justify-center min-h-[200px]">
              {pngUrl === "loading" && <span className="text-slate-400 text-sm">Un momento…</span>}
              {pngUrl === "error" && <span className="text-rose-300 text-sm">No se pudo generar la imagen. Prueba de nuevo.</span>}
              {pngUrl !== "loading" && pngUrl !== "error" && (
                <img src={pngUrl} alt="Vista previa de la tarea" className="max-w-full max-h-[65vh] object-contain rounded" />
              )}
            </div>
            {pngUrl !== "loading" && pngUrl !== "error" && (
              <div className="px-3 py-2 border-t border-slate-800 flex items-center gap-3">
                <a
                  href={pngUrl}
                  download={`tarea-eii-${Date.now()}.png`}
                  className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium"
                >
                  Descargar PNG
                </a>
                <span className="text-[10px] text-slate-500">Si no descarga solo, mantén pulsado sobre la imagen y elige "Guardar imagen".</span>
              </div>
            )}
          </div>
        </div>
      )}
      {showInfo && (
        <div className="shrink-0 px-3 py-3 bg-slate-900/80 border-b border-slate-800">
          <div className="flex flex-wrap items-start gap-5">
            <div className="shrink-0">
              <div className="text-center text-[10px] text-slate-300 font-medium mb-1">Jugadores por equipo</div>
              <div className="grid border border-slate-700 rounded overflow-hidden text-[10px]" style={{ gridTemplateColumns: "62px 88px 88px" }}>
                <div className="bg-slate-800/60" />
                <div className="bg-slate-800/60 text-slate-300 text-center py-1 border-l border-slate-700 font-medium">Pocos<br />(1-4)</div>
                <div className="bg-slate-800/60 text-slate-300 text-center py-1 border-l border-slate-700 font-medium">Muchos<br />(5-10)</div>
                <div className="bg-slate-800/60 text-slate-300 text-center py-1 border-t border-slate-700 font-medium flex items-center justify-center leading-tight">&lt;100<br />m²</div>
                <div className="text-white text-center py-2.5 border-t border-l border-slate-700 font-semibold" style={{ background: QUADRANT_COLOR.fuerza }}>Fuerza</div>
                <div className="text-white text-center py-2.5 border-t border-l border-slate-700 font-semibold" style={{ background: QUADRANT_COLOR.recuperatorio }}>Recuper.</div>
                <div className="bg-slate-800/60 text-slate-300 text-center py-1 border-t border-slate-700 font-medium flex items-center justify-center leading-tight">≥100<br />m²</div>
                <div className="text-white text-center py-2.5 border-t border-l border-slate-700 font-semibold" style={{ background: QUADRANT_COLOR.resistencia }}>Resist.</div>
                <div className="text-white text-center py-2.5 border-t border-l border-slate-700 font-semibold" style={{ background: QUADRANT_COLOR.velocidad }}>Veloc.</div>
              </div>
              <div className="text-center text-[9px] text-slate-500 mt-1">↑ EII (espacio por jugador)</div>
            </div>
            <div className="flex-1 min-w-[260px] text-[11px] text-slate-400 leading-relaxed">
              <p>
                <b className="text-slate-300">"Jugadores"</b> cuenta el equipo más numeroso dentro de la zona, no el total. Ejemplo: 3 amarillos + 3 azules + 1 comodín = 7 en la zona, pero para la tabla cuenta como <b className="text-slate-300">3</b>.
              </p>
              <p className="mt-1.5">
                <b className="text-slate-300">Fuerza</b> → Acel./Decel. &nbsp;·&nbsp; <b className="text-slate-300">Resistencia</b> → Distancia total &nbsp;·&nbsp; <b className="text-slate-300">Velocidad</b> → HSR/Sprint/Vel.máx (si el espacio lo permite) &nbsp;·&nbsp; <b className="text-slate-300">Recuperatorio</b> → ninguna dominante.
              </p>
              <p className="mt-1.5 text-slate-500">Tabla 4.2, Castellano &amp; Casamichana (2016), pág. 139. El filtro de forma (lado más corto) es modificable en ⚙️.</p>
            </div>
          </div>
        </div>
      )}
      {showSettings && (
        <div className="shrink-0 px-3 py-2 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center gap-4 text-xs">
          <span className="text-slate-500">Recorrido lineal mínimo (lado corto):</span>
          <label className="flex items-center gap-1.5">HSR≥<input type="number" value={thresholds.minDistHSR} onChange={(e) => setThresholds((t) => ({ ...t, minDistHSR: Number(e.target.value) }))} className="w-14 bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 font-mono" /> m</label>
          <label className="flex items-center gap-1.5">Sprint≥<input type="number" value={thresholds.minDistSprint} onChange={(e) => setThresholds((t) => ({ ...t, minDistSprint: Number(e.target.value) }))} className="w-14 bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 font-mono" /> m</label>
          <label className="flex items-center gap-1.5">Vel.máx≥<input type="number" value={thresholds.minDistVelMax} onChange={(e) => setThresholds((t) => ({ ...t, minDistVelMax: Number(e.target.value) }))} className="w-14 bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 font-mono" /> m</label>
        </div>
      )}
      <div className="flex-1 flex min-h-0">
        <div className="flex-1 min-w-0 min-h-0 p-1.5 flex flex-col gap-1.5">
          <div className="shrink-0 flex items-center gap-1.5 flex-wrap">
            <button onClick={() => togglePanel("herramientas")} className={`${iconBtn} ${openPanel === "herramientas" ? iconBtnOn : iconBtnOff}`}>
              <MousePointer2 size={16} /> Herramientas
            </button>
            <button onClick={() => togglePanel("zonas")} className={`${iconBtn} ${openPanel === "zonas" ? iconBtnOn : iconBtnOff}`}>
              <Square size={16} /> Zonas
            </button>
            <button onClick={() => togglePanel("equipos")} className={`${iconBtn} ${openPanel === "equipos" ? iconBtnOn : iconBtnOff}`}>
              <Circle size={16} /> Equipos
            </button>
            <button onClick={() => togglePanel("material")} className={`${iconBtn} ${openPanel === "material" ? iconBtnOn : iconBtnOff}`}>
              <Disc size={16} /> Material
            </button>
            <button onClick={() => anim.setOn(!anim.on)} className={`${iconBtn} ${anim.on ? iconBtnOn : iconBtnOff}`}>
              ▶ Animación
            </button>
            <button onClick={reset} className={`${iconBtn} ${iconBtnOff} ml-auto`}>
              <RotateCcw size={16} /> Reiniciar
            </button>
          </div>
          {openPanel === "herramientas" && (
            <div className="shrink-0 flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-slate-800 bg-slate-900/60">
              <button
                onClick={() => setDrawTool(null)}
                title="Seleccionar / mover"
                className={`${iconBtn} ${drawTool === null ? iconBtnOn : iconBtnOff}`}
              >
                <MousePointer2 size={16} /> Seleccionar
              </button>
              <button
                onClick={() => { setZoomedZoneId(null); setViewMode((v) => (v === "full" ? "half" : v === "half" ? "blank" : "full")); }}
                title={viewMode === "full" ? "Vista: campo completo (toca para 1/2 campo)" : viewMode === "half" ? "Vista: 1/2 campo girado (toca para sin líneas)" : "Vista: solo césped (toca para campo completo)"}
                className={`${iconBtn} ${viewMode !== "full" ? iconBtnOn : iconBtnOff}`}
              >
                {viewMode === "full" ? <Rows2 size={16} /> : viewMode === "half" ? <Columns2 size={16} /> : <Square size={16} />}
                {viewMode === "full" ? "Campo completo" : viewMode === "half" ? "1/2 campo" : "Solo césped"}
              </button>
              <div className="w-px h-8 bg-slate-800 mx-0.5" />
              <button
                onClick={() => setDrawTool("line")}
                title="Línea"
                className={`${iconBtn} ${drawTool === "line" ? iconBtnOn : iconBtnOff}`}
              >
                <Minus size={16} /> Línea
              </button>
              <button
                onClick={() => setDrawTool("arrow")}
                title="Flecha"
                className={`${iconBtn} ${drawTool === "arrow" ? iconBtnOn : iconBtnOff}`}
              >
                <ArrowRight size={16} /> Flecha
              </button>
              <button
                onClick={() => setDrawTool("zigzag")}
                title="Flecha en zigzag"
                className={`${iconBtn} ${drawTool === "zigzag" ? iconBtnOn : iconBtnOff}`}
              >
                <Zap size={16} /> Zigzag
              </button>
              <button
                onClick={() => setDrawTool("marker")}
                title="Marcar zona (solo visual)"
                className={`${iconBtn} ${drawTool === "marker" ? iconBtnOn : iconBtnOff}`}
              >
                <Shapes size={16} /> Marcar zona
              </button>
              <button
                onClick={() => setDrawTool("text")}
                title="Añadir texto"
                className={`${iconBtn} ${drawTool === "text" ? iconBtnOn : iconBtnOff}`}
              >
                <span className="text-sm font-bold leading-none">T</span> Texto
              </button>
              {(drawTool === "line" || drawTool === "arrow" || drawTool === "zigzag") && (
                <>
                  <div className="w-px h-8 bg-slate-800 mx-0.5" />
                  <button
                    onClick={() => setLineStyle("solid")}
                    title="Continua"
                    className={`w-9 h-9 rounded-md border flex items-center justify-center text-[10px] ${lineStyle === "solid" ? "bg-slate-700 border-slate-500 text-white" : "bg-slate-900 border-slate-700 text-slate-400"}`}
                  >
                    ──
                  </button>
                  <button
                    onClick={() => setLineStyle("dashed")}
                    title="Discontinua"
                    className={`w-9 h-9 rounded-md border flex items-center justify-center text-[10px] ${lineStyle === "dashed" ? "bg-slate-700 border-slate-500 text-white" : "bg-slate-900 border-slate-700 text-slate-400"}`}
                  >
                    ┄┄
                  </button>
                  {(drawTool === "line" || drawTool === "arrow") && (
                    <button
                      onClick={() => setLineCurve((c) => !c)}
                      title={lineCurve ? "Curva (toca para recta)" : "Recta (toca para curva)"}
                      className={`w-9 h-9 rounded-md border flex items-center justify-center text-[12px] ${lineCurve ? "bg-slate-700 border-slate-500 text-white" : "bg-slate-900 border-slate-700 text-slate-400"}`}
                    >
                      ⌒
                    </button>
                  )}
                </>
              )}
              {drawTool === "marker" && (
                <>
                  <div className="w-px h-8 bg-slate-800 mx-0.5" />
                  <button onClick={() => setMarkerShape("rect")} title="Rectángulo" className={`w-9 h-9 rounded-md border flex items-center justify-center ${markerShape === "rect" ? "bg-slate-700 border-slate-500 text-white" : "bg-slate-900 border-slate-700 text-slate-400"}`}>▭</button>
                  <button onClick={() => setMarkerShape("circle")} title="Círculo" className={`w-9 h-9 rounded-md border flex items-center justify-center ${markerShape === "circle" ? "bg-slate-700 border-slate-500 text-white" : "bg-slate-900 border-slate-700 text-slate-400"}`}>◯</button>
                  <button onClick={() => setMarkerShape("triangle")} title="Triángulo" className={`w-9 h-9 rounded-md border flex items-center justify-center ${markerShape === "triangle" ? "bg-slate-700 border-slate-500 text-white" : "bg-slate-900 border-slate-700 text-slate-400"}`}>△</button>
                  <button onClick={() => setMarkerShape("rhombus")} title="Rombo" className={`w-9 h-9 rounded-md border flex items-center justify-center ${markerShape === "rhombus" ? "bg-slate-700 border-slate-500 text-white" : "bg-slate-900 border-slate-700 text-slate-400"}`}>◇</button>
                </>
              )}
              {(drawTool === "line" || drawTool === "arrow" || drawTool === "zigzag" || drawTool === "marker" || drawTool === "text") && (
                <>
                  <div className="w-px h-8 bg-slate-800 mx-0.5" />
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {COLOR_PALETTE.map((c) => (
                      <button
                        key={c}
                        onClick={() => setDrawColor(c)}
                        title={c}
                        className="w-5 h-5 rounded-full"
                        style={{ background: c, outline: drawColor === c ? "2px solid #34d399" : "1px solid #475569", outlineOffset: 2 }}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          {openPanel === "zonas" && (
            <div className="shrink-0 flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-slate-800 bg-slate-900/60">
              <button onClick={() => setDrawing((d) => !d)} className={`${iconBtn} ${drawing ? iconBtnOn : iconBtnOff}`}>
                <Square size={16} /> Manual
              </button>
              <button onClick={addFullFieldZone} className={`${iconBtn} ${iconBtnOff}`}>
                <Rows2 size={16} /> Campo completo
              </button>
              <button onClick={addHalfFieldZone} className={`${iconBtn} ${iconBtnOff}`}>
                <Columns2 size={16} /> 1/2 campo
              </button>
              <button onClick={duplicateZone} disabled={!selectedZone} className={`${iconBtn} ${iconBtnOff} disabled:opacity-30`}>
                <Copy size={16} /> Duplicar
              </button>
            </div>
          )}
          {openPanel === "equipos" && (
            <div className="shrink-0 flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-slate-800 bg-slate-900/60">
              {TEAMS.map((t) => (
                <button key={t.key} onClick={() => addPlayer(t.key)} className={`${iconBtn} ${iconBtnOff}`}>
                  <Circle size={16} fill={t.color} stroke={t.color} /> {t.label}
                </button>
              ))}
              <button onClick={() => addPlayer("comodin")} className={`${iconBtn} ${iconBtnOff}`}>
                <Circle size={16} fill={COMODIN_COLOR} stroke="#94a3b8" /> Comodín
              </button>
              <button onClick={addGoalkeeper} className={`${iconBtn} ${iconBtnOff}`} title="No cuenta como jugador en el cálculo de EII">
                <Circle size={16} fill="#7c3aed" stroke="#f8fafc" /> Portero
              </button>
              <div className="w-full flex flex-wrap items-center gap-1.5 pt-1.5 mt-0.5 border-t border-slate-800 text-[11px]">
                <span className="text-slate-400">Ficha:</span>
                <button onClick={() => setTokenStyle("circle")} className={`px-2 py-1 rounded-md border ${tokenStyle === "circle" ? "bg-emerald-600 border-emerald-500 text-white" : "bg-slate-900 border-slate-700 text-slate-300"}`}>Círculo</button>
                <button onClick={() => setTokenStyle("jersey")} className={`px-2 py-1 rounded-md border ${tokenStyle === "jersey" ? "bg-emerald-600 border-emerald-500 text-white" : "bg-slate-900 border-slate-700 text-slate-300"}`}>Camiseta</button>
                <span className="text-slate-400 ml-2">Posición:</span>
                {POSITIONS.map((pp) => (
                  <button key={pp} onClick={() => setNewPos((cur) => (cur === pp ? "" : pp))} className={`px-2 py-1 rounded-md border font-semibold ${newPos === pp ? "bg-emerald-600 border-emerald-500 text-white" : "bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500"}`}>{pp}</button>
                ))}
                <span className="text-slate-400 ml-2">Rol:</span>
                <button onClick={() => setNewRole("poseedor")} className={`px-2 py-1 rounded-md border ${newRole === "poseedor" ? "bg-emerald-600 border-emerald-500 text-white" : "bg-slate-900 border-slate-700 text-slate-300"}`}>Ataque</button>
                <button onClick={() => setNewRole("defensor")} className={`px-2 py-1 rounded-md border ${newRole === "defensor" ? "bg-rose-600 border-rose-500 text-white" : "bg-slate-900 border-slate-700 text-slate-300"}`}>Defensa</button>
                <span className="text-slate-500">· El comodín siempre ataca. Se aplica al pulsar un equipo.</span>
              </div>
            </div>
          )}
          {drawTool && drawTool !== "text" && (
            <div className="shrink-0 px-1 text-[11px] text-emerald-300/80">
              {{ line: "Línea", arrow: "Flecha", zigzag: "Zigzag", marker: "Marca" }[drawTool] || "Dibujo"} · traza también dentro de zonas y subzonas
            </div>
          )}
          {anim.on && <AnimationBar anim={anim} onExportGif={exportGif} />}
          {openPanel === "material" && (
            <div className="shrink-0 flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-slate-800 bg-slate-900/60">
              <button onClick={addBall} className={`${iconBtn} ${iconBtnOff}`}>
                <Disc size={16} /> Balón
              </button>
              <button onClick={() => addMaterial("cone")} className={`${iconBtn} ${iconBtnOff}`}>
                <span style={{ color: materialColor, fontSize: 16, lineHeight: "16px" }}>▲</span> Cono
              </button>
              <button onClick={() => addMaterial("pole")} className={`${iconBtn} ${iconBtnOff}`}>
                <span style={{ color: materialColor, fontSize: 16, lineHeight: "16px" }}>┃</span> Pica
              </button>
              <div
                className="flex items-center gap-1.5 flex-wrap"
                title={activeObj?.kind === "material" ? "Color del cono/pica seleccionado" : "Color para el próximo cono/pica"}
              >
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c}
                    onClick={() => pickMaterialColor(c)}
                    title={c}
                    className="w-5 h-5 rounded-full shrink-0"
                    style={{ background: c, outline: materialColor === c ? "2px solid #34d399" : "1px solid #475569", outlineOffset: 1 }}
                  />
                ))}
              </div>
              <div className="w-px h-8 bg-slate-800 mx-0.5" />
              <button onClick={addMiniGoal} className={`${iconBtn} ${iconBtnOff}`}>
                <RectangleHorizontal size={14} /> Mini portería
              </button>
              <button onClick={() => addMaterial("biggoal")} className={`${iconBtn} ${iconBtnOff}`}>
                <RectangleHorizontal size={20} /> Portería grande
              </button>
            </div>
          )}
          <div className="flex-1 min-w-0 min-h-0 rounded-lg border border-slate-800 bg-black/30 overflow-hidden">
            <svg
              ref={svgRef}
              viewBox={zoomVB ? `${zoomVB.x} ${zoomVB.y} ${zoomVB.w} ${zoomVB.h}` : halfMode ? `0 0 ${halfDispW} ${halfDispH}` : `${vbX} ${vbY} ${vbW} ${vbH}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-full block cursor-crosshair"
              style={{ touchAction: "none", pointerEvents: anim.playing ? "none" : undefined }}
              onPointerDown={startCreate}
            >
              <defs>
                {COLOR_PALETTE.map((c) => (
                  <marker key={c} id={`arrowhead-${c.replace("#", "")}`} markerWidth="9" markerHeight="9" refX="6.5" refY="3.5" orient="auto">
                    <path d="M0,0 L7,3.5 L0,7 Z" fill={c} />
                  </marker>
                ))}
                <filter id="softShadow" x="-60%" y="-60%" width="220%" height="220%">
                  <feDropShadow dx="0" dy="1.4" stdDeviation="1.3" floodColor="#000" floodOpacity="0.4" />
                </filter>
                <pattern id="netPattern" width="6" height="6" patternUnits="userSpaceOnUse">
                  <path d="M0,6 L6,0 M-1.5,1.5 L1.5,-1.5 M4.5,7.5 L7.5,4.5" stroke="#f8fafc" strokeWidth="0.5" opacity="0.5" />
                </pattern>
                <linearGradient id="postGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="55%" stopColor="#dbe4ee" />
                  <stop offset="100%" stopColor="#9fb0c3" />
                </linearGradient>
                {TEAMS.map((t) => (
                  <radialGradient key={t.key} id={`grad-${t.key}`} cx="35%" cy="30%" r="75%">
                    <stop offset="0%" stopColor={lighten(t.color, 90)} />
                    <stop offset="100%" stopColor={t.color} />
                  </radialGradient>
                ))}
                <radialGradient id="grad-comodin" cx="35%" cy="30%" r="75%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#c7d0dc" />
                </radialGradient>
                <radialGradient id="grad-keeper" cx="35%" cy="30%" r="75%">
                  <stop offset="0%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#5b21b6" />
                </radialGradient>
                <radialGradient id="grad-ball" cx="35%" cy="30%" r="75%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#c3cbd6" />
                </radialGradient>
                <linearGradient id="coneGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fdba74" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
                <linearGradient id="poleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#fca5a5" />
                  <stop offset="50%" stopColor="#ef4444" />
                  <stop offset="100%" stopColor="#b91c1c" />
                </linearGradient>
                <linearGradient id="stripeA" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3a8a54" />
                  <stop offset="55%" stopColor="#2f7346" />
                  <stop offset="100%" stopColor="#24592f" />
                </linearGradient>
                <linearGradient id="stripeB" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#24592f" />
                  <stop offset="45%" stopColor="#2c6b40" />
                  <stop offset="100%" stopColor="#3a8a54" />
                </linearGradient>
                <radialGradient id="pitchVignette" cx="50%" cy="46%" r="72%">
                  <stop offset="55%" stopColor="#000" stopOpacity="0" />
                  <stop offset="100%" stopColor="#000" stopOpacity="0.3" />
                </radialGradient>
                <filter id="grassGrain" x="-5%" y="-5%" width="110%" height="110%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
                  <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.05 0" />
                </filter>
              </defs>
              <g transform={!zoomVB && halfMode ? halfTransform : undefined}>
                <rect x={-MARGIN} y={-MARGIN} width={VB_W + 2 * MARGIN} height={VB_H + 2 * MARGIN} fill="#1c2a1f" />
                <text x={-MARGIN + 6} y={-MARGIN + 16} fontSize="11" fill="#4b6350" fontFamily="ui-monospace, monospace">Espacio externo</text>
                {Array.from({ length: 10 }).map((_, i) => (
                  <rect key={i} x={(PITCH_W_M / 10) * i * SCALE} y={0} width={(PITCH_W_M / 10) * SCALE} height={VB_H} fill={i % 2 === 0 ? "url(#stripeA)" : "url(#stripeB)"} />
                ))}
                <rect x={0} y={0} width={VB_W} height={VB_H} filter="url(#grassGrain)" pointerEvents="none" />
                <rect x={0} y={0} width={VB_W} height={VB_H} fill="url(#pitchVignette)" pointerEvents="none" />
                {viewMode !== "blank" && (
                  <>
                    <g stroke="#e8f5e9" strokeWidth={3} fill="none" opacity={0.85}>
                      <rect x={4} y={4} width={VB_W - 8} height={VB_H - 8} />
                      <line x1={VB_W / 2} y1={4} x2={VB_W / 2} y2={VB_H - 4} />
                      <circle cx={VB_W / 2} cy={VB_H / 2} r={91} />
                      <rect x={4} y={VB_H / 2 - 200} width={165} height={400} />
                      <rect x={4} y={VB_H / 2 - 92} width={55} height={184} />
                      <rect x={VB_W - 169} y={VB_H / 2 - 200} width={165} height={400} />
                      <rect x={VB_W - 59} y={VB_H / 2 - 92} width={55} height={184} />
                    </g>
                    {[0, VB_W].map((goalX) => {
                      const depth = 22;
                      const gw = 36.6;
                      const dir = goalX === 0 ? -1 : 1;
                      return (
                        <g key={goalX}>
                          <rect x={goalX + (dir < 0 ? -depth : 0)} y={VB_H / 2 - gw} width={depth} height={gw * 2} fill="url(#netPattern)" opacity={0.7} />
                          <rect x={goalX + (dir < 0 ? -depth : 0)} y={VB_H / 2 - gw} width={depth} height={gw * 2} fill="none" stroke="url(#postGrad)" strokeWidth={2.5} filter="url(#softShadow)" />
                        </g>
                      );
                    })}
                  </>
                )}
                {zones.map((z) => {
                  const zStats = computeStats(z, players, thresholds);
                  const color = zStats.quadrant ? QUADRANT_COLOR[zStats.quadrant] : "#94a3b8";
                  const isSel = z.id === selectedZoneId;
                  const labelText = `${(z.w / SCALE).toFixed(1)}×${(z.h / SCALE).toFixed(1)}m · EII ${zStats.eii !== null ? zStats.eii.toFixed(0) : "–"} · ${zStats.quadrant ? QUADRANT_LABEL[zStats.quadrant] : "sin jug."}`;
                  const pillH = Math.min(15, Math.max(z.h - 4, 8));
                  // Nunca más ancha que la propia zona (con 3px de margen a cada lado): así jamás se sale del recuadro.
                  const pillW = Math.max(Math.min(labelText.length * 5.4 + 12, z.w - 6), 10);
                  const pillX = z.x + 3;
                  const pillY = z.y + 3;
                  const pillCx = pillX + pillW / 2, pillCy = pillY + pillH / 2;
                  return (
                    <g key={z.id}>
                      <rect
                        x={z.x} y={z.y} width={z.w} height={z.h}
                        fill={color} fillOpacity={isSel ? 0.32 : 0.2}
                        stroke={color} strokeWidth={isSel ? 3 : 2}
                        strokeDasharray={isSel ? undefined : "5 4"}
                        onPointerDown={drawTool || drawing ? undefined : startMoveZone(z)}
                        style={{ cursor: drawTool ? "crosshair" : drawing ? "crosshair" : "move" }}
                      />
                      {isSel && !drawing && !drawTool && ["nw", "ne", "sw", "se"].map((c) => {
                        const cx = c.includes("w") ? z.x : z.x + z.w;
                        const cy = c.includes("n") ? z.y : z.y + z.h;
                        return <rect key={c} x={cx - 7} y={cy - 7} width={14} height={14} fill={color} stroke="#0f172a" strokeWidth={1.5} onPointerDown={startResize(z, c)} style={{ cursor: `${c}-resize` }} />;
                      })}
                      {/* Etiqueta discreta: nunca más ancha que la zona (recortada si hace falta), y siempre
                          en horizontal aunque la vista esté girada (medio campo). */}
                      <g transform={halfMode ? `rotate(-90 ${pillCx} ${pillCy})` : undefined}>
                        <clipPath id={`zclip-${z.id}`}>
                          <rect x={pillX} y={pillY} width={pillW} height={pillH} rx={3} />
                        </clipPath>
                        <rect x={pillX} y={pillY} width={pillW} height={pillH} rx={3} fill="#0f172a" fillOpacity={0.5} pointerEvents="none" />
                        <text x={pillX + 4} y={pillY + pillH / 2 + 3} fill="#cbd5e1" fontSize="9" fontFamily="ui-monospace, monospace" pointerEvents="none" clipPath={`url(#zclip-${z.id})`}>
                          {labelText}
                        </text>
                      </g>
                      {isSel && !drawing && !drawTool && (
                        <g
                          transform={`translate(${z.x + z.w - Math.min(20, z.w / 2)} ${z.y + Math.min(20, z.h / 2)})`}
                          onPointerDown={(e) => { e.stopPropagation(); removeZone(z.id); }}
                          style={{ cursor: "pointer" }}
                        >
                          <title>Eliminar zona</title>
                          <circle r={11} fill="#dc2626" stroke="#fff" strokeWidth={1.5} />
                          <path d="M -4 -4 L 4 4 M 4 -4 L -4 4" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />
                        </g>
                      )}
                    </g>
                  );
                })}
                {draftZone && draftZone.w > 0 && (
                  <g>
                    <rect x={draftZone.x} y={draftZone.y} width={draftZone.w} height={draftZone.h} fill={NEUTRAL_COLOR} fillOpacity={0.25} stroke={NEUTRAL_COLOR} strokeWidth={2} strokeDasharray="6 4" />
                    {(() => {
                      const t = `${(draftZone.w / SCALE).toFixed(1)}×${(draftZone.h / SCALE).toFixed(1)} m`;
                      const w = Math.max(t.length * 8 + 20, 90);
                      const above = draftZone.y >= 28;
                      const y = clamp(above ? draftZone.y - 26 : draftZone.y + draftZone.h + 4, -MARGIN + 2, VB_H + MARGIN - 24);
                      const x = clamp(draftZone.x, -MARGIN + 2, VB_W + MARGIN - w - 2);
                      return (
                        <>
                          <rect x={x} y={y} width={w} height={22} rx={5} fill="#0f172a" fillOpacity={0.92} stroke={NEUTRAL_COLOR} strokeWidth={1.2} />
                          <text x={x + 8} y={y + 15} fill="#f1f5f9" fontSize="12" fontFamily="ui-monospace, monospace">{t}</text>
                        </>
                      );
                    })()}
                  </g>
                )}
                {markers.map((m) => {
                  const mStats = m.countsData ? computeStats(m, players, thresholds) : null;
                  const mPillW = Math.max(Math.min(90, m.w - 6), 10);
                  const mPillH = Math.min(13, Math.max(m.h - 4, 8));
                  const mPillCx = m.x + 3 + mPillW / 2, mPillCy = m.y + 3 + mPillH / 2;
                  return (
                    <g key={m.id}>
                      <MarkerShape shape={m.shape || "rect"} x={m.x} y={m.y} w={m.w} h={m.h} color={m.color || "#f97316"} rotation={m.rotation || 0} onPointerDown={drawTool ? undefined : startMoveMarker(m)} />
                      {mStats && (
                        <g transform={halfMode ? `rotate(-90 ${mPillCx} ${mPillCy})` : undefined}>
                          <clipPath id={`mclip-${m.id}`}>
                            <rect x={m.x + 3} y={m.y + 3} width={mPillW} height={mPillH} rx={3} />
                          </clipPath>
                          <rect x={m.x + 3} y={m.y + 3} width={mPillW} height={mPillH} rx={3} fill="#0f172a" fillOpacity={0.5} pointerEvents="none" />
                          <text x={m.x + 6} y={m.y + 3 + mPillH / 2 + 3} fontSize="8" fontFamily="ui-monospace, monospace" fill="#cbd5e1" pointerEvents="none" clipPath={`url(#mclip-${m.id})`}>
                            {mStats.eii !== null ? `${mStats.eii.toFixed(0)} m²` : "—"} {mStats.quadrant ? QUADRANT_LABEL[mStats.quadrant].slice(0, 4) : ""}
                          </text>
                        </g>
                      )}
                      {isActive("marker", m.id) && !drawTool && (
                        <>
                          <text x={m.x + m.w - 20} y={m.y + 14} textAnchor="end" fill="#f1f5f9" fontSize="14" onPointerDown={(e) => { e.stopPropagation(); rotateMarker(m.id); }} style={{ cursor: "pointer" }}>⟳</text>
                          <text x={m.x + m.w - 4} y={m.y + 14} textAnchor="end" fill="#f1f5f9" fontSize="13" onPointerDown={(e) => { e.stopPropagation(); removeMarker(m.id); }} style={{ cursor: "pointer" }}>✕</text>
                        </>
                      )}
                    </g>
                  );
                })}
                {markerDraft && markerDraft.w > 0 && (
                  <MarkerShape shape={markerShape} x={markerDraft.x} y={markerDraft.y} w={markerDraft.w} h={markerDraft.h} color={drawColor} />
                )}
                {lines.map((l) => {
                  const color = l.color || "#facc15";
                  const dash = l.style === "dashed" ? "10 8" : undefined;
                  const markerEnd = l.arrow ? `url(#arrowhead-${color.replace("#", "")})` : undefined;
                  let pathD = null, midX, midY;
                  if (l.curve) {
                    const { cx, cy } = curveControlPoint(l.x1, l.y1, l.x2, l.y2);
                    pathD = `M ${l.x1} ${l.y1} Q ${cx} ${cy} ${l.x2} ${l.y2}`;
                    midX = cx; midY = cy;
                  } else if (l.zigzag) {
                    pathD = zigzagPathD(l.x1, l.y1, l.x2, l.y2);
                    midX = (l.x1 + l.x2) / 2; midY = (l.y1 + l.y2) / 2;
                  } else {
                    midX = (l.x1 + l.x2) / 2; midY = (l.y1 + l.y2) / 2;
                  }
                  return (
                    <g key={l.id}>
                      {/* Trazo invisible mucho más ancho: es el área real de toque para arrastrar, ya que la línea
                          visible es demasiado fina para el dedo. pointerEvents="all" (en vez de "stroke") porque
                          "stroke" no se soporta bien en todos los navegadores/móviles con un trazo transparente. */}
                      {pathD ? (
                        <path d={pathD} fill="none" stroke="#000" strokeOpacity={0} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" pointerEvents={drawTool ? "none" : "all"} onPointerDown={startMoveLine(l.id)} style={{ cursor: "move" }} />
                      ) : (
                        <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#000" strokeOpacity={0} strokeWidth={22} strokeLinecap="round" pointerEvents={drawTool ? "none" : "all"} onPointerDown={startMoveLine(l.id)} style={{ cursor: "move" }} />
                      )}
                      {pathD ? (
                        <path
                          d={pathD}
                          fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"
                          strokeDasharray={dash} markerEnd={markerEnd} pointerEvents="none"
                        />
                      ) : (
                        <line
                          x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
                          stroke={color} strokeWidth={3.5} strokeLinecap="round"
                          strokeDasharray={dash} markerEnd={markerEnd} pointerEvents="none"
                        />
                      )}
                      {isActive("line", l.id) && !drawTool && (
                        <>
                          {/* Tiradores en los extremos: arrastrar cualquiera de los dos amplía/recorta o reorienta la línea o flecha */}
                          <circle cx={l.x1} cy={l.y1} r={8} fill="#0f172a" fillOpacity={0.9} stroke={color} strokeWidth={1.4} onPointerDown={startResizeLineEnd(l.id, 1)} style={{ cursor: "crosshair" }} />
                          <circle cx={l.x2} cy={l.y2} r={8} fill="#0f172a" fillOpacity={0.9} stroke={color} strokeWidth={1.4} onPointerDown={startResizeLineEnd(l.id, 2)} style={{ cursor: "crosshair" }} />
                          <circle cx={midX - 40} cy={midY} r={9} fill="#0f172a" fillOpacity={0.85} stroke={color} strokeWidth={1.2} onPointerDown={(e) => { e.stopPropagation(); rotateLine(l.id); }} style={{ cursor: "pointer" }} />
                          <text x={midX - 40} y={midY + 3.5} textAnchor="middle" fontSize="10" fill="#f1f5f9" pointerEvents="none">⟲</text>
                          <circle cx={midX - 20} cy={midY} r={9} fill="#0f172a" fillOpacity={0.85} stroke={color} strokeWidth={1.2} onPointerDown={(e) => { e.stopPropagation(); flipLine(l.id); }} style={{ cursor: "pointer" }} />
                          <text x={midX - 20} y={midY + 3.5} textAnchor="middle" fontSize="10" fill="#f1f5f9" pointerEvents="none">⟳</text>
                          <circle cx={midX} cy={midY} r={9} fill="#0f172a" fillOpacity={0.85} stroke={color} strokeWidth={1.2} onPointerDown={(e) => { e.stopPropagation(); removeLine(l.id); }} style={{ cursor: "pointer" }} />
                          <text x={midX} y={midY + 3.5} textAnchor="middle" fontSize="10" fill="#f1f5f9" pointerEvents="none">✕</text>
                        </>
                      )}
                    </g>
                  );
                })}
                {lineDraft && (() => {
                  const dash = lineStyle === "dashed" ? "10 8" : undefined;
                  const markerEnd = drawTool === "arrow" || drawTool === "zigzag" ? `url(#arrowhead-${drawColor.replace("#", "")})` : undefined;
                  let pathD = null;
                  if (drawTool === "zigzag") {
                    pathD = zigzagPathD(lineDraft.x1, lineDraft.y1, lineDraft.x2, lineDraft.y2);
                  } else if (lineCurve) {
                    const { cx, cy } = curveControlPoint(lineDraft.x1, lineDraft.y1, lineDraft.x2, lineDraft.y2);
                    pathD = `M ${lineDraft.x1} ${lineDraft.y1} Q ${cx} ${cy} ${lineDraft.x2} ${lineDraft.y2}`;
                  }
                  return pathD ? (
                    <path d={pathD} fill="none" stroke={drawColor} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} strokeDasharray={dash} markerEnd={markerEnd} />
                  ) : (
                    <line x1={lineDraft.x1} y1={lineDraft.y1} x2={lineDraft.x2} y2={lineDraft.y2} stroke={drawColor} strokeWidth={3.5} strokeLinecap="round" opacity={0.8} strokeDasharray={dash} markerEnd={markerEnd} />
                  );
                })()}
                {materials.map((m) => (
                  <g key={m.id} onPointerDown={startMoveMaterial(m.id)} style={{ cursor: "grab" }}>
                    {m.type === "cone" && (
                      <g transform={`rotate(${m.rotation || 0} ${m.x} ${m.y})`}>
                        <ellipse cx={m.x} cy={m.y + 8.5} rx={7} ry={2.2} fill="#000" opacity={0.28} />
                        <polygon points={`${m.x},${m.y - 9} ${m.x - 7},${m.y + 8} ${m.x + 7},${m.y + 8}`} fill={m.color || "#f97316"} stroke="#1f2937" strokeWidth={1} filter="url(#softShadow)" />
                        <rect x={m.x - 5} y={m.y + 1} width={10} height={2} fill="#fff7ed" opacity={0.85} />
                      </g>
                    )}
                    {m.type === "pole" && (
                      <g transform={`rotate(${m.rotation || 0} ${m.x} ${m.y})`}>
                        <ellipse cx={m.x} cy={m.y + 16.5} rx={3.5} ry={1.6} fill="#000" opacity={0.28} />
                        <rect x={m.x - 2.5} y={m.y - 16} width={5} height={32} rx={2.5} fill={m.color || "#ef4444"} stroke="#1f2937" strokeWidth={0.6} filter="url(#softShadow)" />
                        <rect x={m.x - 2.5} y={m.y - 4} width={5} height={8} fill="#f8fafc" />
                      </g>
                    )}
                    {m.type === "biggoal" && (
                      <GoalGraphic x={m.x} y={m.y} w={70} h={26} rotation={m.rotation || 0} />
                    )}
                    {isActive("material", m.id) && (
                      <>
                        <text
                          x={m.x - (m.type === "biggoal" ? 12 : 0)} y={m.y - (m.type === "biggoal" ? 22 : 18)}
                          textAnchor="middle" fontSize="12" fill="#94a3b8"
                          onPointerDown={(e) => { e.stopPropagation(); removeMaterial(m.id); }} style={{ cursor: "pointer" }}
                        >✕</text>
                        <text
                          x={m.x + (m.type === "biggoal" ? 12 : 10)} y={m.y - (m.type === "biggoal" ? 22 : 18)}
                          textAnchor="middle" fontSize="14" fill="#94a3b8"
                          onPointerDown={(e) => { e.stopPropagation(); rotateMaterial(m.id); }} style={{ cursor: "pointer" }}
                        >⟳</text>
                      </>
                    )}
                  </g>
                ))}
                {miniGoals.map((g) => (
                  <g key={g.id} onPointerDown={startMoveGoal(g.id)} style={{ cursor: "grab" }}>
                    <GoalGraphic x={g.x} y={g.y} w={40} h={16} rotation={g.rotation || 0} />
                    {isActive("goal", g.id) && (
                      <>
                        <text x={g.x - 10} y={g.y - 14} textAnchor="middle" fontSize="13" fill="#94a3b8" onPointerDown={(e) => { e.stopPropagation(); removeMiniGoal(g.id); }} style={{ cursor: "pointer" }}>✕</text>
                        <text x={g.x + 10} y={g.y - 14} textAnchor="middle" fontSize="14" fill="#94a3b8" onPointerDown={(e) => { e.stopPropagation(); rotateMiniGoal(g.id); }} style={{ cursor: "pointer" }}>⟳</text>
                      </>
                    )}
                  </g>
                ))}
                {balls.map((b) => (
                  <g key={b.id} onPointerDown={startMoveBall(b.id)} style={{ cursor: "grab" }}>
                    <ellipse cx={b.x} cy={b.y + 6.5} rx={6} ry={1.8} fill="#000" opacity={0.25} />
                    <circle cx={b.x} cy={b.y} r={7} fill="url(#grad-ball)" stroke="#111827" strokeWidth={1.3} filter="url(#softShadow)" />
                    <circle cx={b.x} cy={b.y} r={2.4} fill="#111827" />
                    {isActive("ball", b.id) && (
                      <text x={b.x} y={b.y - 12} textAnchor="middle" fontSize="12" fill="#94a3b8" onPointerDown={(e) => { e.stopPropagation(); removeBall(b.id); }} style={{ cursor: "pointer" }}>✕</text>
                    )}
                  </g>
                ))}
                {players.map((p) => (
                  <g key={p.id}>
                    <PlayerToken
                      x={p.x} y={p.y} team={p.team} role={p.role} label={p.pos} jersey={tokenStyle === "jersey"} rot={halfMode ? -90 : 0}
                      onBodyDown={startMovePlayer(p.id)}
                      onRingDown={(e) => { e.stopPropagation(); toggleRolePlayer(p.id); }}
                      ringCursor={p.team === "comodin" ? "default" : "pointer"}
                    />
                    {isActive("player", p.id) && (
                      <>
                        <text x={p.x - 8} y={p.y - 24} textAnchor="middle" fontSize="12" fill="#94a3b8" onPointerDown={(e) => { e.stopPropagation(); startEditPlayerPos(p); }} style={{ cursor: "pointer" }}>✎</text>
                        <text x={p.x + 8} y={p.y - 24} textAnchor="middle" fontSize="14" fill="#94a3b8" onPointerDown={(e) => { e.stopPropagation(); removePlayer(p.id); }} style={{ cursor: "pointer" }}>✕</text>
                      </>
                    )}
                  </g>
                ))}
                {goalkeepers.map((k) => (
                  <g key={k.id}>
                    <PlayerToken
                      x={k.x} y={k.y} team="keeper" role={null} label="PT" jersey={tokenStyle === "jersey"} rot={halfMode ? -90 : 0}
                      onBodyDown={startMoveKeeper(k.id)}
                    />
                    <text x={k.x} y={k.y - 24} textAnchor="middle" fontSize="14" fill="#94a3b8" onPointerDown={(e) => { e.stopPropagation(); removeGoalkeeper(k.id); }} style={{ cursor: "pointer" }}>{isActive("keeper", k.id) ? "✕" : ""}</text>
                  </g>
                ))}
                {texts.map((t) => (
                  <g key={t.id}>
                    <text
                      x={t.x} y={t.y}
                      fontSize="20" fontWeight="700" fill={t.color || "#facc15"} fontFamily="sans-serif"
                      onPointerDown={startMoveText(t.id)} style={{ cursor: "move" }}
                    >
                      {t.content}
                    </text>
                    {isActive("text", t.id) && (
                      <>
                        <text x={t.x - 14} y={t.y - 22} textAnchor="middle" fontSize="14" fill="#94a3b8" onPointerDown={(e) => { e.stopPropagation(); startEditText(t); }} style={{ cursor: "pointer" }}>✎</text>
                        <text x={t.x + 6} y={t.y - 22} textAnchor="middle" fontSize="14" fill="#94a3b8" onPointerDown={(e) => { e.stopPropagation(); removeText(t.id); }} style={{ cursor: "pointer" }}>✕</text>
                      </>
                    )}
                  </g>
                ))}
              </g>
            </svg>
          </div>
        </div>
        <aside className="w-64 shrink-0 border-l border-slate-800 flex flex-col">
          {!effectiveSource ? (
            <div className="p-4 flex-1 flex items-center justify-center text-center">
              <p className="text-xs text-slate-500">Toca una zona del campo,<br />o crea una con "Manual" / "Campo completo" / "1/2 campo".</p>
            </div>
          ) : (
            <>
              <div className="shrink-0 p-3 border-b border-slate-800 flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-widest text-slate-500">Demanda {effectiveSource === "marker" && "(subzona)"}</span>
                <span className="text-sm font-bold px-2.5 py-1 rounded-md text-white" style={{ background: dStats.quadrant ? QUADRANT_COLOR[dStats.quadrant] : "#475569" }}>
                  {dStats.quadrant ? QUADRANT_LABEL[dStats.quadrant] : "—"}
                </span>
              </div>
              {dualDataAvailable && (
                <div className="shrink-0 flex gap-1 px-3 py-2 border-b border-slate-800">
                  <button onClick={() => setSidebarSource("zone")} className={`flex-1 text-[11px] font-medium py-1 rounded ${sidebarSource === "zone" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-400"}`}>Espacio principal</button>
                  <button onClick={() => setSidebarSource("marker")} className={`flex-1 text-[11px] font-medium py-1 rounded ${sidebarSource === "marker" ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-400"}`}>Subzona</button>
                </div>
              )}
              <div className="shrink-0 flex border-b border-slate-800">
                <button
                  onClick={() => setSidebarTab("datos")}
                  className={`flex-1 text-xs font-medium py-2 ${sidebarTab === "datos" ? "text-emerald-400 border-b-2 border-emerald-400 -mb-px" : "text-slate-500"}`}
                >
                  Datos
                </button>
                <button
                  onClick={() => setSidebarTab("dosis")}
                  className={`flex-1 text-xs font-medium py-2 ${sidebarTab === "dosis" ? "text-emerald-400 border-b-2 border-emerald-400 -mb-px" : "text-slate-500"}`}
                >
                  Tiempos
                </button>
              </div>
              <div className="p-3 flex-1 min-h-0">
                {sidebarTab === "datos" && (() => {
                  const dObj = effectiveSource === "marker" ? activeMarker : selectedZone;
                  return (
                  <div className="space-y-3">
                    {effectiveSource === "zone" && (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[10px] text-slate-400 flex flex-col gap-0.5">
                        Ancho (m)
                        <input
                          type="number" step="0.5" min="3"
                          value={dimDraft.w}
                          onChange={(e) => setDimDraft((d) => ({ ...d, w: e.target.value }))}
                          onBlur={() => commitDim("w")}
                          onKeyDown={(e) => { if (e.key === "Enter") { commitDim("w"); e.target.blur(); } }}
                          className="w-full bg-slate-800 border border-slate-700 rounded px-1.5 py-1 font-mono text-slate-100 text-xs"
                        />
                      </label>
                      <label className="text-[10px] text-slate-400 flex flex-col gap-0.5">
                        Alto (m)
                        <input
                          type="number" step="0.5" min="3"
                          value={dimDraft.h}
                          onChange={(e) => setDimDraft((d) => ({ ...d, h: e.target.value }))}
                          onBlur={() => commitDim("h")}
                          onKeyDown={(e) => { if (e.key === "Enter") { commitDim("h"); e.target.blur(); } }}
                          className="w-full bg-slate-800 border border-slate-700 rounded px-1.5 py-1 font-mono text-slate-100 text-xs"
                        />
                      </label>
                    </div>
                    )}
                    <div className="grid grid-cols-2 gap-y-1.5 text-xs border-t border-slate-800 pt-2">
                      <span className="text-slate-400">Área</span>
                      <span className="text-right font-mono">{dStats.areaM2.toFixed(0)} m²</span>
                      <span className="text-slate-400">EII</span>
                      <span className="text-right font-mono text-emerald-400 font-semibold">{dStats.eii !== null ? `${dStats.eii.toFixed(1)} m²/jug` : "—"}</span>
                      <span className="text-slate-400">Jug/equipo</span>
                      <span className="text-right font-mono">{dStats.teamCount || "—"}</span>
                      <div className="col-span-2">
                        {(() => {
                          const rows = [...TEAMS.map((t) => ({ key: t.key, label: t.label })), { key: "comodin", label: "Comodín" }]
                            .map((t) => {
                              const ps = dStats.inside.filter((p) => p.team === t.key);
                              return { ...t, n: ps.length, atk: ps.filter((p) => p.role === "poseedor").length, def: ps.filter((p) => p.role === "defensor").length };
                            })
                            .filter((r) => r.n > 0);
                          if (rows.length === 0) return <span className="text-slate-500">Sin jugadores dentro</span>;
                          return (
                            <table className="w-full text-[11px]">
                              <thead>
                                <tr className="text-slate-500">
                                  <th className="text-left font-normal pb-1">Equipo</th>
                                  <th className="text-right font-normal pb-1">En zona</th>
                                  <th className="text-right font-normal pb-1" style={{ color: ROLE_RING.poseedor }}>Ataque</th>
                                  <th className="text-right font-normal pb-1" style={{ color: ROLE_RING.defensor }}>Defensa</th>
                                </tr>
                              </thead>
                              <tbody className="font-mono">
                                {rows.map((r) => (
                                  <tr key={r.key}>
                                    <td className="text-left font-sans"><span style={{ color: TEAM_COLOR[r.key] }}>●</span> {r.label}</td>
                                    <td className="text-right">{r.n}</td>
                                    <td className="text-right">{r.atk}</td>
                                    <td className="text-right">{r.def}</td>
                                  </tr>
                                ))}
                                <tr className="border-t border-slate-700 font-semibold text-slate-100">
                                  <td className="text-left font-sans">Total</td>
                                  <td className="text-right">{dStats.inside.length}</td>
                                  <td className="text-right">{dStats.poseedores}</td>
                                  <td className="text-right">{dStats.defensores}</td>
                                </tr>
                              </tbody>
                            </table>
                          );
                        })()}
                      </div>
                      <span className="text-slate-400">Porteros</span>
                      <span className="text-right font-mono text-[10px] text-slate-400">
                        {goalkeepers.filter((k) => dObj && k.x >= dObj.x && k.x <= dObj.x + dObj.w && k.y >= dObj.y && k.y <= dObj.y + dObj.h).length}
                        <span className="text-slate-600"> (no cuentan en el EII)</span>
                      </span>
                    </div>
                    {(dStats.caveatSinInteraccion || dStats.caveatFueraDeTabla) && (
                      <p className="text-[10px] text-amber-400/90 leading-snug border-t border-slate-800 pt-2">
                        {dStats.caveatSinInteraccion && "⚠ 1 solo jugador: EII no interpretable. "}
                        {dStats.caveatFueraDeTabla && "⚠ Fuera de tabla (>10/equipo)."}
                      </p>
                    )}
                    <div className="border-t border-slate-800 pt-2 space-y-1">
                      {dVariables.map((v) => (
                        <div key={v.key} className="flex items-center justify-between text-xs px-1.5 py-1 rounded bg-slate-800/50">
                          <span>{v.label}</span>
                          <span className="font-mono text-[11px] text-slate-300">{v.tag}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  );
                })()}
                {sidebarTab === "dosis" && dStats.playerBand !== null && (
                  (() => {
                    const d = DOSAGE_BY_BAND[dStats.playerBand];
                    return (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-y-1.5 text-xs">
                          <span className="text-slate-400">Formato</span>
                          <span className="text-right font-mono">{d.formato}</span>
                          <span className="text-slate-400">Series × Rep.</span>
                          <span className="text-right font-mono">{d.series} × {d.rep}</span>
                          <span className="text-slate-400">Duración/rep.</span>
                          <span className="text-right font-mono text-emerald-400 font-semibold">{d.dur}</span>
                          <span className="text-slate-400">Descanso/rep.</span>
                          <span className="text-right font-mono">{d.descansoRep}</span>
                          {d.descansoSerie !== "—" && (
                            <>
                              <span className="text-slate-400">Descanso/serie</span>
                              <span className="text-right font-mono">{d.descansoSerie}</span>
                            </>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 leading-snug border-t border-slate-800 pt-2">
                          Para no desviarte de "{QUADRANT_LABEL[dStats.quadrant] || "—"}": alargar la duración empuja hacia resistencia; acortar el descanso, también. Tabla 4.3, Castellano &amp; Casamichana (2016), pág. 143.
                        </p>
                      </div>
                    );
                  })()
                )}
                {sidebarTab === "dosis" && dStats.playerBand === null && (
                  <p className="text-xs text-slate-500">Añade jugadores a la zona para calcular la dosis.</p>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
      {showLibrary && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setShowLibrary(false)}>
          <div className="bg-slate-900 rounded-lg border border-slate-700 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <span className="text-sm font-semibold text-emerald-400">Biblioteca de tareas</span>
              <button onClick={() => setShowLibrary(false)} className="text-slate-400 hover:text-slate-200">✕</button>
            </div>
            <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5">
                <span className="text-slate-400">Demanda</span>
                <select value={libFilter.demand} onChange={(e) => setLibFilter((f) => ({ ...f, demand: e.target.value }))} className="bg-slate-800 border border-slate-700 rounded px-1.5 py-1 text-slate-100">
                  <option value="all">Todas</option>
                  <option value="fuerza">Fuerza</option>
                  <option value="resistencia">Resistencia</option>
                  <option value="velocidad">Velocidad</option>
                  <option value="recuperatorio">Recuperatorio</option>
                </select>
              </label>
              <label className="flex items-center gap-1.5">
                <span className="text-slate-400">Jug/equipo ≥</span>
                <input type="number" value={libFilter.minPlayers} onChange={(e) => setLibFilter((f) => ({ ...f, minPlayers: e.target.value }))} className="w-14 bg-slate-800 border border-slate-700 rounded px-1.5 py-1 text-slate-100" />
              </label>
              <label className="flex items-center gap-1.5">
                <span className="text-slate-400">≤</span>
                <input type="number" value={libFilter.maxPlayers} onChange={(e) => setLibFilter((f) => ({ ...f, maxPlayers: e.target.value }))} className="w-14 bg-slate-800 border border-slate-700 rounded px-1.5 py-1 text-slate-100" />
              </label>
              {libError && <span className="text-rose-400 text-[10px] ml-auto">{libError}</span>}
            </div>
            <div className="overflow-y-auto flex-1 p-3 space-y-2">
              {!libraryLoaded && !libraryLoadError && <p className="text-xs text-slate-500 text-center py-6">Cargando biblioteca…</p>}
              {libraryLoadError && (
                <div className="text-xs text-center py-6">
                  <p className="text-rose-400 mb-2">No se pudo cargar la biblioteca desde el servidor.</p>
                  <p className="text-slate-500 mb-3">No se muestra como vacía a propósito: guardar ahora podría borrar tareas que sí existen. Reintenta antes de guardar o borrar nada.</p>
                  <button onClick={reloadLibrary} className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-medium">Reintentar</button>
                </div>
              )}
              {libraryLoaded && filteredLibrary.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-6">
                  {library.length === 0 ? "Todavía no has guardado ninguna tarea." : "Ninguna tarea coincide con estos filtros."}
                </p>
              )}
              {filteredLibrary.map((t) => (
                <div key={t.id} className="rounded-lg border border-slate-800 bg-slate-800/40 p-3 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    {renamingTaskId === t.id ? (
                      <div className="flex items-center gap-1.5 mb-1">
                        <input
                          autoFocus value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") { renameTask(t.id, renameDraft); setRenamingTaskId(null); } }}
                          className="flex-1 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100"
                        />
                        <button onClick={() => { renameTask(t.id, renameDraft); setRenamingTaskId(null); }} className="text-emerald-400 text-xs font-medium shrink-0">Guardar</button>
                        <button onClick={() => setRenamingTaskId(null)} className="text-slate-500 text-xs shrink-0">Cancelar</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <div className="text-sm font-medium text-slate-100 truncate">{t.name}</div>
                        <button onClick={() => { setRenamingTaskId(t.id); setRenameDraft(t.name); }} className="text-slate-500 hover:text-slate-300 shrink-0 text-xs">✎</button>
                      </div>
                    )}
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {new Date(t.savedAt).toLocaleDateString("es-ES")} · {t.summary.zoneCount} zona{t.summary.zoneCount !== 1 ? "s" : ""} · {t.summary.dims.join(", ") || "—"} · {t.summary.playerTotal} jugadores
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {t.summary.demands.length === 0 && <span className="text-[10px] text-slate-600">Sin demanda calculada</span>}
                      {t.summary.demands.map((d) => (
                        <span key={d} className="text-[10px] px-1.5 py-0.5 rounded text-white" style={{ background: QUADRANT_COLOR[d] }}>{QUADRANT_LABEL[d]}</span>
                      ))}
                    </div>
                  </div>
                  <button onClick={() => loadTask(t)} className="px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium shrink-0">Cargar</button>
                  <button onClick={() => deleteTask(t.id)} className="px-2 py-1.5 rounded-md bg-slate-700 hover:bg-rose-700 text-slate-200 text-xs shrink-0">✕</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {showUserAdmin && <UserAdminModal {...auth} />}
    </div>
  );
}
