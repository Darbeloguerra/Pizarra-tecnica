// Clasificación opcional de tareas. Para cambiar las opciones basta con editar estas listas.
export const CLASS_SINGLE = [
  { key: "orientada", label: "Orientada a", options: ["Ataque", "Defensa", "Transición ataque-defensa", "Transición defensa-ataque", "Balón parado", "Portero"] },
  { key: "fase", label: "Fase del juego", options: ["Iniciación / Salida de balón", "Construcción", "Creación", "Finalización", "Pérdida / Presión tras pérdida", "Repliegue", "Defensa organizada", "Recuperación"] },
  { key: "estrategia", label: "Estrategia didáctica", options: ["Global", "Analítica", "Mixta", "Situación de juego reducido", "Juego posicional", "Rondo", "Ejercicio sin oposición", "Ejercicio con oposición"] },
];
export const CLASS_MULTI = [
  { key: "objOf", label: "Objetivos ofensivos", options: ["Conservar el balón", "Progresar hacia la portería rival", "Crear ocasiones", "Finalizar", "Mantener la posesión", "Superar líneas", "Cambiar de orientación"] },
  { key: "objDef", label: "Objetivos defensivos", options: ["Recuperar el balón", "Impedir la progresión", "Proteger la portería", "Evitar el último pase", "Presionar al portador", "Recuperar tras pérdida"] },
  { key: "contOf", label: "Contenidos ofensivos", options: ["Pase y control", "Conducción", "Desmarque", "Apoyos", "Amplitud y profundidad", "Superioridad numérica", "Juego entre líneas", "Movilidad", "Remate", "Centro"] },
  { key: "contDef", label: "Contenidos defensivos", options: ["Marcaje", "Presión", "Cobertura", "Basculación", "Temporización", "Duelo 1x1", "Ayudas permanentes", "Entrada / anticipación", "Distancia entre líneas"] },
];
export const emptyClass = () => ({ orientada: "", fase: "", estrategia: "", objOf: [], objDef: [], contOf: [], contDef: [] });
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
