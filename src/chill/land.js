export const BOUGH = [[-34, 24], [-5, 46], [34, 34]];
export const along = ([a, b, c], t) => [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]);
export const SWING = { left: 4, right: 15, top: 38, length: 59 };
export const LANTERNS = [[0.3, 11], [0.46, 16], [0.92, 9]].map(([t, drop]) => [...along(BOUGH, t), drop]);

export function frameView(w, h, low = 0) {
  const cell = Math.max(4, Math.round(Math.min(h / 150, w / 84))), cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
  const scale = Math.min(rows / 150, cols / 84), tall = cols / scale < 130;
  return { cell, cols, rows, scale, ox: cols * 0.5 + (tall ? 4 * scale : 0), oy: tall ? Math.max(rows * 0.43, Math.min(rows * 0.6, low / cell + 27 * scale)) : rows * 0.44, orb: [Math.min(58, (cols * 0.5) / scale - (tall ? 10 : 22)), 54] };
}

function seeded(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}

function branches() {
  const rnd = seeded(11);
  const limbs = [
    { c: [[-42, -44], [-37, -6], [-33, 30]], w: [7.5, 4.6] },
    { c: BOUGH, w: [3, 0.8] },
    { c: [[-34, 26], [-62, 44], [-98, 38]], w: [3, 0.8] },
    { c: [[-33, 27], [-31, 54], [-12, 84]], w: [4, 1] },
    { c: [[-33, 29], [-46, 58], [-66, 86]], w: [3.6, 0.9] },
    { c: [[-30, 50], [-14, 62], [8, 64]], w: [1.8, 0.6] },
  ];
  const tips = [];
  for (const limb of limbs.slice(1)) {
    for (let i = 0; i < 11; i++) {
      const t = 0.22 + 0.78 * (i / 10), p = along(limb.c, t), q = along(limb.c, Math.max(0, t - 0.05));
      const way = Math.atan2(p[1] - q[1], p[0] - q[0]) + (i % 2 ? 1 : -1) * (0.5 + rnd() * 0.5), long = 7 + rnd() * 11, low = limb.c === BOUGH && Math.sin(way) < 0 ? 0.45 : 1;
      const end = [p[0] + Math.cos(way) * long * low, p[1] + Math.sin(way) * long * low], mid = [(p[0] + end[0]) / 2 + (rnd() - 0.5) * 4, (p[1] + end[1]) / 2 + 1.5];
      limbs.push({ c: [p, mid, end], w: [0.9, 0.3] }); tips.push([end, p, low]);
      const fork = [mid[0] + Math.cos(way + 0.8) * long * 0.4, mid[1] + Math.sin(way + 0.8) * long * 0.4];
      if (low === 1) limbs.push({ c: [mid, [(mid[0] + fork[0]) / 2, (mid[1] + fork[1]) / 2 + 1], fork], w: [0.6, 0.2] });
    }
  }
  return { limbs, tips };
}

export function treeMap({ cols, rows, scale, ox, oy }) {
  const map = new Uint8Array(cols * rows * 4), { limbs, tips } = branches(), rnd = seeded(5);
  for (const { c, w } of limbs) {
    const steps = Math.ceil(Math.hypot(c[2][0] - c[0][0], c[2][1] - c[0][1]) * scale * 2.5) + 4;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, [x, y] = along(c, t), trunk = w[0] > 6, flare = trunk && y < -18 ? (-18 - y) ** 2 * 0.011 : 0, r = Math.max(0.5, (w[0] + (w[1] - w[0]) * t + flare) * scale), cx = x * scale + ox, cy = y * scale + oy;
      for (let j = Math.floor(trunk ? cy - 1 : cy - r); j <= (trunk ? cy + 1 : cy + r); j++) for (let k = Math.floor(cx - r); k <= cx + r; k++) {
        const dx = k + 0.5 - cx, dy = j + 0.5 - cy;
        if (k < 0 || j < 0 || k >= cols || j >= rows || dx * dx + (trunk ? 0 : dy * dy) > r * r) continue;
        if (trunk && dy / scale + y < -43 + Math.abs(dx) / scale * 0.22 + hash(k, 1) * 2.4) continue;
        const at = (j * cols + k) * 4, lit = r > 1.5 ? 0.45 + 0.4 * (dx / r) + 0.2 * (dy / r) : 0.5, bark = noise(k * 0.9, j * 0.22) - 0.5;
        map[at] = Math.max(30, Math.min(255, (lit + bark * 0.5) * 255));
      }
    }
  }
  const blobs = [];
  for (const [end, root, low] of tips) {
    if (low < 1) { blobs.push([root[0], root[1] + 2, 5 + rnd() * 2]); continue; }
    blobs.push([end[0], end[1], 8 + rnd() * 6]);
    blobs.push([(end[0] + root[0]) / 2 + (rnd() - 0.5) * 8, (end[1] + root[1]) / 2 + 3, 7 + rnd() * 5]);
  }
  for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) {
    const x = (k + 0.5 - ox) / scale, y = (j + 0.5 - oy) / scale;
    if (y < 18 || x > 60) continue;
    const ragged = (noise(x * 0.22, y * 0.22) - 0.5) * 0.9 + (hash(k, j) - 0.5) * 0.35;
    let thick = 0, light = 0;
    for (const [bx, by, r] of blobs) {
      const dx = (x - bx) / r, dy = (y - by) / (r * 0.8), d = 1 - Math.sqrt(dx * dx + dy * dy);
      if (d > thick) { thick = d; light = 0.45 + dx * 0.28 + dy * 0.42; }
    }
    if (thick + ragged * 0.75 < 0.22 || thick === 0) continue;
    const at = (j * cols + k) * 4;
    map[at + 1] = 1 + Math.floor(254 * Math.min(1, hash(k + 7, j + 3) * 0.62 + noise(x * 0.07 + 9, y * 0.07) * 0.38));
    map[at + 2] = Math.max(0, Math.min(255, (light + (noise(x * 0.4, y * 0.4) - 0.5) * 0.7) * 255));
  }
  return map;
}
