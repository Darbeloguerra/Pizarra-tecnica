import { useEffect, useRef, useState } from "react";

// Alto realmente visible de la ventana, en px, guardado en --app-h (100vh falla en algunos navegadores de TV).
export function useViewportHeight() {
  useEffect(() => {
    const root = document.documentElement;
    const set = () => {
      const h = (window.visualViewport && window.visualViewport.height) || window.innerHeight || root.clientHeight;
      if (h) root.style.setProperty("--app-h", Math.round(h) + "px");
    };
    set();
    window.addEventListener("resize", set);
    window.addEventListener("orientationchange", set);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", set);
    return () => {
      window.removeEventListener("resize", set);
      window.removeEventListener("orientationchange", set);
      if (window.visualViewport) window.visualViewport.removeEventListener("resize", set);
    };
  }, []);
}

// Mide el hueco disponible de un contenedor (ancho y alto en px). Sin unidades de contenedor (cqw/cqh).
export function useBox() {
  const ref = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf = 0;
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight;
      setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
    };
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    measure();
    let ro = null;
    if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(later); ro.observe(el); }
    window.addEventListener("resize", later);
    window.addEventListener("orientationchange", later);
    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", later);
      window.removeEventListener("orientationchange", later);
    };
  }, []);
  return [ref, box];
}

// Tamaño del campo: el menor de los dos factores (ancho o alto disponible), con la proporción `ar` (como object-fit: contain).
export function fitSize(box, ar) {
  if (!box.w || !box.h || !ar) return null;
  const w = Math.floor(Math.min(box.w, box.h * ar));
  return { w, h: Math.floor(w / ar) };
}
