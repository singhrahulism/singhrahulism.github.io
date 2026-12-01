const TAU = Math.PI * 2;
export const moods = ['Coffee', 'Study', 'Walk', 'New here'];
const radius = (meters) => 0.35 + meters / 200;
export const wallUrl = 'https://myanimelist.net/anime/16498/Shingeki_no_Kyojin';
export const walls = [['Sina', 100, 0.3], ['Rose', 200, 1.95], ['Maria', 300, 5]].map(([name, meters, a]) => ({ name, meters, x: Math.cos(a) * radius(meters), z: Math.sin(a) * radius(meters) }));
const list = [['Maya', 0, 100, true], ['Arjun', 2, 300, true], ['Tara', 1, 200, true], ['Noah', 3, 300, false], ['Zoya', 2, 100, true], ['Kabir', 0, 300, false], ['Leela', 3, 200, true], ['Dev', 1, 300, false]];
export const people = list.map(([name, mood, meters, waves], i) => {
  const a = (i / list.length) * TAU + 0.35, r = radius(meters);
  return { name, mood, meters, waves, r, x: Math.cos(a) * r, z: Math.sin(a) * r };
});
export const FLOOR_Y = -0.05, EDGE = 2.36;
export const PERSON = 50, RIPPLE = 60, SWEEP = 61, LINK = 62;

export function buildNearby(n) {
  const pos = new Float32Array(n * 3), col = new Uint8Array(n * 4), tag = new Uint8Array(n);
  const R = Math.random, S = () => R() * 2 - 1, G = FLOOR_Y, CELL = 0.52;
  const street = [0.17, 0.18, 0.155], grass = [0.035, 0.085, 0.045], cream = [0.075, 0.1, 0.075], roof = [0.055, 0.085, 0.06], leaf = [0.03, 0.14, 0.045], water = [0.02, 0.1, 0.14], rim = [0.1, 0.16, 0.1], green = [0.05, 0.62, 0.12], white = [0.75, 0.77, 0.7];
  let at = 0;
  const group = (share, id, fn) => {
    const end = Math.min(n, at + Math.floor(n * share));
    for (; at < end; at++) {
      const [x, y, z, c] = fn(); pos.set([x, y, z], at * 3); tag[at] = id;
      col.set([0, 1, 2].map((k) => Math.sqrt(Math.min(1, c[k])) * 255).concat(255), at * 4);
    }
  };
  const figure = (x, z, c, k = 1.25) => {
    const t = R() * TAU;
    if (R() < 0.3) { const v = S(), q = Math.sqrt(1 - v * v); return [x + Math.cos(t) * q * 0.1 * k, G + (0.43 + v * 0.1) * k, z + Math.sin(t) * q * 0.1 * k, c]; }
    const h = Math.pow(R(), 1.25), r = 0.145 - 0.085 * h; return [x + Math.cos(t) * r * k, G + h * 0.33 * k, z + Math.sin(t) * r * k, c];
  };
  const cell = (v) => Math.round(v / CELL) * CELL, noise = (x, z) => { const v = Math.sin(x * 12.9 + z * 78.2) * 43758.5; return v - Math.floor(v); };
  const blocks = [], kinds = new Map(), id = (x, z) => `${Math.round(x / CELL)},${Math.round(z / CELL)}`;
  for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) {
    const x = a * CELL, z = b * CELL, busy = Math.hypot(x, z) < 0.3 || people.some((p) => Math.hypot(p.x - x, p.z - z) < 0.36), k = noise(x, z);
    if (Math.hypot(x, z) > EDGE - 0.28) continue;
    const kind = busy ? 'plaza' : k < 0.2 ? 'park' : k < 0.27 ? 'pond' : 'block';
    kinds.set(id(x, z), kind); if (kind === 'block') blocks.push([x, z, 0.07 + noise(z, x) * 0.15]);
  }
  const parks = [...kinds].filter(([, k]) => k === 'park').map(([k]) => k.split(',').map((v) => v * CELL));
  people.forEach((p, i) => group(0.022, PERSON + i, () => figure(p.x, p.z, white)));
  group(0.012, RIPPLE, () => { const t = R() * TAU, r = 0.2 + S() * 0.016; return [Math.cos(t) * r, G + 0.24 + S() * 0.016, Math.sin(t) * r, green]; });
  group(0.04, SWEEP, () => { const t = R() * TAU; return [Math.cos(t), G + 0.05 + S() * 0.03, Math.sin(t), green]; });
  group(0.014, LINK, () => [(Math.floor(R() * 14) + 0.5 + S() * 0.16) / 14, G + 0.24 + S() * 0.018, S() * 0.018, green]);
  group(0.028, 0, () => figure(0, 0, green, 1.5));
  group(0.24, 0, () => {
    const [x, z, h] = blocks[(R() * blocks.length) | 0], w = 0.17;
    if (R() < 0.5) return [x + S() * w, G + h, z + S() * w, roof];
    const side = R() < 0.5, s = R() < 0.5 ? -w : w, y = G + R() * h; return side ? [x + s, y, z + S() * w, cream] : [x + S() * w, y, z + s, cream];
  });
  if (parks.length) group(0.04, 0, () => {
    const p = parks[(R() * parks.length) | 0], k = (R() * 3) | 0, a = k * 2.1 + p[0], t = R() * TAU, v = S(), q = Math.sqrt(1 - v * v);
    return [p[0] + Math.cos(a) * 0.1 + Math.cos(t) * q * 0.075, G + 0.13 + v * 0.085, p[1] + Math.sin(a) * 0.1 + Math.sin(t) * q * 0.075, leaf];
  });
  group(1, 0, () => {
    const t = R() * TAU;
    if (R() < 0.08) return [Math.cos(t) * EDGE, G - R() * 0.12, Math.sin(t) * EDGE, rim];
    const q = Math.sqrt(R()) * EDGE, x = Math.cos(t) * q, z = Math.sin(t) * q, inside = Math.max(Math.abs(x - cell(x)), Math.abs(z - cell(z))) < 0.19, kind = kinds.get(id(x, z));
    return [x, G, z, inside && kind ? (kind === 'pond' ? water : kind === 'block' ? cream : grass) : street];
  });
  return { pos, col, tag };
}
