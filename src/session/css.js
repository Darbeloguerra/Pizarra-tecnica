// Convierte una cadena CSS en un objeto de estilo de React (los estilos del boceto vienen como texto).
const camel = (k) => (k.startsWith("--") ? k : k.replace(/-([a-z])/g, (_, c) => c.toUpperCase()));
const cache = new Map();
export function css(s) {
  const key = String(s || "");
  if (cache.has(key)) return cache.get(key);
  const o = {};
  key.split(";").forEach((d) => {
    const i = d.indexOf(":");
    if (i < 0) return;
    const k = d.slice(0, i).trim(), val = d.slice(i + 1).trim();
    if (k && val) o[camel(k)] = val;
  });
  if (cache.size > 4000) cache.clear();
  cache.set(key, o);
  return o;
}
