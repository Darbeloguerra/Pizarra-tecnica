// Codificador GIF animado propio (sin dependencias). Cada fotograma lleva su propia paleta de 256 colores
// (corte por mediana) y compresión LZW estándar. Funciones puras: se pueden probar fuera del navegador.

// Reduce una imagen RGBA a 256 colores. Devuelve { palette: Uint8Array(768), indices: Uint8Array(w*h) }.
export function quantize(rgba, w, h) {
  const n = w * h;
  const hist = new Uint32Array(32768);
  for (let i = 0, o = 0; i < n; i++, o += 4) hist[((rgba[o] >> 3) << 10) | ((rgba[o + 1] >> 3) << 5) | (rgba[o + 2] >> 3)]++;
  const keys = [];
  for (let k = 0; k < 32768; k++) if (hist[k]) keys.push(k);
  const chan = (k, c) => (c === 0 ? k >> 10 : c === 1 ? (k >> 5) & 31 : k & 31);

  let boxes = [keys];
  while (boxes.length < 256) {
    let bi = -1, best = 0, bc = 0;
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      for (let c = 0; c < 3; c++) {
        let lo = 31, hi = 0, pop = 0;
        for (const k of b) { const v = chan(k, c); if (v < lo) lo = v; if (v > hi) hi = v; pop += hist[k]; }
        const score = (hi - lo) * Math.sqrt(pop);
        if (score > best) { best = score; bi = i; bc = c; }
      }
    });
    if (bi < 0) break;
    const b = boxes[bi].slice().sort((x, y) => chan(x, bc) - chan(y, bc));
    let total = 0;
    for (const k of b) total += hist[k];
    let acc = 0, cut = 1;
    for (let i = 0; i < b.length - 1; i++) { acc += hist[b[i]]; if (acc >= total / 2) { cut = i + 1; break; } cut = i + 1; }
    boxes.splice(bi, 1, b.slice(0, cut), b.slice(cut));
  }

  const palette = new Uint8Array(768);
  const lookup = new Uint8Array(32768);
  boxes.forEach((b, i) => {
    let r = 0, g = 0, bl = 0, pop = 0;
    for (const k of b) { const p = hist[k]; r += chan(k, 0) * p; g += chan(k, 1) * p; bl += chan(k, 2) * p; pop += p; lookup[k] = i; }
    palette[i * 3] = Math.min(255, Math.round((r / pop) * 8 + 4));
    palette[i * 3 + 1] = Math.min(255, Math.round((g / pop) * 8 + 4));
    palette[i * 3 + 2] = Math.min(255, Math.round((bl / pop) * 8 + 4));
  });
  const indices = new Uint8Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 4) indices[i] = lookup[((rgba[o] >> 3) << 10) | ((rgba[o + 1] >> 3) << 5) | (rgba[o + 2] >> 3)];
  return { palette, indices };
}

// Compresión LZW de los índices (tamaño mínimo de código 8). Devuelve los bytes ya en sub-bloques de ≤255.
function lzw(indices) {
  const minCode = 8;
  const clear = 1 << minCode, eoi = clear + 1;
  const out = [];
  let cur = 0, bits = 0, buf = [];
  const flushByte = (b) => { buf.push(b); if (buf.length === 255) { out.push(255, ...buf); buf = []; } };
  let codeSize = minCode + 1;
  const put = (code) => {
    cur |= code << bits; bits += codeSize;
    while (bits >= 8) { flushByte(cur & 255); cur >>= 8; bits -= 8; }
  };
  let dict = new Map();
  let next = eoi + 1;
  put(clear);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const c = indices[i];
    const key = (prefix << 8) | c;
    const hit = dict.get(key);
    if (hit !== undefined) { prefix = hit; continue; }
    put(prefix);
    if (next < 4096) {
      dict.set(key, next++);
      if (next - 1 === (1 << codeSize) && codeSize < 12) codeSize++;
    } else {
      put(clear);
      dict = new Map();
      next = eoi + 1;
      codeSize = minCode + 1;
    }
    prefix = c;
  }
  put(prefix);
  put(eoi);
  if (bits > 0) flushByte(cur & 255);
  if (buf.length) out.push(buf.length, ...buf);
  out.push(0);
  return out;
}

// frames: [{ rgba: Uint8ClampedArray, delayCs: number }]. Devuelve los bytes del GIF (bucle infinito).
export function encodeGif(frames, w, h) {
  const bytes = [];
  const w16 = (v) => bytes.push(v & 255, (v >> 8) & 255);
  for (const ch of "GIF89a") bytes.push(ch.charCodeAt(0));
  w16(w); w16(h);
  bytes.push(0x70, 0, 0); // sin paleta global
  bytes.push(0x21, 0xff, 0x0b);
  for (const ch of "NETSCAPE2.0") bytes.push(ch.charCodeAt(0));
  bytes.push(3, 1, 0, 0, 0);
  for (const f of frames) {
    const { palette, indices } = quantize(f.rgba, w, h);
    bytes.push(0x21, 0xf9, 4, 0x04); w16(Math.max(2, f.delayCs)); bytes.push(0, 0);
    bytes.push(0x2c); w16(0); w16(0); w16(w); w16(h); bytes.push(0x87);
    for (let i = 0; i < 768; i++) bytes.push(palette[i]);
    bytes.push(8);
    const data = lzw(indices);
    for (let i = 0; i < data.length; i++) bytes.push(data[i]);
  }
  bytes.push(0x3b);
  return new Uint8Array(bytes);
}
