// Clasificación opcional de tareas. Para cambiar las opciones basta con editar estas listas.
export const CLASS_SINGLE = [
  { key: "fase", label: "Fase del juego", options: ["Ofensivas", "Defensivas", "Ofensivas/Defensivas"] },
  { key: "estrategia", label: "Estrategia didáctica", options: ["Rondo", "Posesión", "Conservación", "Transición", "Partido condicionado", "Finalización", "Tecnificación", "ABP"] },
];
export const CLASS_MULTI = [
  { key: "objOf", label: "Objetivos ofensivos", options: ["Iniciación", "Progresión", "Finalización", "Transición"] },
  { key: "objDef", label: "Objetivos defensivos", options: ["Bloque alto", "Bloque medio", "Bloque bajo", "Repliegue", "Presión"] },
  { key: "contOf", label: "Contenidos ofensivos", options: ["Apoyos", "Desmarques de apoyo", "Desmarques de ruptura", "Espacios libres", "Velocidad de juego", "Cambios de orientación", "Superioridad numérica", "Cambio de ritmo", "Vigilancias ofensivas", "Remates"] },
  { key: "contDef", label: "Contenidos defensivos", options: ["Presión tras pérdida", "Coberturas", "Basculaciones", "Vigilancias defensivas", "Saltos de línea", "Distancia entre líneas"] },
];
export const classComplete = (c) => CLASS_SINGLE.every((f) => !!(c && c[f.key]));
export const emptyClass = () => ({ fase: "", estrategia: "", objOf: [], objDef: [], contOf: [], contDef: [] });
export const normClass = (c) => ({ ...emptyClass(), ...(c || {}) });
// Devuelve solo los campos rellenados (o undefined si no hay ninguno).
export const cleanClass = (c) => {
  const n = normClass(c), out = {};
  for (const f of CLASS_SINGLE) if (n[f.key]) out[f.key] = n[f.key];
  for (const f of CLASS_MULTI) if (n[f.key]?.length) out[f.key] = n[f.key];
  return Object.keys(out).length ? out : undefined;
};
export const classTags = (c) => {
  const n = normClass(c);
  return [...CLASS_SINGLE.map((f) => n[f.key]).filter(Boolean), ...CLASS_MULTI.flatMap((f) => n[f.key] || [])];
};
