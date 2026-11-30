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
