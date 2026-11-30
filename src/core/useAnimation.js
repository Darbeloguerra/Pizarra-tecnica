import { useState, useRef, useEffect } from "react";
import { sceneAt, setRoleFrom, MAX_FRAMES } from "../calc/animation.js";

// Fotogramas y reproducción. La reproducción vuelca cada instante en el estado de la pizarra
// (applyScene), así que el EII y los datos se recalculan en vivo sin código extra.
const clone = (s) => JSON.parse(JSON.stringify(s));

export default function useAnimation({ getScene, applyScene }) {
  const [on, setOnState] = useState(false);
  const [frames, setFramesState] = useState([]);
  const [cur, setCurState] = useState(0);
  const [playing, setPlayingState] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(false);

  // Refs con el valor más reciente, para usarlos dentro de requestAnimationFrame sin valores viejos.
  const framesRef = useRef([]);
  const curRef = useRef(0);
  const playingRef = useRef(false);
  const speedRef = useRef(1);
  const loopRef = useRef(false);
  const rafRef = useRef(0);
  speedRef.current = speed;
  loopRef.current = loop;

  const setFrames = (f) => { framesRef.current = f; setFramesState(f); };
  const setCur = (i) => { curRef.current = i; setCurState(i); };
  const setPlaying = (v) => { playingRef.current = v; setPlayingState(v); };

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  // Guarda la escena viva en el fotograma actual y devuelve la lista actualizada.
  const saveCurrent = () => {
    if (playingRef.current || framesRef.current.length === 0) return framesRef.current;
    const arr = framesRef.current.slice();
    arr[curRef.current] = clone(getScene());
    setFrames(arr);
    return arr;
  };

  const stopLoop = () => cancelAnimationFrame(rafRef.current);

  const setOn = (v) => {
    if (v === on) return;
    if (v) {
      if (framesRef.current.length === 0) { setFrames([clone(getScene())]); setCur(0); }
      else { applyScene(framesRef.current[curRef.current] || framesRef.current[0]); }
      setOnState(true);
    } else {
      stopLoop();
      const arr = playingRef.current ? framesRef.current : saveCurrent();
      setPlaying(false);
      setCur(0);
      if (arr[0]) applyScene(arr[0]);
      setOnState(false);
    }
  };

  const goTo = (i) => {
    if (playingRef.current || i === curRef.current) return;
    const arr = saveCurrent();
    if (!arr[i]) return;
    setCur(i);
    applyScene(arr[i]);
  };

  const addFrame = () => {
    if (playingRef.current || framesRef.current.length >= MAX_FRAMES) return;
    const arr = saveCurrent();
    const at = curRef.current + 1;
    const next = [...arr.slice(0, at), clone(getScene()), ...arr.slice(at)];
    setFrames(next);
    setCur(at);
  };

  const removeFrame = () => {
    if (playingRef.current || framesRef.current.length <= 1) return;
    const arr = saveCurrent();
    const next = arr.filter((_, i) => i !== curRef.current);
    const idx = Math.min(curRef.current, next.length - 1);
    setFrames(next);
    setCur(idx);
    applyScene(next[idx]);
  };

  const play = () => {
    if (playingRef.current) return;
    const arr = saveCurrent();
    if (arr.length < 2) return;
    setPlaying(true);
    const startFrame = curRef.current;
    let t0 = performance.now();
    const tick = (now) => {
      const { scene, done } = sceneAt(arr, now - t0, speedRef.current);
      if (scene) applyScene(scene);
      if (done) {
        if (loopRef.current && playingRef.current) { t0 = now; rafRef.current = requestAnimationFrame(tick); return; }
        setPlaying(false);
        setCur(arr.length - 1);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return startFrame;
  };

  const stop = () => {
    if (!playingRef.current) return;
    stopLoop();
    setPlaying(false);
    const arr = framesRef.current;
    applyScene(arr[curRef.current] || arr[0]);
  };

  // El rol de un jugador cambia desde el fotograma actual en adelante (persiste hacia delante).
  const propagateRole = (playerId, role) => {
    if (!on || framesRef.current.length < 2) return;
    setFrames(setRoleFrom(framesRef.current, curRef.current + 1, playerId, role));
  };

  // Para guardar en la biblioteca: lista de fotogramas (vacía si solo hay uno).
  const exportFrames = () => {
    const arr = on ? saveCurrent() : framesRef.current;
    return arr.length >= 2 ? arr : [];
  };

  const loadFrames = (arr) => {
    stopLoop();
    setPlaying(false);
    if (Array.isArray(arr) && arr.length >= 2) {
      setFrames(arr);
      setCur(0);
      applyScene(arr[0]);
      setOnState(true);
    } else {
      setFrames([]);
      setCur(0);
      setOnState(false);
    }
  };

  const clearAll = () => {
    stopLoop();
    setPlaying(false);
    setFrames([]);
    setCur(0);
    setOnState(false);
  };

  return { on, setOn, frames, cur, playing, speed, setSpeed, loop, setLoop, goTo, addFrame, removeFrame, play, stop, propagateRole, exportFrames, loadFrames, clearAll };
}
