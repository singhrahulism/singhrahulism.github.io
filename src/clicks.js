export const features = [
  { key: 'position', label: 'Position', values: [['Top', 0.48], ['Middle', 0.06], ['Bottom', -0.52]] },
  { key: 'category', label: 'Shown in', values: [['Games', 0.4], ['Shopping', 0.16], ['Sports', -0.06], ['News', -0.26]] },
  { key: 'device', label: 'Device', values: [['Phone', 0.32], ['Tablet', 0.1], ['Desktop', -0.34]] },
  { key: 'hour', label: 'Time', values: [['Morning', -0.12], ['Day', 0.07], ['Evening', 0.26], ['Night', -0.4]] },
  { key: 'network', label: 'Network', values: [['Wi-Fi', 0.2], ['4G', 0.04], ['3G', -0.3]] },
];
const BASE = -1.75;
export const firstAd = { position: 1, category: 3, device: 0, hour: 2, network: 1 };
export const bestAd = Object.fromEntries(features.map((f) => [f.key, f.values.reduce((b, v, i) => (v[1] > f.values[b][1] ? i : b), 0)]));
export const shuffleAd = () => Object.fromEntries(features.map((f) => [f.key, (Math.random() * f.values.length) | 0]));
export const weight = (f, ad) => f.values[ad[f.key]][1];
export const rate = (ad) => 1 / (1 + Math.exp(-features.reduce((s, f) => s + weight(f, ad), BASE)));

export function buildSlabs(n, ad) {
  const pos = new Float32Array(n * 3), col = new Uint8Array(n * 4), count = features.length;
  let seed = 11;
  const R = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const S = () => R() * 2 - 1, up = [0.1, 0.62, 0.42], down = [0.62, 0.2, 0.07], core = [0.3, 0.31, 0.31];
  for (let i = 0; i < n; i++) {
    const k = Math.floor((i / n) * (count + 0.35)), a = S(), b = S(), f = R(), e = S(), side = R() < 0.5 ? -1 : 1;
    let x, y, z, c;
    if (k >= count) { x = Math.cos(a * Math.PI) * 0.13; z = Math.sin(a * Math.PI) * 0.13; y = b * 1.75; c = core; }
    else {
      const v = weight(features[k], ad), w = 0.42 + (v + 0.55) * 1.02, h = 0.15, face = w / (w + 2 * h);
      if (f < face) { x = a * w; z = b * w; y = side * h; } else if (f < face + (1 - face) / 2) { x = side * w; z = b * w; y = e * h; } else { x = a * w; z = side * w; y = e * h; }
      const t = k * 0.3, m = Math.min(1, 0.35 + Math.abs(v) * 1.6), rim = Math.max(Math.abs(x), Math.abs(z)) > w - 0.06 ? 1.25 : 0.85, tint = v >= 0 ? up : down;
      c = tint.map((q, j) => (core[j] + (q - core[j]) * m) * rim);
      [x, z] = [x * Math.cos(t) - z * Math.sin(t), x * Math.sin(t) + z * Math.cos(t)]; y += ((count - 1) / 2 - k) * 0.72;
    }
    pos[i*3] = x; pos[i*3+1] = y; pos[i*3+2] = z;
    for (let j = 0; j < 3; j++) col[i*4+j] = Math.sqrt(Math.min(1, c[j])) * 255;
    col[i*4+3] = 255;
  }
  return { pos, col };
}

export const CROWD = 100;
export const effect = (w) => (Math.abs(w) < 0.09 ? '' : w > 0 ? 'Helps' : 'Hurts');
export function buildCrowd(n, ad) {
  const pos = new Float32Array(n * 3), col = new Uint8Array(n * 4), tag = new Uint8Array(n), TAU = Math.PI * 2, G = -1;
  let seed = 23, at = 0;
  const R = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const S = () => R() * 2 - 1;
  const put = (x, y, z, c, id = 0) => {
    pos.set([x, y, z], at * 3); tag[at] = id;
    col.set([0, 1, 2].map((k) => Math.sqrt(Math.min(1, c[k])) * 255).concat(255), at * 4); at++;
  };
  const seats = Array.from({ length: CROWD }, (_, i) => i);
  for (let i = CROWD - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [seats[i], seats[j]] = [seats[j], seats[i]]; }
  const people = Math.floor(n * 0.62), idle = [0.15, 0.165, 0.165];
  while (at < people) {
    const k = at % CROWD, row = (k / 10) | 0, x = ((k % 10) - 4.5) * 0.43 + (row % 2 ? 0.107 : -0.107), z = -0.85 + row * 0.35, t = R() * TAU, head = R() < 0.36;
    if (head) { const v = S(), q = Math.sqrt(1 - v * v); put(x + Math.cos(t) * q * 0.078, G + 0.335 + v * 0.078, z + Math.sin(t) * q * 0.078, idle, CROWD + seats[k]); }
    else { const h = R(), r = 0.115 - 0.065 * h; put(x + Math.cos(t) * r, G + h * 0.27, z + Math.sin(t) * r, idle, CROWD + seats[k]); }
  }
  const [hw, hh] = [[0.5, 0.86], [0.78, 0.8], [1.36, 0.8]][ad.device], cy = G + 1.5, Z = -1.5;
  const tone = [[0.16, 0.08, 0.3], [0.3, 0.16, 0.05], [0.05, 0.16, 0.28], [0.2, 0.2, 0.2]][ad.category], light = [0.8, 1.1, 0.75, 0.42][ad.hour];
  const frame = [0.05, 0.052, 0.056], glow = [0.06, 0.78, 0.46], dull = [0.09, 0.2, 0.15], adY = [0.52, 0, -0.52][ad.position], loaded = [1, 0.72, 0.36][ad.network];
  while (at < n) {
    const p = R();
    if (p < 0.16) {
      const t = R() * TAU, side = R() < hh / (hh + hw), s = R() < 0.5 ? -1 : 1, d = [Math.cos(t) * 0.045, Math.sin(t) * 0.045];
      side ? put(s * hw + d[0], cy + S() * hh, Z + d[1], frame) : put(S() * hw, cy + s * hh + d[0], Z + d[1], frame);
    } else if (p < 0.2) {
      if (ad.device === 2) R() < 0.5 ? put(S() * 0.09, G + R() * 0.68, Z - 0.05 + S() * 0.04, frame) : put(S() * 0.45, G + R() * 0.04, Z + S() * 0.16, frame);
      else put(S() * 0.3, G + R() * 0.62, Z - 0.1 + S() * 0.04, frame);
    } else if (p < 0.5) {
      const u = S(), v = S(), edge = Math.abs(u) > 0.94 || Math.abs(v) > 0.86;
      put(u * hw * 0.82, cy + adY * hh * 1.02 + v * hh * 0.2, Z + 0.07, edge || (u + 1) / 2 < loaded ? glow : dull);
    } else {
      const u = S(), v = S(), line = ((v + 1) * 9) % 1 < 0.34 && Math.abs(u) < 0.82 && Math.abs(v) < 0.88;
      put(u * hw, cy + v * hh, Z, tone.map((q) => (line ? q * 2.2 + 0.1 : q * 0.75) * light));
    }
  }
  return { pos, col, tag };
}
