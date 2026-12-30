import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { apiGet, apiPost } from "./lib/backend";
import { Square, Copy, Circle, Disc, RectangleHorizontal, RotateCcw, Info, Settings2, Columns2, Rows2, MousePointer2, Minus, ArrowRight, Shapes, Download, Zap } from "lucide-react";
import {
  PITCH_W_M, PITCH_H_M, SCALE, VB_W, VB_H, PLAYER_R, MIN_ZONE_PX, MARGIN_M, MARGIN, GRID, CENTER_SNAP,
  QUADRANT_COLOR, QUADRANT_LABEL, NEUTRAL_COLOR, COLOR_PALETTE, DOSAGE_BY_BAND, TEAMS, POSITIONS, COMODIN_COLOR, TEAM_COLOR, ROLE_RING,
} from "./calc/constants.js";
import penKit from "./calc/penKit.js";
import * as penOps from "./calc/penOps.js";
import { commitStroke } from "./calc/penOps.js";
import PenLayer from "./components/pitch/PenLayer.jsx";
import { clamp, snapGrid, setGridStep, lighten, curveControlPoint, zigzagPathD } from "./calc/geometry.js";
import { computeStats } from "./calc/stats.js";
import { apiGetWithRetry, fetchFreshListOrNull } from "./core/api.js";
import useAuth from "./core/useAuth.js";
import AuthGate from "./screens/AuthGate.jsx";
import UserAdminModal from "./components/UserAdminModal.jsx";
import { buildPalette, makeIndexer, encodeGifIndexed } from "./calc/gif.js";
import { sceneAt, SEGMENT_MS } from "./calc/animation.js";
import useAnimation from "./core/useAnimation.js";
import ActBtn from "./components/pitch/ActBtn.jsx";
import DataCard, { CARD_W, cardHeight } from "./components/pitch/DataCard.jsx";
import PlayerToken, { TOKEN_SCALE } from "./components/pitch/PlayerToken.jsx";
import MarkerShape from "./components/pitch/MarkerShape.jsx";
import SketchDefs from "./components/pitch/SketchDefs.jsx";
import { PITCH_BASE_SVG, PITCH_LINES_SVG } from "./components/pitch/sketchArt.js";
import { ConeArt, PoleArt, BallArt, MiniGoalArt, BigGoalArt } from "./components/pitch/MaterialArt.jsx";
import SketchShell from "./components/shell/SketchShell.jsx";
import { cleanClass } from "./calc/classification.js";
import LibraryPage from "./components/shell/LibraryPage.jsx";
import SessionStudio from "./session/SessionStudio.jsx";
import { loadSessions, saveSessions } from "./session/sessionStore.js";
import TeamPage from "./team/TeamPage.jsx";
import HomePage from "./home/HomePage.jsx";
import useCloudSync from "./lib/useCloudSync.js";
import { loadTeams, saveTeams, activeTeam, teamComplete } from "./team/teamStore.js";
import { CloseTabDialog, NewTaskDialog, SaveDialog, cleanExtras, TextDialog, PosDialog, SettingsDialog, PngDialog, GifDialog, RoleDialog } from "./components/shell/Dialogs.jsx";
const migratePens = (arr) => (arr || []).map((q) => (q.type ? q : { id: q.id, type: "free", pts: q.pts, col: q.color }));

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
  const [zoneAsk, setZoneAsk] = useState(null);
  const [markers, setMarkers] = useState([]);
  const [nextMarkerId, setNextMarkerId] = useState(1);
  const [markerDraft, setMarkerDraft] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [nextMaterialId, setNextMaterialId] = useState(1);
  const [materialColor, setMaterialColor] = useState("#f97316");
  const [texts, setTexts] = useState([]);
  const [pens, setPens] = useState([]); // trazos a mano alzada (lápiz)
  const [penInk, setPenInk] = useState(null);
  const [penHold, setPenHold] = useState(false);
  const [penMenu, setPenMenu] = useState(null);
  const [penMsg, setPenMsg] = useState("");
  const [penSeen, setPenSeen] = useState(false);
  const penMsgT = useRef(null);
  const [showNewTask, setShowNewTask] = useState(false);
  const [penRecog, setPenRecog] = useState(true);
  const [penOpen, setPenOpen] = useState("line");
  const [selPenId, setSelPenId] = useState(null);
  const penHist = useRef([]);
  const nextPenId = useRef(1);
  const [nextTextId, setNextTextId] = useState(1);
  const [editingTextId, setEditingTextId] = useState(null);
  const [editTextDraft, setEditTextDraft] = useState("");
  const [showInfo, setShowInfo] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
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
  // Hoja de sesión: su estado vive aquí para no perderlo al ir a la biblioteca de tareas a elegir una.
  const [showSession, setShowSession] = useState(false);
  // La sesión en curso se guarda sola en este dispositivo (por equipo): si Safari recarga la página o sales del módulo, se recupera tal cual.
  const STUDIO_KEYS = ["orient", "sess", "des", "princ", "asg", "mk", "cfg", "status", "libS", "rotS", "meta", "sel", "tab"];
  const studioKey = (id) => "pizarra.sesionEnCurso.v1." + id;
  const readStudio = (id) => { try { const v = JSON.parse(localStorage.getItem(studioKey(id)) || "null"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
  const [studio, setStudioRaw] = useState(() => { const t = activeTeam(loadTeams()); return t ? readStudio(t.id) : {}; });
  const setStudio = setStudioRaw;
  const [allSessions, setAllSessions] = useState(loadSessions);
  const [pickCtx, setPickCtx] = useState(null);
  // Crea tu equipo: club, escudo, colores y plantilla (la hoja de sesión los lee de aquí).
  const [showTeam, setShowTeam] = useState(false);
  const [teamsState, setTeamsStateRaw] = useState(loadTeams);
  const setTeamsState = (st) => { saveTeams(st); setTeamsStateRaw(st); };
  const team = activeTeam(teamsState);
  useEffect(() => {
    if (!teamsState.activeId) return;
    const o = {}; STUDIO_KEYS.forEach((k) => { if (studio[k] !== undefined) o[k] = studio[k]; });
    try { localStorage.setItem(studioKey(teamsState.activeId), JSON.stringify(o)); } catch (e) {}
  }, [studio, teamsState.activeId]);
  // Inicio: primera pantalla tras entrar. Las sesiones se guardan por equipo.
  const [showHome, setShowHome] = useState(true);
  useEffect(() => { if (!authedUser) setShowHome(true); }, [authedUser]);
  useCloudSync({
    enabled: !!authedUser,
    teams: teamsState,
    setTeams: (list) => setTeamsStateRaw((cur) => { const st = { teams: list, activeId: list.some((t) => t.id === cur.activeId) ? cur.activeId : (list[0] ? list[0].id : null) }; saveTeams(st); return st; }),
    sessions: allSessions,
    setSessions: (list) => { saveSessions(list); setAllSessions(list); },
  });
  const sessions = allSessions.filter((x) => x.teamId === teamsState.activeId);
  const updateSessions = (list) => {
    const next = [...allSessions.filter((x) => x.teamId !== teamsState.activeId), ...list.map((x) => ({ ...x, teamId: teamsState.activeId }))];
    saveSessions(next); setAllSessions(next);
  };
  const selectTeam = (id) => { setTeamsState({ ...teamsState, activeId: id }); setStudio(readStudio(id)); };
  const openSession = () => { setShowHome(false); setShowSession(true); };
  const goHome = () => { setShowSession(false); setShowLibrary(false); setShowTeam(false); setPickCtx(null); setShowHome(true); };
  const studioApi = useRef(null);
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
  const [tokenSize, setTokenSizeRaw] = useState(() => {
    try { const v = localStorage.getItem("pizarra.fichaTam"); return ["auto", "normal", "small", "mini"].includes(v) ? v : "auto"; } catch (err) { return "auto"; }
  });
  const setTokenSize = (v) => {
    setTokenSizeRaw(v);
    try { localStorage.setItem("pizarra.fichaTam", v); } catch (err) {}
  };
  const [compactTokens, setCompactTokensRaw] = useState(() => {
    try { return localStorage.getItem("pizarra.fichaCompacta") === "1"; } catch (err) { return false; }
  });
  const toggleCompact = () => {
    const next = !compactTokens;
    setCompactTokensRaw(next);
    try { localStorage.setItem("pizarra.fichaCompacta", next ? "1" : "0"); } catch (err) {}
  };
  // Etiqueta de datos flotante (visible, posición del centro en el campo y escala); se recuerda en este dispositivo.
  const [dataCard, setDataCardRaw] = useState(() => {
    try {
      const d = JSON.parse(localStorage.getItem("pizarra.datacard") || "null");
      if (d && Number.isFinite(d.x) && Number.isFinite(d.y) && Number.isFinite(d.k)) return { on: !!d.on, x: d.x, y: d.y, k: d.k };
    } catch (err) { /* valores por defecto */ }
    return { on: false, x: VB_W * 0.84, y: 150, k: 1 };
  });
  const setDataCard = (u) => setDataCardRaw((prev) => {
    const n = typeof u === "function" ? u(prev) : u;
    try { localStorage.setItem("pizarra.datacard", JSON.stringify(n)); } catch (err) { /* nada */ }
    return n;
  });
  // Etiquetas laterales automáticas de las zonas (medidas · EII · demanda): visibles u ocultas; se recuerda en este dispositivo.
  const [zoneLabels, setZoneLabelsRaw] = useState(() => {
    try { return localStorage.getItem("pizarra.etqZona") !== "0"; } catch (err) { return true; }
  });
  const toggleZoneLabels = () => {
    const next = !zoneLabels;
    setZoneLabelsRaw(next);
    try { localStorage.setItem("pizarra.etqZona", next ? "1" : "0"); } catch (err) { /* nada */ }
  };
  const [cardSel, setCardSel] = useState(false);
  const cardDrag = useRef(null);
  const cardGeo = useRef({});
  useEffect(() => {
    const mv = (e) => {
      const d = cardDrag.current;
      if (!d) return;
      const pt = toSvgRef.current(e.clientX, e.clientY);
      const g = cardGeo.current;
      if (d.mode === "move") setDataCard((c) => ({ ...c, x: pt.x - d.dx, y: pt.y - d.dy }));
      else setDataCard((c) => ({ ...c, k: Math.max(0.5, Math.min(3, Math.hypot(pt.x - g.cx, pt.y - g.cy) / g.half)) }));
    };
    const up = () => { cardDrag.current = null; };
    const down = (e) => { if (!(e.target.closest && e.target.closest("[data-datacard]"))) setCardSel(false); };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("pointerdown", down, true);
    return () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("pointerdown", down, true);
    };
  }, []);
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
  const [classDraft, setClassDraft] = useState(null);
  const [descDraft, setDescDraft] = useState("");
  const [extraDraft, setExtraDraft] = useState({});
  useEffect(() => {
    if (showSaveForm) {
      const lt = library.find((t) => t.id === loadedTaskId) || {};
      setClassDraft(lt.classification || null);
      setDescDraft(lt.description || "");
      setExtraDraft(lt.extras || {});
    }
  }, [showSaveForm]); // eslint-disable-line react-hooks/exhaustive-deps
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
  // --- Estado del nuevo marco (boceto) ---
  const [gridM, setGridM] = useState(0.5); // rejilla de ajuste: 1 m o 0,5 m
  setGridStep(gridM * SCALE);
  const gridStepRef = useRef(gridM * SCALE);
  gridStepRef.current = gridM * SCALE;
  const [skTeam, setSkTeam] = useState("y");
  const [skPos, setSkPos] = useState("MC");
  const [skRole, setSkRole] = useState("poseedor");
  const [cxOpen, setCxOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const toastTimer = useRef(null);
  const say = (m) => { clearTimeout(toastTimer.current); setToastMsg(m); toastTimer.current = setTimeout(() => setToastMsg(""), 2600); };
  const [acctOpen, setAcctOpen] = useState(false);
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
  const [halfSide, setHalfSide] = useState("l"); // mitad visible en ½ campo: izquierda o derecha
  const halfTransform = halfSide === "l" ? `matrix(0,1,-1,0,${VB_H + MARGIN},${MARGIN})` : `matrix(0,-1,1,0,${MARGIN},${VB_W + MARGIN})`;
  const halfRot = halfSide === "l" ? -90 : 90;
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
      return halfSide === "l" ? { x: vy - MARGIN, y: VB_H + MARGIN - vx } : { x: VB_W + MARGIN - vy, y: vx - MARGIN };
    }
    const { w, h, offX, offY } = fitBox(rect, vbW, vbH);
    const sx = vbW / w, sy = vbH / h;
    return { x: (clientX - rect.left - offX) * sx + vbX, y: (clientY - rect.top - offY) * sy + vbY };
  }, [halfMode, halfSide, vbW, vbH, vbX, vbY, halfDispW, halfDispH, zoomVB, fitBox]);
  // Imán invisible: al soltar un objeto puntual (portería, jugador, material...) cerca de
  // cualquier "guía" de la zona o subzona ACTIVA en ese momento (borde izq./der./arriba/abajo,
  // centro, o el punto medio de cada lado) — solo la seleccionada, no todas las zonas del campo
  // a la vez, para que no "salte" a una zona distinta sin querer.
  zonesRef.current = zones;
  const sceneRef = useRef(null);
  sceneRef.current = { zones, players, goalkeepers, balls, miniGoals, materials, lines, markers, texts, pens };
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
    setPens(migratePens(s.pens));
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
      const w = Math.round(vb.width / 2) * 2, h = Math.round(vb.height / 2) * 2;
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const nextPaint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const capture = () => new Promise((resolve, reject) => {
        const clone = svgEl.cloneNode(true);
        clone.setAttribute("width", w);
        clone.setAttribute("height", h);
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        clone.querySelectorAll("[data-noexport]").forEach((n) => n.remove());
        const img = new Image();
        img.onload = () => { ctx.fillStyle = "#0b1220"; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h); resolve(ctx.getImageData(0, 0, w, h).data); };
        img.onerror = reject;
        img.src = "data:image/svg+xml;charset=utf-8;base64," + btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(clone))));
      });
      const total = SEGMENT_MS * (frames.length - 1);
      const STEP = 70;
      const times = [];
      for (let t = 0; t < total; t += STEP) times.push(t);
      times.push(total);
      const shot = async (t) => { applyScene(sceneAt(frames, t, 1).scene); await nextPaint(); return capture(); };
      // La paleta global se calcula con el primer y el último fotograma (mismos colores, sin parpadeo entre fotogramas).
      const firstImg = await shot(times[0]);
      const first = new Uint8ClampedArray(firstImg);
      const lastImg = await shot(times[times.length - 1]);
      const palette = buildPalette([first, lastImg]);
      const idx = makeIndexer(palette);
      const out = [];
      for (let i = 0; i < times.length; i++) {
        const data = i === 0 ? first : i === times.length - 1 ? lastImg : await shot(times[i]);
        out.push({ indices: idx(data), delayCs: i === 0 ? 40 : i === times.length - 1 ? 100 : 7 });
        setGifExport({ progress: (i + 1) / times.length });
      }
      applyScene(frames[anim.cur] || frames[0]);
      const bytes = encodeGifIndexed(out, palette, w, h);
      const blob = new Blob([bytes], { type: "image/gif" });
      setGifExport({ url: URL.createObjectURL(blob), size: bytes.length });
    } catch (err) {
      applyScene(frames[anim.cur] || frames[0]);
      setGifExport({ error: true });
    }
  };
  // Exporta la animación como vídeo (MP4 en iPad/Safari, WebM en otros): se fotografía cada tramo y se graba la reproducción.
  const exportVideo = async () => {
    const svgEl = svgRef.current;
    const frames = anim.exportFrames();
    if (!svgEl || frames.length < 2) return;
    if (typeof window.MediaRecorder === "undefined") { setGifExport({ error: true, message: "Este navegador no permite grabar vídeo. Usa el GIF." }); return; }
    const mime = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((m) => window.MediaRecorder.isTypeSupported(m));
    if (!mime) { setGifExport({ error: true, message: "Este navegador no permite grabar vídeo. Usa el GIF." }); return; }
    setGifExport({ progress: 0 });
    setSelectedZoneId(null);
    setActiveObj(null);
    try {
      const vb = svgEl.viewBox.baseVal;
      const w = Math.round((vb.width * 0.6) / 2) * 2, h = Math.round((vb.height * 0.6) / 2) * 2;
      const nextPaint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const grab = () => new Promise((resolve, reject) => {
        const clone = svgEl.cloneNode(true);
        clone.setAttribute("width", w);
        clone.setAttribute("height", h);
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        clone.querySelectorAll("[data-noexport]").forEach((n) => n.remove());
        const img = new Image();
        img.onload = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.fillStyle = "#0b1220"; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h); resolve(c); };
        img.onerror = reject;
        img.src = "data:image/svg+xml;charset=utf-8;base64," + btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(clone))));
      });
      const FPS = 15;
      const total = SEGMENT_MS * (frames.length - 1);
      const times = [];
      for (let t = 0; t < total; t += 1000 / FPS) times.push(t);
      times.push(total);
      const shots = [];
      for (let i = 0; i < times.length; i++) {
        const { scene } = sceneAt(frames, times[i], 1);
        applyScene(scene);
        await nextPaint();
        shots.push(await grab());
        setGifExport({ progress: ((i + 1) / times.length) * 0.8 });
      }
      applyScene(frames[anim.cur] || frames[0]);
      const rec = document.createElement("canvas");
      rec.width = w; rec.height = h;
      const rctx = rec.getContext("2d");
      rctx.drawImage(shots[0], 0, 0);
      const stream = rec.captureStream(FPS);
      const chunks = [];
      const mr = new window.MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2500000 });
      mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      const done = new Promise((r) => { mr.onstop = r; });
      mr.start();
      const hold = (ms) => new Promise((r) => setTimeout(r, ms));
      await hold(300);
      for (let i = 0; i < shots.length; i++) {
        rctx.drawImage(shots[i], 0, 0);
        setGifExport({ progress: 0.8 + ((i + 1) / shots.length) * 0.2 });
        await hold(1000 / FPS);
      }
      await hold(400);
      mr.stop();
      await done;
      const ext = mime.startsWith("video/mp4") ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: mime.split(";")[0] });
      setGifExport({ url: URL.createObjectURL(blob), size: blob.size, video: true, ext });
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
  useEffect(() => { if (authedUser) reloadLibrary(); }, [authedUser?.id]);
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
            return { ...pl, ...snapToZoneCenter(sg(raw.x), sg(raw.y)) };
          })
        );
      } else if (d.type === "moveBall") {
        setBalls((bs) => bs.map((b) => {
          if (b.id !== d.id) return b;
          const raw = { x: clamp(p.x - d.offX, -MARGIN + 8, VB_W + MARGIN - 8), y: clamp(p.y - d.offY, -MARGIN + 8, VB_H + MARGIN - 8) };
          return { ...b, ...snapToZoneCenter(sg(raw.x), sg(raw.y)) };
        }));
      } else if (d.type === "moveKeeper") {
        setGoalkeepers((ks) => ks.map((k) => {
          if (k.id !== d.id) return k;
          const raw = { x: clamp(p.x - d.offX, -MARGIN + PLAYER_R, VB_W + MARGIN - PLAYER_R), y: clamp(p.y - d.offY, -MARGIN + PLAYER_R, VB_H + MARGIN - PLAYER_R) };
          return { ...k, ...snapToZoneCenter(sg(raw.x), sg(raw.y)) };
        }));
      } else if (d.type === "moveGoal") {
        setMiniGoals((gs) => gs.map((g) => {
          if (g.id !== d.id) return g;
          const raw = { x: clamp(p.x - d.offX, -MARGIN + 20, VB_W + MARGIN - 20), y: clamp(p.y - d.offY, -MARGIN + 8, VB_H + MARGIN - 8) };
          return { ...g, ...snapToZoneCenter(sg(raw.x), sg(raw.y)) };
        }));
      } else if (d.type === "drawLine") {
        setLineDraft({ x1: sg(d.startX), y1: sg(d.startY), x2: sg(p.x), y2: sg(p.y) });
      } else if (d.type === "drawMarker") {
        const sx1 = sg(d.startX), sy1 = sg(d.startY), sx2 = sg(p.x), sy2 = sg(p.y);
        setMarkerDraft({ x: Math.min(sx1, sx2), y: Math.min(sy1, sy2), w: Math.abs(sx2 - sx1), h: Math.abs(sy2 - sy1) });
      } else if (d.type === "moveLine") {
        setLines((ls) => ls.map((l) => (l.id === d.id ? { ...l, x1: l.x1 + (p.x - d.lastX), y1: l.y1 + (p.y - d.lastY), x2: l.x2 + (p.x - d.lastX), y2: l.y2 + (p.y - d.lastY) } : l)));
        dragRef.current = { ...d, lastX: p.x, lastY: p.y };
      } else if (d.type === "resizeLineEnd") {
        setLines((ls) => ls.map((l) => (l.id === d.id ? (d.end === 1 ? { ...l, x1: sg(p.x), y1: sg(p.y) } : { ...l, x2: sg(p.x), y2: sg(p.y) }) : l)));
      } else if (d.type === "moveMarker") {
        setMarkers((ms) => ms.map((m) => (m.id === d.id ? { ...m, x: clamp(sg(p.x - d.offX), -MARGIN, VB_W + MARGIN - m.w), y: clamp(sg(p.y - d.offY), -MARGIN, VB_H + MARGIN - m.h) } : m)));
      } else if (d.type === "resizeMarker") {
        // El puntero se pasa al sistema local de la marca (por si está girada) y se reutiliza la lógica de las zonas.
        const o = d.orig, cx0 = o.x + o.w / 2, cy0 = o.y + o.h / 2, a = -((o.rot || 0) * Math.PI) / 180;
        const dx = p.x - cx0, dy = p.y - cy0;
        const lx = cx0 + dx * Math.cos(a) - dy * Math.sin(a), ly = cy0 + dx * Math.sin(a) + dy * Math.cos(a);
        const sxp = sg(lx), syp = sg(ly);
        setMarkers((ms) => ms.map((m) => {
          if (m.id !== d.id) return m;
          let { x, y, w, h } = o;
          if (d.corner.includes("e")) w = clamp(sxp - x, MIN_ZONE_PX, VB_W - x);
          if (d.corner.includes("s")) h = clamp(syp - y, MIN_ZONE_PX, VB_H - y);
          if (d.corner.includes("w")) { const nx = Math.min(sxp, o.x + o.w - MIN_ZONE_PX); w = o.x + o.w - nx; x = nx; }
          if (d.corner.includes("n")) { const ny = Math.min(syp, o.y + o.h - MIN_ZONE_PX); h = o.y + o.h - ny; y = ny; }
          // Con la marca girada, el centro cambia al redimensionar: se recoloca para que el lado opuesto se quede fijo en pantalla.
          const rot = ((o.rot || 0) * Math.PI) / 180, cs = Math.cos(rot), sn = Math.sin(rot);
          const ax = d.corner.includes("e") ? o.x : d.corner.includes("w") ? o.x + o.w : o.x + o.w / 2;
          const ay = d.corner.includes("s") ? o.y : d.corner.includes("n") ? o.y + o.h : o.y + o.h / 2;
          const toW = (bx, by, bw, bh, px, py) => { const ccx = bx + bw / 2, ccy = by + bh / 2, ddx = px - ccx, ddy = py - ccy; return { x: ccx + ddx * cs - ddy * sn, y: ccy + ddx * sn + ddy * cs }; };
          const nax = d.corner.includes("e") ? x : d.corner.includes("w") ? x + w : x + w / 2;
          const nay = d.corner.includes("s") ? y : d.corner.includes("n") ? y + h : y + h / 2;
          const w0 = toW(o.x, o.y, o.w, o.h, ax, ay), w1 = toW(x, y, w, h, nax, nay);
          return { ...m, x: x + (w0.x - w1.x), y: y + (w0.y - w1.y), w, h };
        }));
      } else if (d.type === "moveMaterial") {
        setMaterials((ms) => ms.map((m) => {
          if (m.id !== d.id) return m;
          const raw = { x: clamp(p.x - d.offX, -MARGIN + 10, VB_W + MARGIN - 10), y: clamp(p.y - d.offY, -MARGIN + 10, VB_H + MARGIN - 10) };
          return { ...m, ...snapToZoneCenter(sg(raw.x), sg(raw.y)) };
        }));
      } else if (d.type === "moveText") {
        setTexts((ts) => ts.map((t) => (t.id === d.id ? { ...t, x: clamp(sg(p.x - d.offX), -MARGIN, VB_W + MARGIN), y: clamp(sg(p.y - d.offY), -MARGIN, VB_H + MARGIN) } : t)));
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
            else setZoneAsk(id);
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
                arrow: drawTool === "arrow" || drawTool === "curvearrow" || drawTool === "zigzag",
                color: drawColor,
                curve: drawTool === "curveline" || drawTool === "curvearrow" ? true : drawTool === "line" || drawTool === "arrow" ? lineCurve : false,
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
  // --- Lápiz: reconocimiento de formas y edición, portados del boceto (penKit / penOps) ---
  const penCfg = useRef({});
  penCfg.current = { recog: penRecog, open: penOpen, color: drawColor };
  const penDrag = useRef(null);
  const penUntil = useRef(0);
  const penSaw = useRef(false);
  const toSvgRef = useRef(toSvgPoint);
  toSvgRef.current = toSvgPoint;
  const penFlash = (m) => { setPenMsg(m); clearTimeout(penMsgT.current); penMsgT.current = setTimeout(() => setPenMsg(""), 2600); };
  const penSave = () => { penHist.current.push(JSON.stringify(sceneRef.current.pens)); if (penHist.current.length > 60) penHist.current.shift(); };
  const penSet = (id, fn) => setPens((ps) => ps.map((q) => (q.id === id ? fn(q) : q)));
  const penBegin = (e) => {
    let type = e.pointerType || "mouse";
    if (type === "pen") { penUntil.current = Date.now() + 900; if (!penSaw.current) { penSaw.current = true; setPenSeen(true); } }
    if (type === "touch" && Date.now() < penUntil.current) return null; // rechazo de palma
    if (type === "touch" && !penSaw.current) type = "pen";
    return type;
  };
  const penTap = (id, p) => {
    const o = sceneRef.current.pens.find((x) => x.id === id);
    if (!o) return;
    setSelPenId(id);
    if (penKit.isLine(o) && p && Math.hypot(p[0] - o.e[0], p[1] - o.e[1]) < 24) {
      penSave(); penSet(id, (q) => ({ ...q, arrow: !q.arrow }));
      penFlash((o.arrow ? "Punta quitada" : "Punta de flecha añadida") + " · toca el extremo para alternar");
    } else if (penKit.isLine(o)) {
      penSave(); penSet(id, (q) => ({ ...q, dash: !q.dash }));
      penFlash((o.dash ? "Continua" : "Discontinua") + " · toca otra vez para alternar");
    } else if (penKit.isZone(o)) penFlash("Forma seleccionada" + (o.eii ? " · zona con EII" : " · marca sin EII") + " · toca la etiqueta para cambiarlo");
  };
  const penCommit = (pts, hold) => {
    const cfg = penCfg.current;
    const sn = (v) => snapGrid(v);
    const r = commitStroke(pts, hold, {
      recog: cfg.recog, open: cfg.open, tool: "pen", shapes: sceneRef.current.pens, color: cfg.color || "#FACC15",
      ctx: { sn, spt: (p) => [sn(p[0]), sn(p[1])], grid: gridStepRef.current, open: cfg.open, id: nextPenId.current },
    });
    if (!r) return;
    if (r.erase != null) { penSave(); setPens((ps) => ps.filter((q) => q.id !== r.erase)); setSelPenId(null); }
    else if (r.shape) { penSave(); nextPenId.current += 1; setPens((ps) => [...ps, r.shape]); setSelPenId(r.shape.id); setPenMenu(null); }
    penFlash(r.msg);
  };
  const penStartDraw = (e, type, hit) => {
    const p = toSvgPoint(e.clientX, e.clientY);
    const c = { mode: "draw", pts: [[p.x, p.y]], hold: false, tap: hit, id: e.pointerId, timer: null, lp: null };
    penDrag.current = c;
    setPenMenu(null);
    setPenInk([[p.x, p.y]]);
    if (hit != null) {
      const o = sceneRef.current.pens.find((x) => x.id === hit);
      c.lp = setTimeout(() => {
        if (penDrag.current !== c || penKit.plen(c.pts) > 9 || !o) return;
        clearTimeout(c.timer);
        const b = penKit.bbOf(o), q = c.pts[c.pts.length - 1];
        setPenInk(null); setSelPenId(o.id); penFlash("Moviendo · arrastra y suelta");
        Object.assign(c, { mode: "shape", o, ax: b.x, ay: b.y, sx: q[0], sy: q[1], noTap: true, moved: false });
      }, 350);
    }
    return type;
  };
  // Pulsar sobre una forma (en Seleccionar: seleccionar y mover; con el lápiz: ver pDown del boceto)
  const onPenShapeDown = (e, id) => {
    e.stopPropagation();
    const o = sceneRef.current.pens.find((x) => x.id === id);
    if (!o) return;
    setSelectedZoneId(null); setActiveObj(null);
    const p = toSvgPoint(e.clientX, e.clientY);
    const b = penKit.bbOf(o);
    const move = (noTap) => { penDrag.current = { mode: "shape", o, ax: b.x, ay: b.y, sx: p.x, sy: p.y, noTap, moved: false, id: e.pointerId }; };
    if (!drawTool) { setSelPenId(id); setPenMenu(null); move(true); return; }
    const type = penBegin(e);
    if (!type) return;
    if (selPenId === id || type === "touch") { setPenMenu(null); move(false); return; }
    penStartDraw(e, type, id);
  };
  const onPenHandle = (kind, arg, e) => {
    e.stopPropagation();
    const o = sceneRef.current.pens.find((x) => x.id === selPenId);
    if (!o) return;
    const p = toSvgPoint(e.clientX, e.clientY);
    setPenMenu(null);
    const base = { o, id: e.pointerId, moved: false };
    if (kind === "rot") penDrag.current = { ...base, mode: "rotate", ctr: penOps.rotCenter(o), a0: (Math.atan2(p.y - penOps.rotCenter(o)[1], p.x - penOps.rotCenter(o)[0]) * 180) / Math.PI };
    else if (kind === "ep") penDrag.current = { ...base, mode: "endpoint", k: arg };
    else if (kind === "corner") penDrag.current = { ...base, mode: "resize", rs: penOps.resizeStart(o, arg) };
  };
  const onPenLabel = (id, e) => { e.stopPropagation(); setSelPenId(id); setPenMenu((m) => (m === id ? null : id)); penFlash("Elige si esta forma cuenta EII"); };
  const onPenPick = (id, v, e) => { e.stopPropagation(); penSave(); penSet(id, (q) => ({ ...q, eii: v })); setPenMenu(null); penFlash(v ? "Cuenta EII" : "Sin EII (marca)"); };
  const onPenToggle = (id, k, e) => { e.stopPropagation(); penSave(); penSet(id, (q) => ({ ...q, [k]: !q[k] })); };
  const onPenDelete = (id, e) => { e.stopPropagation(); penSave(); setPens((ps) => ps.filter((q) => q.id !== id)); setSelPenId(null); setPenMenu(null); penFlash("Forma eliminada"); };
  useEffect(() => {
    const onMove = (e) => {
      const d = penDrag.current;
      if (!d || (d.id !== undefined && e.pointerId !== undefined && e.pointerId !== d.id)) return;
      const pt = toSvgRef.current(e.clientX, e.clientY);
      const p = [pt.x, pt.y];
      if (d.mode === "draw") {
        const prev = d.pts[d.pts.length - 1];
        const evs = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
        for (const x of evs.length ? evs : [e]) { const q = toSvgRef.current(x.clientX, x.clientY); d.pts.push([q.x, q.y]); }
        const q = d.pts[d.pts.length - 1];
        if (Math.hypot(q[0] - prev[0], q[1] - prev[1]) > 3) {
          d.hold = false; setPenHold(false); clearTimeout(d.timer);
          d.timer = setTimeout(() => { if (penDrag.current !== d || penKit.plen(d.pts) < 40) return; d.hold = true; setPenHold(true); }, 450);
        }
        setPenInk(d.pts.slice());
        return;
      }
      const g = gridStepRef.current, sn = (v) => snapGrid(v);
      const mark = () => { if (!d.moved) { d.moved = true; penSave(); } };
      const o = d.o;
      if (d.mode === "shape") {
        const n = penOps.moveShape(o, d, p, sn);
        const b = penKit.bbOf(n);
        if (b.x !== penKit.bbOf(o).x || b.y !== penKit.bbOf(o).y) { mark(); penSet(o.id, () => n); }
      } else if (d.mode === "rotate") {
        mark();
        const r = penOps.rotateShape(o, d.ctr, d.a0, p);
        penSet(o.id, () => r.o); penFlash("Girando · " + r.deg + "°");
      } else if (d.mode === "resize") {
        mark();
        const r = penOps.resizeShape(o, d.rs, p, g);
        penSet(o.id, () => r.o); penFlash(penKit.f1(r.w) + " × " + penKit.f1(r.h) + " m");
      } else if (d.mode === "endpoint") {
        mark();
        const n = penOps.endpointShape(o, d.k, p, (q) => [sn(q[0]), sn(q[1])], g);
        penSet(o.id, () => n);
        penFlash("Ajustando · " + (Math.hypot(n.e[0] - n.s[0], n.e[1] - n.s[1]) / 10).toFixed(1).replace(".", ",") + " m");
      }
    };
    const onUp = (e) => {
      const d = penDrag.current;
      if (!d || (d.id !== undefined && e.pointerId !== undefined && e.pointerId !== d.id)) return;
      penDrag.current = null;
      clearTimeout(d.timer); clearTimeout(d.lp);
      if (d.mode === "draw") {
        setPenInk(null); setPenHold(false);
        const L = penKit.plen(d.pts);
        if (L < 14 && d.tap != null) { penTap(d.tap, d.pts[0]); return; }
        if (L < 14) { setSelPenId(null); setPenMenu(null); return; }
        penCommit(d.pts, d.hold);
        return;
      }
      if (d.mode === "shape" && !d.moved && !d.noTap) penTap(d.o.id, [d.sx, d.sy]);
      else if (d.mode === "endpoint" && d.k === "e" && !d.moved && penKit.isLine(d.o)) penTap(d.o.id, d.o.e);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);
  const penUndo = () => {
    const h = penHist.current.pop();
    if (!h) return;
    setPens(JSON.parse(h));
    setSelPenId(null); setPenMenu(null);
    penFlash("Deshecho");
  };
  const penClear = () => {
    if (!sceneRef.current.pens.length) return;
    penSave();
    setPens([]);
    setSelPenId(null); setPenMenu(null);
    penFlash("Pizarra limpia");
  };
  const penDelete = () => {
    if (selPenId === null) return;
    penSave();
    setPens((ps) => ps.filter((q) => q.id !== selPenId));
    setSelPenId(null); setPenMenu(null);
  };
  const startCreate = (e) => {
    if (openPanel) setOpenPanel(null);
    if (drawTool === "line" || drawTool === "curveline" || drawTool === "arrow" || drawTool === "curvearrow" || drawTool === "zigzag") {
      const p = toSvgPoint(e.clientX, e.clientY);
      dragRef.current = { type: "drawLine", startX: p.x, startY: p.y };
      setLineDraft({ x1: p.x, y1: p.y, x2: p.x, y2: p.y });
      return;
    }
    if (drawTool === "pen") {
      const type = penBegin(e);
      if (!type) return;
      if (type === "touch") { setSelPenId(null); setPenMenu(null); return; }
      penStartDraw(e, type, null);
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
    setZones((zs) => [...zs, { id, x: viewMode === "half" && halfSide === "r" ? VB_W / 2 : 0, y: 0, w: VB_W / 2, h: VB_H }]);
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
    if (drawTool === "pen" && (e.pointerType === "pen" || Date.now() < penUntil.current)) return;
    e.stopPropagation();
    setActiveObj({ kind: "player", id });
    const pl = players.find((p) => p.id === id);
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "movePlayer", id, offX: p.x - pl.x, offY: p.y - pl.y };
  };
  const startMoveBall = (id) => (e) => {
    if (drawTool === "pen" && (e.pointerType === "pen" || Date.now() < penUntil.current)) return;
    e.stopPropagation();
    setActiveObj({ kind: "ball", id });
    const b = balls.find((x) => x.id === id);
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveBall", id, offX: p.x - b.x, offY: p.y - b.y };
  };
  const startMoveGoal = (id) => (e) => {
    if (drawTool === "pen" && (e.pointerType === "pen" || Date.now() < penUntil.current)) return;
    e.stopPropagation();
    setActiveObj({ kind: "goal", id });
    const g = miniGoals.find((x) => x.id === id);
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveGoal", id, offX: p.x - g.x, offY: p.y - g.y };
  };
  const addPlayer = (team, posArg = newPos, roleArg = newRole) => {
    const cx = zones.find((z) => z.id === selectedZoneId);
    const base = cx ? { x: cx.x + cx.w / 2, y: cx.y + cx.h / 2 } : { x: VB_W / 2, y: VB_H / 2 };
    setPlayers((ps) => [...ps, { id: nextId, team, role: team === "comodin" ? "poseedor" : roleArg, pos: posArg, x: base.x + ((ps.length * 17) % 80) - 40, y: base.y + ((ps.length * 11) % 60) - 30 }]);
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
    if (drawTool === "pen" && (e.pointerType === "pen" || Date.now() < penUntil.current)) return;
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
  const startResizeMarker = (marker, corner) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "marker", id: marker.id });
    dragRef.current = { type: "resizeMarker", id: marker.id, corner, orig: { x: marker.x, y: marker.y, w: marker.w, h: marker.h, rot: marker.rotation || 0 } };
  };
  const startMoveMarker = (marker) => (e) => {
    e.stopPropagation();
    setActiveObj({ kind: "marker", id: marker.id });
    const p = toSvgPoint(e.clientX, e.clientY);
    dragRef.current = { type: "moveMarker", id: marker.id, offX: p.x - marker.x, offY: p.y - marker.y };
  };
  // Duplicar el objeto seleccionado (se coloca desplazado y queda seleccionado para arrastrarlo).
  const DUP = 34;
  const dupObj = (kind, id) => {
    if (kind === "player") { const o = players.find((q) => q.id === id); if (!o) return; setPlayers((ps) => [...ps, { ...o, id: nextId, x: o.x + DUP, y: o.y + DUP }]); setActiveObj({ kind, id: nextId }); setNextId((n) => n + 1); }
    else if (kind === "keeper") { const o = goalkeepers.find((q) => q.id === id); if (!o) return; setGoalkeepers((ks) => [...ks, { ...o, id: nextKeeperId, x: o.x + DUP, y: o.y + DUP }]); setActiveObj({ kind, id: nextKeeperId }); setNextKeeperId((n) => n + 1); }
    else if (kind === "ball") { const o = balls.find((q) => q.id === id); if (!o) return; setBalls((bs) => [...bs, { ...o, id: nextBallId, x: o.x + DUP, y: o.y + DUP }]); setActiveObj({ kind, id: nextBallId }); setNextBallId((n) => n + 1); }
    else if (kind === "goal") { const o = miniGoals.find((q) => q.id === id); if (!o) return; setMiniGoals((gs) => [...gs, { ...o, id: nextGoalId, x: o.x + DUP, y: o.y + DUP }]); setActiveObj({ kind, id: nextGoalId }); setNextGoalId((n) => n + 1); }
    else if (kind === "material") { const o = materials.find((q) => q.id === id); if (!o) return; setMaterials((ms) => [...ms, { ...o, id: nextMaterialId, x: o.x + DUP, y: o.y + DUP }]); setActiveObj({ kind, id: nextMaterialId }); setNextMaterialId((n) => n + 1); }
    else if (kind === "text") { const o = texts.find((q) => q.id === id); if (!o) return; setTexts((ts) => [...ts, { ...o, id: nextTextId, x: o.x + DUP, y: o.y + DUP }]); setActiveObj({ kind, id: nextTextId }); setNextTextId((n) => n + 1); }
    else if (kind === "marker") { const o = markers.find((q) => q.id === id); if (!o) return; setMarkers((ms) => [...ms, { ...o, id: nextMarkerId, x: o.x + DUP, y: o.y + DUP }]); setActiveObj({ kind, id: nextMarkerId }); setNextMarkerId((n) => n + 1); }
    else if (kind === "line") { const o = lines.find((q) => q.id === id); if (!o) return; setLines((ls) => [...ls, { ...o, id: nextLineId, x1: o.x1 + DUP, y1: o.y1 + DUP, x2: o.x2 + DUP, y2: o.y2 + DUP }]); setActiveObj({ kind, id: nextLineId }); setNextLineId((n) => n + 1); }
  };
  const removeMarker = (id) => setMarkers((ms) => ms.filter((m) => m.id !== id));
  const rotateMarker = (id) => setMarkers((ms) => ms.map((m) => (m.id === id ? { ...m, rotation: ((m.rotation || 0) + 45) % 360 } : m)));
  const startMoveMaterial = (id) => (e) => {
    if (drawTool === "pen" && (e.pointerType === "pen" || Date.now() < penUntil.current)) return;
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
    if (drawTool === "pen" && (e.pointerType === "pen" || Date.now() < penUntil.current)) return;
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
        ...(cleanClass(classDraft) ? { classification: cleanClass(classDraft) } : {}),
        ...(descDraft.trim() ? { description: descDraft.trim() } : {}),
        ...(cleanExtras(extraDraft) ? { extras: cleanExtras(extraDraft) } : {}),
        data: { zones, players, goalkeepers, balls, miniGoals, lines, markers, materials, texts, pens, frames: anim.exportFrames(), view: { mode: viewMode, side: halfSide } },
      };
      const newLib = [task, ...fresh];
      const ok = await persistLibrary(newLib);
      if (ok) {
        markSaved();
        setLibrary(newLib);
        setLoadedTaskId(task.id);
        setShowSaveForm(false);
        setSaveNameDraft("");
        setClassDraft(null);
        setDescDraft("");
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
              classification: cleanClass(classDraft),
              description: descDraft.trim() || undefined,
              extras: cleanExtras(extraDraft) || undefined,
              summary: {
                zoneCount: zones.length,
                dims: zones.map((z) => `${(z.w / SCALE).toFixed(1)}×${(z.h / SCALE).toFixed(1)}m`),
                demands,
                maxTeamPlayers,
                playerTotal: players.length,
              },
              data: { zones, players, goalkeepers, balls, miniGoals, lines, markers, materials, texts, pens, frames: anim.exportFrames(), view: { mode: viewMode, side: halfSide } },
            }
          : t
      );
      const ok = await persistLibrary(newLib);
      if (ok) {
        markSaved();
        setLibrary(newLib);
        setShowSaveForm(false);
      }
    } finally {
      setLibBusy(false);
    }
  };
  // --- Varias tareas abiertas (pestañas). La activa vive en el editor; las demás, en una foto de su escena. ---
  const MAX_TABS = 6;
  const TABS_KEY = "pizarra.tabs.v1";
  const EMPTY_SIG = JSON.stringify(Array(11).fill([]));
  const nextOf = (arr) => (arr || []).reduce((m, x) => Math.max(m, (x && x.id) || 0), 0) + 1;
  const loadScene = (d, taskId) => {
    d = d || {};
    setZones(d.zones || []); setNextZoneId(nextOf(d.zones));
    setPlayers(d.players || []); setNextId(nextOf(d.players));
    setBalls(d.balls || []); setNextBallId(nextOf(d.balls));
    setGoalkeepers(d.goalkeepers || []); setNextKeeperId(nextOf(d.goalkeepers));
    setMiniGoals(d.miniGoals || []); setNextGoalId(nextOf(d.miniGoals));
    setLines(d.lines || []); setNextLineId(nextOf(d.lines));
    setMarkers(d.markers || []); setNextMarkerId(nextOf(d.markers));
    setMaterials(d.materials || []); setNextMaterialId(nextOf(d.materials));
    setTexts(d.texts || []); setNextTextId(nextOf(d.texts));
    const mp = migratePens(d.pens);
    setPens(mp);
    nextPenId.current = nextOf(mp);
    penHist.current = [];
    anim.loadFrames(d.frames);
    setLineDraft(null); setMarkerDraft(null); setEditingTextId(null); setPngUrl(null);
    setSelectedZoneId(null); setActiveObj(null); setSelPenId(null); setPenMenu(null);
    setDrawTool(null); setZoomedZoneId(null);
    setLoadedTaskId(taskId || null);
  };
  const [tabs, setTabs] = useState([{ id: 1, snap: null, dirty: false, savedSig: EMPTY_SIG, loadedTaskId: null }]);
  const [activeTab, setActiveTab] = useState(1);
  const [closeAsk, setCloseAsk] = useState(null);
  const tabSeq = useRef(2);
  const activeTabRef = useRef(1);
  activeTabRef.current = activeTab;
  const pendingSync = useRef(null); // { id, force }: tras cargar, la escena resultante es la referencia "guardada"
  const sceneSig = useMemo(
    () => JSON.stringify([zones, players, goalkeepers, balls, miniGoals, materials, lines, markers, texts, pens, anim.frames]),
    [zones, players, goalkeepers, balls, miniGoals, materials, lines, markers, texts, pens, anim.frames]
  );
  const sigRef = useRef(sceneSig);
  sigRef.current = sceneSig;
  useEffect(() => {
    const p = pendingSync.current;
    if (!p) return;
    pendingSync.current = null;
    if (p.force) setTabs((ts) => ts.map((t) => (t.id === p.id ? { ...t, savedSig: sigRef.current, dirty: false } : t)));
  });
  const snapNow = () => ({ scene: sceneRef.current, frames: anim.exportFrames() });
  const dirtyOf = (t) => (t.id === activeTab ? sceneSig !== t.savedSig : t.dirty);
  const stashed = () => {
    const snap = snapNow();
    return tabs.map((t) => (t.id === activeTab ? { ...t, snap, dirty: sceneSig !== t.savedSig, loadedTaskId } : t));
  };
  const restoreTab = (t, force) => {
    if (t.snap) loadScene({ ...t.snap.scene, frames: t.snap.frames }, t.loadedTaskId);
    else loadScene({}, t.loadedTaskId);
    pendingSync.current = { id: t.id, force: force || !t.dirty };
  };
  const switchTab = (id) => {
    if (id === activeTab) return;
    const next = stashed();
    const tgt = next.find((t) => t.id === id);
    if (!tgt) return;
    setTabs(next);
    setActiveTab(id);
    restoreTab(tgt, false);
  };
  const newTab = () => {
    if (tabs.length >= MAX_TABS) { say("Ya hay " + MAX_TABS + " tareas abiertas: cierra alguna para abrir otra"); return false; }
    const next = stashed();
    const id = tabSeq.current++;
    setTabs([...next, { id, snap: null, dirty: false, savedSig: EMPTY_SIG, loadedTaskId: null }]);
    setActiveTab(id);
    loadScene({}, null);
    pendingSync.current = { id, force: true };
    return true;
  };
  const openTask = (task) => {
    const hit = tabs.find((t) => (t.id === activeTab ? loadedTaskId : t.loadedTaskId) === task.id);
    if (hit) { switchTab(hit.id); setShowLibrary(false); return; }
    const cur = tabs.find((t) => t.id === activeTab);
    const reuse = cur && !loadedTaskId && sceneSig === cur.savedSig && sceneSig === EMPTY_SIG;
    if (reuse) {
      setTabs(tabs.map((t) => (t.id === activeTab ? { ...t, loadedTaskId: task.id } : t)));
      loadScene(task.data, task.id);
      pendingSync.current = { id: activeTab, force: true };
    } else {
      if (tabs.length >= MAX_TABS) { setLibError("Ya hay " + MAX_TABS + " tareas abiertas: cierra alguna pestaña para abrir otra."); return; }
      const next = stashed();
      const id = tabSeq.current++;
      setTabs([...next, { id, snap: null, dirty: false, savedSig: EMPTY_SIG, loadedTaskId: task.id }]);
      setActiveTab(id);
      loadScene(task.data, task.id);
      pendingSync.current = { id, force: true };
    }
    setShowLibrary(false);
  };
  const doCloseTab = (id) => {
    setCloseAsk(null);
    if (tabs.length === 1) {
      loadScene({}, null);
      setTabs([{ id, snap: null, dirty: false, savedSig: EMPTY_SIG, loadedTaskId: null }]);
      pendingSync.current = { id, force: true };
      return;
    }
    const idx = tabs.findIndex((t) => t.id === id);
    const rest = tabs.filter((t) => t.id !== id);
    if (id !== activeTab) { setTabs(rest); return; }
    const n = rest[Math.min(idx, rest.length - 1)];
    setTabs(rest);
    setActiveTab(n.id);
    restoreTab(n, false);
  };
  const closeTab = (id) => {
    const t = tabs.find((x) => x.id === id);
    if (t && dirtyOf(t)) setCloseAsk(id); else doCloseTab(id);
  };
  const markSaved = () => { pendingSync.current = { id: activeTabRef.current, force: true }; };
  const tabLabel = (t) => {
    const tid = t.id === activeTab ? loadedTaskId : t.loadedTaskId;
    const task = tid ? library.find((x) => x.id === tid) : null;
    return task ? task.name : "Nueva tarea";
  };
  // Borradores: las pestañas se guardan en este navegador para recuperarlas si se recarga la página.
  useEffect(() => {
    const h = setTimeout(() => {
      try {
        const out = tabs.map((t) => (t.id === activeTab ? { ...t, snap: snapNow(), dirty: sceneSig !== t.savedSig, loadedTaskId } : t));
        if (out.length === 1 && !out[0].dirty && !out[0].loadedTaskId) { localStorage.removeItem(TABS_KEY); return; }
        localStorage.setItem(TABS_KEY, JSON.stringify({ active: activeTab, seq: tabSeq.current, tabs: out }));
      } catch { /* sin espacio o bloqueado: no pasa nada */ }
    }, 800);
    return () => clearTimeout(h);
  }, [tabs, activeTab, sceneSig, loadedTaskId]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(TABS_KEY);
      if (!raw) return;
      const st = JSON.parse(raw);
      if (!st || !Array.isArray(st.tabs) || !st.tabs.length) return;
      const act = st.tabs.find((t) => t.id === st.active) || st.tabs[0];
      tabSeq.current = Math.max(st.seq || 2, ...st.tabs.map((t) => t.id + 1));
      setTabs(st.tabs);
      setActiveTab(act.id);
      restoreTab(act, false);
    } catch { /* borrador ilegible: se ignora */ }
  }, []);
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
      setTabs((ts) => ts.map((t) => (t.loadedTaskId === id ? { ...t, loadedTaskId: null } : t)));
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
  const classifyTask = async (id, classification, description, extras) => {
    setLibError(null);
    const fresh = await fetchFreshListOrNull("getTasks");
    if (fresh === null) {
      setLibError("No se pudo comprobar la biblioteca (sin conexión). No se ha cambiado nada: inténtalo de nuevo.");
      return false;
    }
    const newLib = fresh.map((t) => { if (t.id !== id) return t; const { classification: _o, description: _d, extras: _x, ...rest } = t; return { ...rest, ...(classification ? { classification } : {}), ...(description ? { description } : {}), ...(extras ? { extras } : {}) }; });
    const ok = await persistLibrary(newLib);
    if (ok) setLibrary(newLib);
    return ok;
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
        clone.querySelectorAll("[data-noexport]").forEach((n) => n.remove());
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
    setPens([]);
    penHist.current = [];
    setSelPenId(null);
    setNextTextId(1);
    setEditingTextId(null);
    setDrawTool(null);
    setActiveObj(null);
    setPngUrl(null);
    setLoadedTaskId(null);
    setZoomedZoneId(null);
    setTabs((ts) => ts.map((t) => (t.id === activeTabRef.current ? { ...t, savedSig: EMPTY_SIG, dirty: false, loadedTaskId: null, snap: null } : t)));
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
  if (users === null || showNewRecoveryCode || !authedUser) return <AuthGate {...auth} />;
  const passThru = ["line", "curveline", "arrow", "curvearrow", "zigzag", "marker"].includes(drawTool) || (drawTool === "pen" && !penSeen);
  const fieldDims = zoomVB ? [zoomVB.w, zoomVB.h] : halfMode ? [halfDispW, halfDispH] : [vbW, vbH];
  const fieldAR = Number((fieldDims[0] / fieldDims[1]).toFixed(4));
  // ---------- Enlace entre el boceto (SketchShell) y las funciones de la app ----------
  const SK_TEAM = { y: "yellow", b: "blue", r: "red", g: "green", o: "orange", n: "black", s: "sky", c: "comodin" };
  const SK_T = { y: ["Amarillo", "#EAB308", "#111827"], b: ["Azul", "#2563EB", "#FFFFFF"], r: ["Rojo", "#DC2626", "#FFFFFF"], g: ["Verde", "#16A34A", "#111827"], o: ["Naranja", "#EA580C", "#111827"], n: ["Negro", "#1F2937", "#FFFFFF"], s: ["Celeste", "#0EA5E9", "#0B1220"], c: ["Comodín", "#E2E8F0", "#111827"] };
  const skMix = (h, k) => { const n = parseInt(h.slice(1), 16); const t = k > 0 ? 255 : 0; const a = Math.abs(k); const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (t - c) * a)); return "rgb(" + ch.join(",") + ")"; };
  const SK_POS = [["PT", "Portero"], ["LD", "Lateral derecho"], ["LI", "Lateral izquierdo"], ["CT", "Central"], ["MC", "Mediocentro"], ["INT", "Interior"], ["EXT", "Extremo"], ["DL", "Delantero"], ["", "Sin posición"]];
  const skOn = "background:#fff;color:#0F172A;box-shadow:0 1px 2px rgba(15,23,42,.12);";
  const skOff = "background:transparent;color:#566070;box-shadow:none;";
  // Tamaño de las fichas: fijo, o "auto" (se reducen si alguna zona tiene pocos m² por jugador).
  let tokenScale = ({ normal: TOKEN_SCALE, small: 0.68, mini: 0.54 })[tokenSize];
  if (tokenScale === undefined) {
    let minRatio = Infinity;
    zones.forEach((z) => {
      const st = computeStats(z, players, thresholds);
      if (st.inside.length >= 3 && st.areaM2 > 0) minRatio = Math.min(minRatio, st.areaM2 / st.inside.length);
    });
    tokenScale = !isFinite(minRatio) || minRatio >= 50 ? TOKEN_SCALE : minRatio <= 15 ? 0.62 : 0.62 + ((minRatio - 15) / 35) * (TOKEN_SCALE - 0.62);
  }
  // Etiqueta de datos flotante: contenido en vivo (cambia al mover fichas y al reproducir la animación).
  const CARD_LIGHT = { resistencia: "#FDA4AF", fuerza: "#C4B5FD", velocidad: "#93C5FD", recuperatorio: "#6EE7B7" };
  const fmtM = (n) => String(+(n / SCALE).toFixed(1)).replace(".", ",");
  const cardBlocks = zones.slice(0, 3).map((z, i) => {
    const st = computeStats(z, players, thresholds);
    const q = st.quadrant;
    const eiiS = st.eii !== null ? String(Math.round(st.eii)) : "–";
    const roles = st.poseedores || st.defensores ? ` · ${st.poseedores}A/${st.defensores}D` : "";
    return {
      title: zones.length > 1 ? `Zona ${i + 1}` : "Zona", dims: `${fmtM(z.w)}×${fmtM(z.h)} m`, eii: eiiS, eiiW: eiiS.length * 15 + 6,
      color: (q && QUADRANT_COLOR[q]) || "#334155", light: (q && CARD_LIGHT[q]) || "#CBD5E1",
      demand: q ? QUADRANT_LABEL[q] : "Sin jugadores", line: `${Math.round(st.areaM2)} m² · ${st.inside.length} jug.${roles}`,
    };
  });
  const cardHead = anim.frames.length > 1 ? `FOTOGRAMA ${anim.cur + 1}/${anim.frames.length}` : null;
  const cardH = cardHeight(cardBlocks, !!cardHead);
  // Centro visible: en ½ campo se mantiene dentro de la mitad que se ve.
  const cardLo = halfMode ? (halfSide === "l" ? 0 : VB_W / 2) : 0, cardHi = halfMode ? (halfSide === "l" ? VB_W / 2 : VB_W) : VB_W;
  const cardC = { x: Math.max(cardLo + 70, Math.min(cardHi - 70, dataCard.x)), y: Math.max(60, Math.min(VB_H - 60, dataCard.y)) };
  cardGeo.current = { cx: cardC.x, cy: cardC.y, half: Math.hypot(CARD_W / 2, cardH / 2) };
  const onCardDown = (mode) => (e) => {
    e.stopPropagation();
    e.preventDefault();
    const pt = toSvgPoint(e.clientX, e.clientY);
    cardDrag.current = { mode, dx: pt.x - cardGeo.current.cx, dy: pt.y - cardGeo.current.cy };
    setCardSel(true);
  };
  // Obstáculos para colocar las etiquetas de zona donde no molesten (coordenadas del campo): círculos [x, y, r] y rectángulos [x1, y1, x2, y2].
  const tokR = 20.8 * tokenScale + 4;
  const labelCircles = [
    ...players.map((p) => [p.x, p.y, tokR]),
    ...goalkeepers.map((k) => [k.x, k.y, tokR]),
    ...balls.map((b) => [b.x, b.y, 14]),
    ...miniGoals.map((g) => [g.x, g.y, 26]),
    ...materials.map((m) => [m.x, m.y, m.type === "biggoal" ? 40 : 18]),
    ...texts.map((t) => [t.x, t.y, 28]),
  ];
  const labelRects = [
    [0, VB_H / 2 - 50, 36, VB_H / 2 + 50],
    [VB_W - 36, VB_H / 2 - 50, VB_W, VB_H / 2 + 50],
    ...markers.map((m) => [m.x, m.y, m.x + m.w, m.y + m.h]),
    ...(dataCard.on ? [[cardC.x - ((halfMode ? cardH : CARD_W) / 2) * dataCard.k - 6, cardC.y - ((halfMode ? CARD_W : cardH) / 2) * dataCard.k - 6, cardC.x + ((halfMode ? cardH : CARD_W) / 2) * dataCard.k + 6, cardC.y + ((halfMode ? CARD_W : cardH) / 2) * dataCard.k + 6]] : []),
  ];
  const placedPills = [];
  const sOn = "background:#101828;color:#fff;border-color:#101828;";
  const sOff = "background:#fff;color:#0F172A;border-color:#D0D5DD;";
  const RON = "background:#101828;color:#fff";
  const F1 = (n) => String(+Number(n).toFixed(1)).replace(".", ",");
  const skTool = drawing ? "sel" : ({ line: "line", curveline: "lcur", arrow: "arrow", curvearrow: "acur", zigzag: "zig", marker: "mark", text: "text", pen: "pen" }[drawTool] || "sel");
  const skPanel = openPanel || "";
  const skComodin = skTeam === "c";
  const skRoleEff = skComodin ? "p" : skRole === "poseedor" ? "p" : "d";
  const skTm = SK_T[skTeam];
  const skRing = skRoleEff === "p" ? "#16A34A" : "#DC2626";
  const pickTool = (k) => () => {
    setOpenPanel(null); setCxOpen(false); setDrawing(false);
    if (k === "sel") { setDrawTool(null); return; }
    setDrawTool({ line: "line", lcur: "curveline", arrow: "arrow", acur: "curvearrow", zig: "zigzag", mark: "marker", text: "text", pen: "pen" }[k]);
  };
  const SK_TOOLS = ["sel", "line", "lcur", "arrow", "acur", "zig", "mark", "text", "pen"];
  const CXO = ["line", "lcur", "arrow", "acur", "zig", "mark", "pen"].includes(skTool);
  const skColors = [["Amarillo", "#FACC15"], ["Rojo", "#EF4444"], ["Azul", "#3B82F6"], ["Verde", "#22C55E"], ["Naranja", "#F97316"], ["Morado", "#A855F7"], ["Blanco", "#F8FAFC"], ["Negro", "#0F172A"]];
  const curColor = (activeMarker?.color || drawColor || "").toUpperCase();
  const pickColor = (c) => {
    setDrawColor(c.toLowerCase());
    if (selPenId !== null && sceneRef.current.pens.some((q) => q.id === selPenId)) { penSave(); penSet(selPenId, (q) => ({ ...q, col: c.toLowerCase() })); }
    if (activeMarker) setMarkers((ms) => ms.map((m) => (m.id === activeMarker.id ? { ...m, color: c.toLowerCase() } : m)));
  };
  const swatches = skColors.map(([name, c]) => ({ name, c, style: "background:" + c + ";" + (curColor === c ? "outline:2px solid #101828;outline-offset:1px" : "outline:1px solid #D0D5DD"), pick: () => pickColor(c) }));
  const setMarkerDim = (axis) => (e) => {
    const raw = e.target.value;
    setMarkerDimDraft((d) => ({ ...d, [axis]: raw }));
    const n = Number(raw);
    if (activeMarker && Number.isFinite(n) && n > 0) setMarkers((ms) => ms.map((m) => (m.id === activeMarker.id ? { ...m, [axis]: Math.max(n * SCALE, MIN_ZONE_PX) } : m)));
  };
  // Datos de la zona para el cajón
  const dS = dStats || null;
  const KEYQ = { resistencia: "rs", fuerza: "fz", velocidad: "vl", recuperatorio: "rc" };
  const zkey = dS && dS.quadrant ? KEYQ[dS.quadrant] : "";
  const NM = { rs: "Resistencia", fz: "Fuerza", vl: "Velocidad", rc: "Recuperación", "": "Sin jugadores" };
  const BG = { rs: "background:#FFE4E6;color:#9F1239", fz: "background:#EDE9FE;color:#5B21B6", vl: "background:#DBEAFE;color:#1E40AF", rc: "background:#D1FAE5;color:#065F46", "": "background:#F3F4F1;color:#566070" };
  const DM = { rs: "Distancia total", fz: "Acel. / decel.", vl: "HSR · Sprint · Vel. máx", rc: "Recuperación", "": "Sin jugadores en la zona" };
  const cellOn = (k, bg, ring) => (zkey === k ? "background:" + bg + ";color:#fff;font-weight:700;box-shadow:0 0 0 3px " + ring : null);
  const kk = (key, col) => (zkey === key ? { on: true, row: "color:#0F172A;font-weight:600", dot: "background:" + col + ";color:#fff" } : { on: false, row: "color:#566070", dot: "border:1.5px solid #D0D5DD" });
  const inZ = dS ? dS.inside : [];
  const cnt = (t) => inZ.filter((p) => p.team === t).length;
  const _roleT = (t) => { const arr = inZ.filter((p) => p.team === t); return arr.length === 0 || arr.filter((p) => p.role === "poseedor").length * 2 >= arr.length ? { t: "Ataque", st: "background:#DCFCE7;color:#166534" } : { t: "Defensa", st: "background:#FEE2E2;color:#991B1B" }; };
  const DR = [[2, 6, "30\"–1'", "3'"], [1, 4, "3'–4'", "2'"], [1, 3, "5'–7'", "2'"], [1, 2, "8'–10'", "2'"]];
  const major = dS ? dS.teamCount : 0;
  const di = !major ? -1 : major <= 2 ? 0 : major <= 4 ? 1 : major <= 7 ? 2 : 3;
  const dz = effectiveSource === "marker" ? activeMarker : selectedZone;
  const zi = {
    title: effectiveSource === "marker" ? "Subzona" : selectedZone ? `Zona ${selectedZone.id}` : "Sin zona",
    dimEdit: effectiveSource !== "marker" && selectedZone ? {
      w: dimDraft.w, h: dimDraft.h,
      setW: (e) => setDimDraft((d) => ({ ...d, w: e.target.value })), setH: (e) => setDimDraft((d) => ({ ...d, h: e.target.value })),
      commitW: () => commitDim("w"), commitH: () => commitDim("h"),
      key: (e) => { if (e.key === "Enter") e.target.blur(); },
    } : null,
    dim: dz ? F1(dz.w / SCALE) + " × " + F1(dz.h / SCALE) + " m" : "—", n: inZ.length, name: NM[zkey], badge: BG[zkey], demand: DM[zkey],
    areaS: dS ? Math.round(dS.areaM2).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "—", eiiS: dS && dS.eii !== null ? F1(dS.eii) : "–", major, side: dS ? F1(dS.minSide) : "—",
    ny: cnt("yellow"), nb: cnt("blue"), nc: cnt("comodin"), atk: dS ? dS.poseedores : 0, def: dS ? dS.defensores : 0,
    rows: [...TEAMS.filter((t) => cnt(t.key) > 0).map((t) => {
      const arr = inZ.filter((p) => p.team === t.key), a = arr.filter((p) => p.role === "poseedor").length, d = arr.length - a;
      return { key: t.key, name: t.label, color: t.color, n: arr.length, ...(d === 0 ? { t: "Ataque", st: "background:#DCFCE7;color:#166534" } : a === 0 ? { t: "Defensa", st: "background:#FEE2E2;color:#991B1B" } : { t: `Ataque ${a} · Defensa ${d}`, st: "background:#FEF3C7;color:#92400E" }) };
    }), ...(cnt("comodin") > 0 ? [{ key: "comodin", name: "Comodín", color: "#F8FAFC", n: cnt("comodin"), t: "Ataque", st: "background:#DCFCE7;color:#166534", light: true }] : [])],
    cell: { fz: cellOn("fz", "#5B21B6", "#EDE9FE") || "background:#EDE9FE;color:#5B21B6;font-weight:600", rc: cellOn("rc", "#047857", "#D1FAE5") || "background:#D1FAE5;color:#065F46;font-weight:600", rs: cellOn("rs", "#BE123C", "#FFE4E6") || "background:#FFE4E6;color:#9F1239;font-weight:600", vl: cellOn("vl", "#1D4ED8", "#DBEAFE") || "background:#DBEAFE;color:#1E40AF;font-weight:600" },
    k0: kk("rs", "#BE123C"), k1: kk("fz", "#334155"), k2: kk("vl", "#1D4ED8"),
    fmt: major ? major + " vs " + major : "—", dose: di < 0 ? "—" : DR[di][0] + (DR[di][0] > 1 ? " series" : " serie") + " × " + DR[di][1] + " rep · " + DR[di][2], rest: di < 0 ? "—" : DR[di][3],
    dr0: di === 0 ? "background:#E4F2EA;font-weight:500" : "", dr1: di === 1 ? "background:#E4F2EA;font-weight:500" : "", dr2: di === 2 ? "background:#E4F2EA;font-weight:500" : "", dr3: di === 3 ? "background:#E4F2EA;font-weight:500" : "",
  };
  // Fotogramas (miniaturas)
  const liveScene = sceneRef.current;
  const frameList = anim.frames.length ? anim.frames : [liveScene];
  const roleChangedAt = (i) => {
    if (i === 0 || !anim.frames[i - 1]) return false;
    const prev = new Map((anim.frames[i - 1].players || []).map((p) => [p.id, p.role]));
    return (anim.frames[i].players || []).some((p) => prev.has(p.id) && prev.get(p.id) !== p.role);
  };
  const frameDots = (sc) => {
    const zr = (sc.zones || []).find((z) => z.id === selectedZoneId) || (sc.zones || [])[0];
    if (!zr) return [];
    return (sc.players || []).map((p) => ({ x: Math.max(3, Math.min(77, 18 + ((p.x - zr.x) / zr.w) * 44)), y: Math.max(3, Math.min(47, 9 + ((p.y - zr.y) / zr.h) * 32)), c: TEAM_COLOR[p.team] || "#E2E8F0", s: p.role === "poseedor" ? "#4ADE80" : "#F87171" }));
  };
  const viewNow = zoomedZone ? "zone" : viewMode === "blank" ? "grass" : viewMode;
  const goView = (k) => () => {
    if (k === "zone") { if (selectedZone) setZoomedZoneId(selectedZone.id); else say("Selecciona una zona para hacer zoom"); return; }
    setZoomedZoneId(null); setViewMode(k === "grass" ? "blank" : k);
  };
  const initials = (authedUser?.name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
  const sv = {
    accent: "#0B6B45", zi,
    taskName: loadedTask?.name || "Nueva tarea", taskState: loadedTask ? "" : "· sin guardar", initials,
    acct: () => setAcctOpen((o) => !o), openLib: () => setShowLibrary(true), openSettings: () => setShowSettings(true),
    hd: { home: () => { setOpenPanel(null); setAcctOpen(false); setShowHome(true); }, png: () => exportPNG(exportIncludeData), save: () => setShowSaveForm((s) => !s), info: () => setOpenPanel(openPanel === "info" ? null : "info"), reset: () => setShowNewTask(true), count: library.length },
    rail: {
      sel: skTool === "sel" && !skPanel ? RON : "", tools: skPanel === "tools" || (skTool !== "sel") ? RON : "", teams: skPanel === "teams" ? RON : "", leg: skPanel === "leg" ? "background:#101828;color:#fff;border-color:#101828" : "",
      toolLabel: ({ line: "Línea", lcur: "Línea curva", arrow: "Flecha", acur: "Flecha curva", zig: "Zigzag", mark: "Zona", text: "Texto" })[skTool] || "Herramientas",
    },
    pickT: Object.fromEntries(SK_TOOLS.map((k) => [k, pickTool(k)])),
    tst: Object.fromEntries(SK_TOOLS.map((k) => [k, skTool === k ? "background:#101828;color:#fff;border-color:#101828" : ""])),
    pickTools: () => setOpenPanel(openPanel === "tools" ? null : "tools"),
    pickTeams: () => setOpenPanel(openPanel === "teams" ? null : "teams"),
    pickLeg: () => setOpenPanel(openPanel === "leg" ? null : "leg"),
    closePanel: () => setOpenPanel(null),
    showScrim: !!skPanel, showTools: skPanel === "tools", showTeams: skPanel === "teams", showLeg: skPanel === "leg", showInfo: skPanel === "info",
    pickDatos: () => setSidebarTab("datos"), pickDosis: () => setSidebarTab("dosis"),
    showDatos: sidebarTab !== "dosis", showDosis: sidebarTab === "dosis",
    st: { datos: sidebarTab !== "dosis" ? skOn : skOff, dosis: sidebarTab === "dosis" ? skOn : skOff },
    zt: { draw: () => { setOpenPanel(null); setDrawTool(null); setDrawing(true); say("Manual: arrastra en el campo para dibujar una zona"); }, dup: () => { setOpenPanel(null); duplicateZone(); } },
    vw: {
      opts: [["full", "Completo"], ["half", "½ campo"], ["zone", "Zona"], ["grass", "Solo césped"]].map(([k, label]) => ({ label, pick: goView(k), style: viewNow === k ? skOn : skOff })),
      isHalf: viewNow === "half", sides: [["l", "Izquierda"], ["r", "Derecha"]].map(([k, label]) => ({ label, pick: () => setHalfSide(k), style: halfSide === k ? skOn : skOff })),
      pickFull: () => { setOpenPanel(null); addFullFieldZone(); say("Zona: campo completo"); },
      pickHalf: () => { setOpenPanel(null); addHalfFieldZone(); say("Zona: ½ campo"); },
    },
    gd: { opts: [[1, "1 m"], [0.5, "0,5 m"]].map(([n, label]) => ({ label, pick: () => setGridM(n), style: gridM === n ? skOn : skOff })) },
    am: {
      on: anim.on, pressed: anim.on ? "true" : "false",
      style: anim.on ? "background:#0B6B45;color:#fff;border-color:#0B6B45" : "background:#fff;color:#0F172A",
      toggle: () => anim.setOn(!anim.on),
    },
    anim: {
      playLabel: anim.playing ? "Parar" : "Reproducir",
      icon: anim.playing ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M7 4l13 8-13 8z",
      togglePlay: () => (anim.playing ? anim.stop() : anim.play()),
      add: anim.addFrame, del: anim.removeFrame, loop: anim.loop, toggleLoop: () => anim.setLoop(!anim.loop), exportGif, exportVideo,
      speeds: [[0.5, "×0,5"], [1, "×1"], [2, "×2"]].map(([n, label]) => ({ label, pick: () => anim.setSpeed(n), style: anim.speed === n ? skOn : skOff })),
      eii: stats && stats.eii !== null ? Math.round(stats.eii) : "–", count: stats ? stats.inside.length : 0,
      frames: frameList.map((sc, i) => ({
        label: "Fotograma " + (i + 1), dots: frameDots(i === anim.cur ? liveScene : sc), changed: roleChangedAt(i), pick: () => anim.goTo(i),
        style: i === anim.cur ? "border:2px solid #0B6B45;box-shadow:0 0 0 3px #E4F2EA" : "border:1px solid #E2E4DE",
      })),
    },
    dw: {
      pressed: dataOpen ? "true" : "false", btn: dataOpen ? "background:#101828;color:#fff;border-color:#101828" : "",
      toggle: () => setDataOpen((o) => !o), close: () => setDataOpen(false),
      style: "position:absolute;z-index:40;top:0;right:0;bottom:0;width:min(450px,94%);background:#fff;border-left:1px solid #E2E4DE;box-shadow:-12px 0 40px rgba(15,23,42,.18);padding:16px;overflow:auto;transition:transform .26s ease;box-sizing:border-box;" + (dataOpen ? "transform:none" : "transform:translateX(104%);visibility:hidden"),
    },
    cx: {
      open: CXO, color: ["line", "lcur", "arrow", "acur", "zig", "pen"].includes(skTool), mark: skTool === "mark",
      toggle: () => setCxOpen((o) => !o), label: cxOpen ? "Opciones ▴" : "Opciones ▾",
      btn: cxOpen ? "background:#101828;color:#fff;border-color:#101828" : "",
      style: "position:absolute;top:52px;right:12px;width:min(620px,calc(100% - 24px));max-height:calc(100% - 70px);overflow:auto;z-index:25;background:#fff;border:1px solid #E2E4DE;border-radius:14px;box-shadow:0 14px 40px rgba(15,23,42,.22);box-sizing:border-box;" + (CXO && cxOpen ? "" : "display:none"),
    },
    extra: {
      line: skTool === "line" || skTool === "lcur" || skTool === "arrow" || skTool === "acur" || skTool === "zig",
      styles: [["solid", "Continuo"], ["dashed", "Discontinuo"]].map(([k, label]) => ({ label, pick: () => setLineStyle(k), style: lineStyle === k ? skOn : skOff })),
      curve: { label: lineCurve ? "✓ Curva" : "Curva", pick: () => setLineCurve((c) => !c), style: lineCurve ? sOn : sOff },
    },
    pcs: skColors.map(([name, c]) => ({ name, style: "background:" + c + ";" + ((drawColor || "").toUpperCase() === c ? "outline:2px solid #101828;outline-offset:1px" : "outline:1px solid #D0D5DD"), pick: () => pickColor(c) })),
    swatches, markerColor: curColor,
    zn: {
      wm: markerDimDraft.w, hm: markerDimDraft.h, setW: setMarkerDim("w"), setH: setMarkerDim("h"),
      mcA: String(!!activeMarker?.countsData), mcTg: toggleMarkerCountsData, mcCk: activeMarker?.countsData ? "✓" : "",
      mcBox: activeMarker?.countsData ? "background:#0B6B45;color:#fff;border:1px solid #0B6B45" : "background:#fff;border:1px solid #98A2B3",
    },
    pen: {
      on: skTool === "pen", msg: "",
      recLabel: penRecog ? "✓ Reconocer formas" : "Reconocer formas", recStyle: penRecog ? "background:#101828;color:#fff;border-color:#101828" : "background:#fff;color:#0F172A",
      toggleRec: () => setPenRecog((r) => !r),
      opens: [["line", "Línea"], ["arrow", "Flecha"]].map(([k, label]) => ({ label, pick: () => setPenOpen(k), style: penOpen === k ? skOn : skOff })),
      undo: penUndo, clear: penClear,
    },
    ps: { del: penDelete, delOn: false },
    tabs: { items: tabs.map((t) => ({ id: t.id, label: tabLabel(t), active: t.id === activeTab, dirty: dirtyOf(t), go: () => switchTab(t.id), close: () => closeTab(t.id) })), add: newTab, canAdd: tabs.length < MAX_TABS },
    sel: {
      teamName: skTm[0], pos: skPos, comodin: skComodin, gk: skPos === "PT",
      pvStyle: "background:radial-gradient(circle at 35% 28%," + skMix(skTm[1], 0.45) + "," + skTm[1] + " 55%," + skMix(skTm[1], -0.32) + ");color:" + skTm[2] + ";box-shadow:0 0 0 2.5px #fff,0 0 0 5.5px " + skRing,
      roleLabel: skRoleEff === "p" ? "Ataque" : "Defensa",
      tk: Object.fromEntries(Object.keys(SK_T).map((k) => [k, () => setSkTeam(k)])),
      ts: Object.fromEntries(Object.keys(SK_T).map((k) => [k, k === skTeam ? "border-color:#101828;box-shadow:0 0 0 1px #101828" : ""])),
      positions: SK_POS.map(([code, name]) => ({ code, name, style: code === skPos ? sOn : sOff, pick: () => setSkPos(code) })),
      rpStyle: skRoleEff === "p" ? sOn : sOff,
      rdStyle: skComodin ? "background:#F3F4F1;color:#98A2B3;border-color:#E2E4DE;cursor:not-allowed;" : skRoleEff === "d" ? sOn : sOff,
      pickAtk: () => setSkRole("poseedor"), pickDef: () => { if (!skComodin) setSkRole("defensor"); },
      place: () => { if (skPos === "PT" && !skComodin) addGoalkeeper(); else addPlayer(SK_TEAM[skTeam], skComodin ? "" : skPos, skComodin ? "poseedor" : skRole); say("Ficha colocada en el campo"); },
    },
    dc: { on: dataCard.on, toggle: () => { setDataCard((c) => ({ ...c, on: !c.on })); setCardSel(false); }, style: dataCard.on ? "background:#101828;color:#fff;border-color:#101828" : "" },
    zl: { on: zoneLabels, toggle: toggleZoneLabels, style: zoneLabels ? "background:#101828;color:#fff;border-color:#101828" : "" },
    ficha: { pickC: () => setTokenStyle("circle"), pickS: () => setTokenStyle("jersey"), cStyle: tokenStyle === "circle" ? sOn : sOff, sStyle: tokenStyle === "jersey" ? sOn : sOff,
      size: tokenSize, setSize: setTokenSize, compact: compactTokens, toggleCompact, on: sOn, off: sOff },
    mat: { cone: () => addMaterial("cone"), pica: () => addMaterial("pole"), balon: addBall, mini: addMiniGoal, porteria: () => addMaterial("biggoal") },
    toast: { on: !!toastMsg, t: toastMsg },
  };
  const acctBtn = { display: "block", width: "100%", textAlign: "left", padding: "9px 10px", border: 0, background: "transparent", fontSize: 13, color: "#0F172A", borderRadius: 8, cursor: "pointer" };
  if (showTeam || (showSession && !teamComplete(team))) {
    return (
      <>
        <TeamPage state={teamsState} onChange={(st) => { if (st.activeId !== teamsState.activeId) setStudio(readStudio(st.activeId)); setTeamsState(st); }}
          onDeleteTeam={(id) => { const next = allSessions.filter((x) => x.teamId !== id); saveSessions(next); setAllSessions(next); try { localStorage.removeItem(studioKey(id)); } catch (e) {} setStudio({}); }}
          initials={initials} needed={showSession}
          onBack={() => { setShowTeam(false); if (showSession && !teamComplete(team)) setShowSession(false); }} />
        {showUserAdmin && <UserAdminModal {...auth} />}
      </>
    );
  }
  if (showLibrary) {
    return (
      <>
        <LibraryPage
          library={library} loaded={libraryLoaded} loadError={libraryLoadError} error={libError} thresholds={thresholds} initials={initials}
          onRetry={reloadLibrary} onOpen={(t) => { setShowHome(false); setShowSession(false); openTask(t); }} onRename={renameTask} onClassify={classifyTask} onDelete={deleteTask}
          onBack={() => { setPickCtx(null); setShowLibrary(false); }} onNew={() => { if (newTab()) { setShowHome(false); setShowSession(false); setShowLibrary(false); } }}
          onHome={goHome}
          backLabel={showSession ? "Volver a la sesión" : undefined}
          sessionsCount={sessions.length}
          onSessions={() => { setShowLibrary(false); setStudio((p) => ({ ...p, libOpen: true })); openSession(); }}
          pick={pickCtx ? {
            slot: pickCtx.slot, label: "T" + (pickCtx.slot + 1), current: studio.sess || [],
            onPick: (t) => { if (studioApi.current) studioApi.current.choose(pickCtx.slot, t.id); setStudio((p) => ({ ...p, tab: "tareas" })); setPickCtx(null); setShowLibrary(false); },
          } : undefined}
        />
        {showUserAdmin && <UserAdminModal {...auth} />}
      </>
    );
  }
  if (showSession) {
    return (
      <>
        <SessionStudio
          library={library} thresholds={thresholds} team={team} st={studio} setSt={setStudio} sessions={sessions} setSessions={updateSessions} apiRef={studioApi}
          onOpenPick={(slot) => { setPickCtx({ slot }); setShowLibrary(true); }}
          onGoTasks={() => setShowLibrary(true)}
          onGoTeams={() => setShowTeam(true)}
          onExit={goHome}
        />
        {showUserAdmin && <UserAdminModal {...auth} />}
      </>
    );
  }
  if (showHome) {
    return (
      <>
        <HomePage initials={initials} userName={authedUser?.name} isAdmin={!!authedUser?.isAdmin} onAdmin={() => setShowUserAdmin(true)} onLogout={() => setAuthedUser(null)}
          teams={teamsState.teams} activeId={teamsState.activeId} onSelectTeam={selectTeam}
          counts={{ tasks: library.length, sessions: sessions.length }}
          go={{ library: () => setShowLibrary(true), editor: () => setShowHome(false), teams: () => setShowTeam(true), sessions: openSession }} />
        {showUserAdmin && <UserAdminModal {...auth} />}
      </>
    );
  }
  return (
    <>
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
      {closeAsk !== null && (() => {
        const t = tabs.find((x) => x.id === closeAsk);
        return t ? <CloseTabDialog name={tabLabel(t)} onCancel={() => setCloseAsk(null)} onClose={() => doCloseTab(closeAsk)} /> : null;
      })()}
      {showNewTask && (
        <NewTaskDialog loadedTask={loadedTask} onClose={() => setShowNewTask(false)} onSaveFirst={() => { setShowNewTask(false); setShowSaveForm(true); }} onNew={() => { reset(); setShowNewTask(false); say("Nueva tarea"); }} />
      )}
      {showSaveForm && (
        <SaveDialog key={String(loadedTaskId)} classification={classDraft} setClassification={setClassDraft} description={descDraft} setDescription={setDescDraft} extras={extraDraft} setExtras={setExtraDraft} loadedTask={loadedTask} name={saveNameDraft} setName={setSaveNameDraft} busy={libBusy} error={libError} onSave={saveCurrentTask} onOverwrite={overwriteCurrentTask} onClose={() => setShowSaveForm(false)} />
      )}
      {editingTextId !== null && (
        <TextDialog value={editTextDraft} setValue={setEditTextDraft} onOk={commitEditText} onClose={() => setEditingTextId(null)} />
      )}
      {editingPlayerPosId !== null && (
        <PosDialog positions={POSITIONS} current={players.find((q) => q.id === editingPlayerPosId)?.pos} onPick={setPlayerPos} onClose={() => setEditingPlayerPosId(null)} />
      )}
      {showSettings && <SettingsDialog thresholds={thresholds} setThresholds={setThresholds} onClose={() => setShowSettings(false)} />}
      {gifExport && <GifDialog g={gifExport} onClose={() => { if (!("progress" in gifExport)) closeGif(); }} />}
      {rolePrompt && (() => {
        const rp = players.find((q) => q.id === rolePrompt.id);
        const teamLabel = rp ? (TEAMS.find((t) => t.key === rp.team)?.label || rp.team) : "";
        return <RoleDialog next={rp && rp.role === "poseedor" ? "Defensa" : "Ataque"} teamLabel={teamLabel} onApply={applyRoleChange} />;
      })()}
      {pngUrl && <PngDialog url={pngUrl} onClose={() => setPngUrl(null)} />}
      {showUserAdmin && <UserAdminModal {...auth} />}
      <SketchShell v={sv} slot={{ field: (
        <div style={{ flex: "1 1 0", minHeight: 0, position: "relative", display: "flex", alignItems: "center", justifyContent: "center", containerType: "size", background: "#E9ECE6" }}>
          <div style={{ position: "relative", touchAction: "none", containerType: "size", width: `min(100cqw,calc(100cqh*${fieldAR}))`, aspectRatio: String(fieldAR) }}>
            <svg
              ref={svgRef}
              viewBox={zoomVB ? `${zoomVB.x} ${zoomVB.y} ${zoomVB.w} ${zoomVB.h}` : halfMode ? `0 0 ${halfDispW} ${halfDispH}` : `${vbX} ${vbY} ${vbW} ${vbH}`}
              preserveAspectRatio="xMidYMid meet"
              className="cursor-crosshair"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", touchAction: "none", pointerEvents: anim.playing ? "none" : undefined }}
              onPointerDown={startCreate}
            >
              <defs>
                {COLOR_PALETTE.map((c) => (
                  <marker key={c} id={`arrowhead-${c.replace("#", "")}`} markerWidth="9" markerHeight="9" refX="6.5" refY="3.5" orient="auto">
                    <path d="M0,0 L7,3.5 L0,7 Z" fill={c} />
                  </marker>
                ))}
                <SketchDefs />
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
                <g transform="translate(-30 -30)">
                  <g dangerouslySetInnerHTML={{ __html: PITCH_BASE_SVG }} />
                  {viewMode !== "blank" && <g dangerouslySetInnerHTML={{ __html: PITCH_LINES_SVG }} />}
                </g>
                {zones.map((z) => {
                  const zStats = computeStats(z, players, thresholds);
                  const zc = ({ resistencia: ["#EF4444", "#FCA5A5"], fuerza: ["#8B5CF6", "#C4B5FD"], velocidad: ["#3B82F6", "#93C5FD"], recuperatorio: ["#10B981", "#6EE7B7"] })[zStats.quadrant] || ["#94A3B8", "#E2E8F0"];
                  const isSel = z.id === selectedZoneId;
                  const labelText = `${String(+(z.w / SCALE).toFixed(1)).replace(".", ",")}×${String(+(z.h / SCALE).toFixed(1)).replace(".", ",")} m · EII ${zStats.eii !== null ? Math.round(zStats.eii) : "–"} · ${({ resistencia: "Resistencia", fuerza: "Fuerza", velocidad: "Velocidad", recuperatorio: "Recuperación" })[zStats.quadrant] || "Sin jugadores"}`;
                  const pillH = 26;
                  const pillW = labelText.length * 6.3 + 30;
                  // La etiqueta va en vertical, pegada a un lado de la zona (derecha si cabe, si no izquierda), para no tapar el diseño.
                  // En ½ campo la vista está girada, así que se calcula en ejes de pantalla y se devuelve a ejes del campo.
                  const toScr = (x, y) => (!halfMode ? [x, y] : halfSide === "l" ? [VB_H - y, x] : [y, VB_W - x]);
                  const toFld = (sx, sy) => (!halfMode ? [sx, sy] : halfSide === "l" ? [sy, VB_H - sx] : [VB_W - sy, sx]);
                  const sc = [toScr(z.x, z.y), toScr(z.x + z.w, z.y + z.h)];
                  const sLeft = Math.min(sc[0][0], sc[1][0]);
                  const sRight = Math.max(sc[0][0], sc[1][0]);
                  const sTop = Math.min(sc[0][1], sc[1][1]);
                  const sBottom = Math.max(sc[0][1], sc[1][1]);
                  const sMaxX = halfMode ? VB_H - 4 : VB_W - 4;
                  const sMaxY = halfMode ? VB_W / 2 - 4 : VB_H - 4;
                  // Candidatos (en ejes de pantalla): derecha e izquierda en vertical; arriba y abajo en horizontal. Se elige el primero libre.
                  const midY = (sTop + sBottom) / 2;
                  const midX = (sLeft + sRight) / 2;
                  const cands = [
                    { v: true, cx: sRight + 30, cy: midY }, { v: true, cx: sLeft - 30, cy: midY },
                    { v: false, cx: midX, cy: sTop - 24 }, { v: false, cx: midX, cy: sBottom + 24 },
                    { v: true, cx: sRight + 30, cy: sTop + pillW / 2 }, { v: true, cx: sRight + 30, cy: sBottom - pillW / 2 },
                    { v: true, cx: sLeft - 30, cy: sTop + pillW / 2 }, { v: true, cx: sLeft - 30, cy: sBottom - pillW / 2 },
                    { v: false, cx: sLeft + pillW / 2, cy: sTop - 24 }, { v: false, cx: sRight - pillW / 2, cy: sTop - 24 },
                    { v: false, cx: sLeft + pillW / 2, cy: sBottom + 24 }, { v: false, cx: sRight - pillW / 2, cy: sBottom + 24 },
                  ].map((c) => {
                    const w = c.v ? pillH : pillW, h = c.v ? pillW : pillH;
                    const cy = c.v ? Math.max(h / 2 + 4, Math.min(sMaxY - h / 2, c.cy)) : c.cy;
                    const cx = c.v ? c.cx : Math.max(w / 2 + 4, Math.min(sMaxX - w / 2, c.cx));
                    return { ...c, cx, cy, w, h };
                  });
                  const hits = (c) => {
                    const x1 = c.cx - c.w / 2, x2 = c.cx + c.w / 2, y1 = c.cy - c.h / 2, y2 = c.cy + c.h / 2;
                    let n = x1 < 4 || x2 > sMaxX || y1 < 4 || y2 > sMaxY ? 100 : 0;
                    labelCircles.forEach(([ox, oy, r]) => {
                      const [px, py] = toScr(ox, oy);
                      const dx = Math.max(x1 - px, 0, px - x2), dy = Math.max(y1 - py, 0, py - y2);
                      if (dx * dx + dy * dy < r * r) n += 1;
                    });
                    const boxHit = (a, b, c2, d) => a < x2 && c2 > x1 && b < y2 && d > y1;
                    labelRects.forEach(([ax, ay, bx, by]) => {
                      const q = [toScr(ax, ay), toScr(bx, by)];
                      if (boxHit(Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1]))) n += 1;
                    });
                    placedPills.forEach((r) => { if (boxHit(r[0], r[1], r[2], r[3])) n += 1; });
                    return n;
                  };
                  let best = cands[0], bestN = Infinity;
                  for (const c of cands) { const n = hits(c); if (n < bestN) { best = c; bestN = n; } if (n === 0) break; }
                  placedPills.push([best.cx - best.w / 2, best.cy - best.h / 2, best.cx + best.w / 2, best.cy + best.h / 2]);
                  const [pillCx, pillCy] = toFld(best.cx, best.cy);
                  const pillX = pillCx - pillW / 2;
                  const pillY = pillCy - pillH / 2;
                  const pillRot = (halfMode ? halfRot : 0) - (best.v ? 90 : 0);
                  const pillVisible = zoneLabels && (!halfMode || (sTop < sMaxY && sBottom > 0));
                  return (
                    <g key={z.id}>
                      <rect
                        x={z.x} y={z.y} width={z.w} height={z.h}
                        fill={zc[0]} fillOpacity={0.4}
                        stroke={zc[1]} strokeWidth={3} strokeDasharray="10 7"
                        onPointerDown={drawTool || drawing ? undefined : startMoveZone(z)}
                        style={{ cursor: drawTool ? "crosshair" : drawing ? "crosshair" : "move" }}
                      />
                      {isSel && !drawing && (
                        // Cruz de centro: solo en la zona seleccionada, como ayuda de diseño (no sale en PNG ni GIF).
                        <g data-noexport="1" pointerEvents="none">
                          {[[z.x, z.y + z.h / 2, z.x + z.w, z.y + z.h / 2], [z.x + z.w / 2, z.y, z.x + z.w / 2, z.y + z.h]].map((l, i) => (
                            <g key={i}>
                              <line x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke="#0f172a" strokeOpacity={0.45} strokeWidth={3.2} />
                              <line x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke="#fff" strokeOpacity={0.9} strokeWidth={1.4} strokeDasharray="6 5" />
                            </g>
                          ))}
                          <circle cx={z.x + z.w / 2} cy={z.y + z.h / 2} r={4.5} fill="#fff" stroke="#0f172a" strokeOpacity={0.6} strokeWidth={1.5} />
                        </g>
                      )}
                      {isSel && !drawing && !drawTool && ["nw", "n", "ne", "e", "se", "s", "sw", "w"].map((c) => {
                        const cx = c.includes("w") ? z.x : c.includes("e") ? z.x + z.w : z.x + z.w / 2;
                        const cy = c.includes("n") ? z.y : c.includes("s") ? z.y + z.h : z.y + z.h / 2;
                        return (
                          <g key={c} onPointerDown={startResize(z, c)} style={{ cursor: `${c}-resize` }}>
                            <rect x={cx - 15} y={cy - 15} width={30} height={30} fill="transparent" />
                            <rect x={cx - 6} y={cy - 6} width={12} height={12} rx={2} fill="#fff" stroke="#0B6B45" strokeWidth={3} pointerEvents="none" />
                          </g>
                        );
                      })}
                      {/* Etiqueta tipo pastilla (como en el boceto), siempre horizontal aunque la vista esté girada. */}
                      <g transform={`rotate(${pillRot} ${pillCx} ${pillCy})`} pointerEvents="none" display={pillVisible ? undefined : "none"}>
                        <rect x={pillX} y={pillY} width={pillW} height={pillH} rx={13} fill="#0F172A" />
                        <text x={pillX + pillW / 2} y={pillCy + 4} textAnchor="middle" fill="#fff" fontSize="11.5" fontWeight="600" fontFamily="Inter, sans-serif">{labelText}</text>
                      </g>
                      {isSel && !drawing && !drawTool && (
                        <g
                          transform={`translate(${z.x + z.w - Math.min(34, z.w / 2)} ${z.y + Math.min(34, z.h / 2)})`}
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
                        <g transform={halfMode ? `rotate(${halfRot} ${mPillCx} ${mPillCy})` : undefined}>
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
                        <g transform={m.rotation ? `rotate(${m.rotation} ${m.x + m.w / 2} ${m.y + m.h / 2})` : undefined} data-noexport="1">
                          {["nw", "n", "ne", "e", "se", "s", "sw", "w"].map((c) => {
                            const hx = c.includes("w") ? m.x : c.includes("e") ? m.x + m.w : m.x + m.w / 2;
                            const hy = c.includes("n") ? m.y : c.includes("s") ? m.y + m.h : m.y + m.h / 2;
                            return (
                              <g key={c} onPointerDown={startResizeMarker(m, c)} style={{ cursor: `${c}-resize`, touchAction: "none" }}>
                                <rect x={hx - 15} y={hy - 15} width={30} height={30} fill="transparent" />
                                <rect x={hx - 6} y={hy - 6} width={12} height={12} rx={2} fill="#fff" stroke="#0B6B45" strokeWidth={3} pointerEvents="none" />
                              </g>
                            );
                          })}
                        </g>
                      )}
                      {isActive("marker", m.id) && !drawTool && (
                        <>
                          <ActBtn x={m.x + m.w - 76} y={m.y + 18} icon="dup" title="Duplicar" onDown={() => dupObj("marker", m.id)} />
                          <ActBtn x={m.x + m.w - 46} y={m.y + 18} icon="cw" title="Girar" onDown={() => rotateMarker(m.id)} />
                          <ActBtn x={m.x + m.w - 16} y={m.y + 18} icon="del" title="Eliminar" onDown={() => removeMarker(m.id)} />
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
                          <ActBtn x={midX - 32} y={midY} icon="ccw" title="Girar" onDown={() => rotateLine(l.id)} />
                          <ActBtn x={midX} y={midY} icon="cw" title="Invertir" onDown={() => flipLine(l.id)} />
                          <ActBtn x={midX + 32} y={midY} icon="dup" title="Duplicar" onDown={() => dupObj("line", l.id)} />
                          <ActBtn x={midX + 64} y={midY} icon="del" title="Eliminar" onDown={() => removeLine(l.id)} />
                        </>
                      )}
                    </g>
                  );
                })}
                {lineDraft && (() => {
                  const dash = lineStyle === "dashed" ? "10 8" : undefined;
                  const markerEnd = drawTool === "arrow" || drawTool === "curvearrow" || drawTool === "zigzag" ? `url(#arrowhead-${drawColor.replace("#", "")})` : undefined;
                  let pathD = null;
                  if (drawTool === "zigzag") {
                    pathD = zigzagPathD(lineDraft.x1, lineDraft.y1, lineDraft.x2, lineDraft.y2);
                  } else if (lineCurve || drawTool === "curveline" || drawTool === "curvearrow") {
                    const { cx, cy } = curveControlPoint(lineDraft.x1, lineDraft.y1, lineDraft.x2, lineDraft.y2);
                    pathD = `M ${lineDraft.x1} ${lineDraft.y1} Q ${cx} ${cy} ${lineDraft.x2} ${lineDraft.y2}`;
                  }
                  return pathD ? (
                    <path d={pathD} fill="none" stroke={drawColor} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} strokeDasharray={dash} markerEnd={markerEnd} />
                  ) : (
                    <line x1={lineDraft.x1} y1={lineDraft.y1} x2={lineDraft.x2} y2={lineDraft.y2} stroke={drawColor} strokeWidth={3.5} strokeLinecap="round" opacity={0.8} strokeDasharray={dash} markerEnd={markerEnd} />
                  );
                })()}
                <PenLayer
                  shapes={pens} selId={selPenId} menuId={penMenu} ink={penInk} inkHold={penHold} inkColor={drawColor}
                  interactive={!drawTool || drawTool === "pen"} hitShapes={!drawTool || drawTool === "pen"}
                  players={players} onShapeDown={onPenShapeDown} onHandle={onPenHandle} onLabel={onPenLabel} onPickEii={onPenPick} onDelete={onPenDelete} onToggle={onPenToggle}
                />
                {materials.map((m) => (
                  <g key={m.id} onPointerDown={startMoveMaterial(m.id)} style={{ cursor: passThru ? "inherit" : "grab", pointerEvents: passThru ? "none" : undefined }}>
                    {m.type === "cone" && <ConeArt x={m.x} y={m.y} color={m.color || "#f97316"} rotation={m.rotation || 0} />}
                    {m.type === "pole" && <PoleArt x={m.x} y={m.y} color={m.color || "#ef4444"} rotation={m.rotation || 0} />}
                    {m.type === "biggoal" && <BigGoalArt x={m.x} y={m.y} rotation={m.rotation || 0} />}
                    {isActive("material", m.id) && (
                      <>
                        <ActBtn x={m.x - 34} y={m.y - (m.type === "biggoal" ? 40 : 34)} icon="del" title="Eliminar" onDown={() => removeMaterial(m.id)} />
                        <ActBtn x={m.x} y={m.y - (m.type === "biggoal" ? 40 : 34)} icon="dup" title="Duplicar" onDown={() => dupObj("material", m.id)} />
                        <ActBtn x={m.x + 34} y={m.y - (m.type === "biggoal" ? 40 : 34)} icon="cw" title="Girar" onDown={() => rotateMaterial(m.id)} />
                      </>
                    )}
                  </g>
                ))}
                {miniGoals.map((g) => (
                  <g key={g.id} onPointerDown={startMoveGoal(g.id)} style={{ cursor: passThru ? "inherit" : "grab", pointerEvents: passThru ? "none" : undefined }}>
                    <MiniGoalArt x={g.x} y={g.y} rotation={g.rotation || 0} />
                    {isActive("goal", g.id) && (
                      <>
                        <ActBtn x={g.x - 34} y={g.y - 28} icon="del" title="Eliminar" onDown={() => removeMiniGoal(g.id)} />
                        <ActBtn x={g.x} y={g.y - 28} icon="dup" title="Duplicar" onDown={() => dupObj("goal", g.id)} />
                        <ActBtn x={g.x + 34} y={g.y - 28} icon="cw" title="Girar" onDown={() => rotateMiniGoal(g.id)} />
                      </>
                    )}
                  </g>
                ))}
                {balls.map((b) => (
                  <g key={b.id} onPointerDown={startMoveBall(b.id)} style={{ cursor: passThru ? "inherit" : "grab", pointerEvents: passThru ? "none" : undefined }}>
                    <BallArt x={b.x} y={b.y} />
                    {isActive("ball", b.id) && (
                      <>
                        <ActBtn x={b.x - 17} y={b.y - 28} icon="del" title="Eliminar" onDown={() => removeBall(b.id)} />
                        <ActBtn x={b.x + 17} y={b.y - 28} icon="dup" title="Duplicar" onDown={() => dupObj("ball", b.id)} />
                      </>
                    )}
                  </g>
                ))}
                {players.map((p) => (
                  <g key={p.id} style={passThru ? { pointerEvents: "none" } : undefined}>
                    <PlayerToken
                      x={p.x} y={p.y} team={p.team} role={p.role} label={p.pos} jersey={tokenStyle === "jersey"} scale={tokenScale} compact={compactTokens} rot={halfMode ? halfRot : 0}
                      onBodyDown={startMovePlayer(p.id)}
                      onRingDown={(e) => { e.stopPropagation(); toggleRolePlayer(p.id); }}
                      ringCursor={p.team === "comodin" ? "default" : "pointer"}
                    />
                    {isActive("player", p.id) && (
                      <>
                        <ActBtn x={p.x - 34} y={p.y - 38} icon="edit" title="Posición" onDown={() => startEditPlayerPos(p)} />
                        <ActBtn x={p.x} y={p.y - 38} icon="dup" title="Duplicar" onDown={() => dupObj("player", p.id)} />
                        <ActBtn x={p.x + 34} y={p.y - 38} icon="del" title="Eliminar" onDown={() => removePlayer(p.id)} />
                      </>
                    )}
                  </g>
                ))}
                {goalkeepers.map((k) => (
                  <g key={k.id} style={passThru ? { pointerEvents: "none" } : undefined}>
                    <PlayerToken
                      x={k.x} y={k.y} team="keeper" role={null} label="PT" jersey={tokenStyle === "jersey"} scale={tokenScale} compact={compactTokens} rot={halfMode ? halfRot : 0}
                      onBodyDown={startMoveKeeper(k.id)}
                    />
                    {isActive("keeper", k.id) && (
                      <>
                        <ActBtn x={k.x - 17} y={k.y - 38} icon="del" title="Eliminar" onDown={() => removeGoalkeeper(k.id)} />
                        <ActBtn x={k.x + 17} y={k.y - 38} icon="dup" title="Duplicar" onDown={() => dupObj("keeper", k.id)} />
                      </>
                    )}
                  </g>
                ))}
                {texts.map((t) => (
                  <g key={t.id} style={passThru ? { pointerEvents: "none" } : undefined}>
                    <text
                      x={t.x} y={t.y}
                      fontSize="20" fontWeight="700" fill={t.color || "#facc15"} fontFamily="sans-serif"
                      onPointerDown={startMoveText(t.id)} style={{ cursor: "move" }}
                    >
                      {t.content}
                    </text>
                    {isActive("text", t.id) && (
                      <>
                        <ActBtn x={t.x - 34} y={t.y - 36} icon="edit" title="Editar" onDown={() => startEditText(t)} />
                        <ActBtn x={t.x} y={t.y - 36} icon="dup" title="Duplicar" onDown={() => dupObj("text", t.id)} />
                        <ActBtn x={t.x + 34} y={t.y - 36} icon="del" title="Eliminar" onDown={() => removeText(t.id)} />
                      </>
                    )}
                  </g>
                ))}
                {dataCard.on && (
                  <DataCard
                    blocks={cardBlocks} head={cardHead} x={cardC.x} y={cardC.y} k={dataCard.k} rot={halfMode ? halfRot : 0} selected={cardSel}
                    onBodyDown={onCardDown("move")} onResizeDown={onCardDown("resize")} onClose={() => { setDataCard((c) => ({ ...c, on: false })); setCardSel(false); }}
                  />
                )}
              </g>
            </svg>
            {penMsg && (
              <div style={{ position: "absolute", left: "50%", bottom: 14, transform: "translateX(-50%)", background: "rgba(15,23,42,.92)", color: "#fff", font: "600 12.5px Inter,sans-serif", padding: "8px 14px", borderRadius: 999, pointerEvents: "none", whiteSpace: "nowrap", maxWidth: "90%", overflow: "hidden", textOverflow: "ellipsis" }}>{penMsg}</div>
            )}
          </div>
        </div>
      ) }} />
      {zoneAsk !== null && (
        <div style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", zIndex: 80, background: "#fff", border: "1px solid #E2E4DE", borderRadius: 14, boxShadow: "0 14px 40px rgba(15,23,42,.28)", padding: 14, width: 340, maxWidth: "92vw", fontFamily: "inherit" }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", marginBottom: 4 }}>¿Contabilizar datos internos de la zona?</div>
          <div style={{ fontSize: 13, color: "#475467", marginBottom: 12 }}>Si no, queda como zona de color (solo delimita el espacio).</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={() => setZoneAsk(null)} style={{ flex: 1, height: 44, borderRadius: 10, border: "1px solid #0B6B45", background: "#0B6B45", color: "#fff", fontWeight: 700, fontSize: 14 }}>Sí, con datos</button>
            <button type="button" onClick={() => {
              const z = zones.find((q) => q.id === zoneAsk);
              if (z) {
                const id = nextMarkerId;
                setZones((zs) => zs.filter((q) => q.id !== z.id));
                setSelectedZoneId(null);
                setMarkers((ms) => [...ms, { id, x: z.x, y: z.y, w: z.w, h: z.h, shape: "rect", color: drawColor, rotation: 0, countsData: false }]);
                setNextMarkerId((n) => n + 1);
                setActiveObj({ kind: "marker", id });
                setDrawing(false);
              }
              setZoneAsk(null);
            }} style={{ flex: 1, height: 44, borderRadius: 10, border: "1px solid #98A2B3", background: "#fff", color: "#0F172A", fontWeight: 700, fontSize: 14 }}>No, zona de color</button>
          </div>
        </div>
      )}
      {acctOpen && (
        <div style={{ position: "fixed", top: 56, right: 14, zIndex: 70, width: 220, background: "#fff", border: "1px solid #E2E4DE", borderRadius: 12, boxShadow: "0 14px 40px rgba(15,23,42,.22)", padding: 8, fontFamily: "Inter, sans-serif" }}>
          <div style={{ padding: "6px 10px 8px", fontSize: 13, fontWeight: 600, color: "#0F172A", borderBottom: "1px solid #E2E4DE" }}>{authedUser?.name}</div>
          {authedUser?.isAdmin && <button type="button" onClick={() => { setAcctOpen(false); setShowUserAdmin(true); }} style={acctBtn}>Usuarios y PIN</button>}
          <button type="button" onClick={() => { setAcctOpen(false); openSession(); }} style={acctBtn}>Hoja de sesión</button>
          <button type="button" onClick={() => { setAcctOpen(false); setShowTeam(true); }} style={acctBtn}>Crea tu equipo</button>
          <button type="button" onClick={() => { setAcctOpen(false); setShowHome(true); }} style={acctBtn}>Inicio</button>
          <button type="button" onClick={() => { setAcctOpen(false); setShowSettings(true); }} style={acctBtn}>Umbrales HSR / Sprint</button>
          <button type="button" onClick={() => setAuthedUser(null)} style={{ ...acctBtn, color: "#9F1239" }}>Salir</button>
        </div>
      )}
    </>
  );
}
