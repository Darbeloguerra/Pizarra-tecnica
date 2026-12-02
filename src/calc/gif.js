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

// ---- Codificador de alta calidad: paleta global de 256 colores (sin parpadeo entre fotogramas),
// histograma de 6 bits por canal (sin bandas en el césped) y solo se escribe la zona que cambia en cada fotograma.
const HB = 6, HN = 1 << (HB * 3), HM = (1 << HB) - 1, SH = 8 - HB;
const hkey = (r, g, b) => ((r >> SH) << (HB * 2)) | ((g >> SH) << HB) | (b >> SH);

// images: lista de RGBA (mismo tamaño). Devuelve palette Uint8Array(768).
export function buildPalette(images) {
  const hist = new Uint32Array(HN);
  for (const rgba of images) for (let o = 0; o < rgba.length; o += 4) hist[hkey(rgba[o], rgba[o + 1], rgba[o + 2])]++;
  const keys = [];
  for (let k = 0; k < HN; k++) if (hist[k]) keys.push(k);
  const chan = (k, c) => (c === 0 ? k >> (HB * 2) : c === 1 ? (k >> HB) & HM : k & HM);
  let boxes = [keys];
  while (boxes.length < 256) {
    let bi = -1, best = 0, bc = 0;
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      for (let c = 0; c < 3; c++) {
        let lo = HM, hi = 0, pop = 0;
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
    for (let i = 0; i < b.length - 1; i++) { acc += hist[b[i]]; cut = i + 1; if (acc >= total / 2) break; }
    boxes.splice(bi, 1, b.slice(0, cut), b.slice(cut));
  }
  const palette = new Uint8Array(768);
  const mul = 255 / HM;
  boxes.forEach((b, i) => {
    let r = 0, g = 0, bl = 0, pop = 0;
    for (const k of b) { const p = hist[k]; r += chan(k, 0) * p; g += chan(k, 1) * p; bl += chan(k, 2) * p; pop += p; }
    if (!pop) return;
    palette[i * 3] = Math.min(255, Math.round((r / pop) * mul));
    palette[i * 3 + 1] = Math.min(255, Math.round((g / pop) * mul));
    palette[i * 3 + 2] = Math.min(255, Math.round((bl / pop) * mul));
  });
  return palette;
}

// Devuelve una función (rgba) -> Uint8Array de índices, con el color más cercano de la paleta (memorizado).
export function makeIndexer(palette) {
  const lut = new Int16Array(HN).fill(-1);
  const near = (r, g, b) => {
    let best = 0, bd = 1e12;
    for (let i = 0; i < 256; i++) {
      const dr = palette[i * 3] - r, dg = palette[i * 3 + 1] - g, db = palette[i * 3 + 2] - b;
      const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };
  return (rgba) => {
    const n = rgba.length >> 2, out = new Uint8Array(n);
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      const k = hkey(rgba[o], rgba[o + 1], rgba[o + 2]);
      let v = lut[k];
      if (v < 0) { v = near(rgba[o], rgba[o + 1], rgba[o + 2]); lut[k] = v; }
      out[i] = v;
    }
    return out;
  };
}

// frames: [{ indices: Uint8Array(w*h), delayCs }], palette de 768 bytes. Bucle infinito.
export function encodeGifIndexed(frames, palette, w, h) {
  const bytes = [];
  const w16 = (v) => bytes.push(v & 255, (v >> 8) & 255);
  for (const ch of "GIF89a") bytes.push(ch.charCodeAt(0));
  w16(w); w16(h);
  bytes.push(0xf7, 0, 0);
  for (let i = 0; i < 768; i++) bytes.push(palette[i]);
  bytes.push(0x21, 0xff, 0x0b);
  for (const ch of "NETSCAPE2.0") bytes.push(ch.charCodeAt(0));
  bytes.push(3, 1, 0, 0, 0);
  let prev = null;
  for (const f of frames) {
    let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1;
    if (prev) {
      x0 = w; y0 = h; x1 = -1; y1 = -1;
      for (let y = 0, i = 0; y < h; y++) {
        for (let x = 0; x < w; x++, i++) {
          if (f.indices[i] !== prev[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
      }
      if (x1 < 0) { x0 = 0; y0 = 0; x1 = 0; y1 = 0; }
    }
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    let sub = f.indices;
    if (cw !== w || ch !== h) {
      sub = new Uint8Array(cw * ch);
      for (let y = 0; y < ch; y++) sub.set(f.indices.subarray((y0 + y) * w + x0, (y0 + y) * w + x0 + cw), y * cw);
    }
    bytes.push(0x21, 0xf9, 4, 0x04); w16(Math.max(2, f.delayCs)); bytes.push(0, 0);
    bytes.push(0x2c); w16(x0); w16(y0); w16(cw); w16(ch); bytes.push(0x00);
    bytes.push(8);
    const data = lzw(sub);
    for (let i = 0; i < data.length; i++) bytes.push(data[i]);
    prev = f.indices;
  }
  bytes.push(0x3b);
  return new Uint8Array(bytes);
}
