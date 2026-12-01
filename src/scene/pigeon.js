const TAU = Math.PI * 2, GOLD = (Math.sqrt(5) - 1) / 2;
const mix = (a, b, k) => a + (b - a) * k, clamp = (v) => Math.min(1, Math.max(0, v));
const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp(k)));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const PALE = rgb('#cfc5b4'), LIGHT = rgb('#e6dfd1'), SHADE = rgb('#988b79'), BEAK = rgb('#f7a125'), BEAK_LOW = rgb('#e06f12'), MOUTH = rgb('#5e2906'), IRIS = rgb('#2f8fc0'), PUPIL = rgb('#07121b'), WHITE = rgb('#ffffff'), METAL = rgb('#f3b52c'), METAL_LOW = rgb('#c98520'), RUBY = rgb('#e0293f'), SAPPHIRE = rgb('#2f7df0');

const OUTLINE = [[0.0, 0.66], [0.25, 0.625], [0.47, 0.52], [0.645, 0.335], [0.77, 0.09], [0.85, -0.19], [0.895, -0.46], [0.905, -0.67], [0.885, -0.82], [0.82, -0.93], [0.68, -0.985], [0.35, -1.0], [0.0, -1.0]];
function outline(t) {
  const s = clamp(t) * (OUTLINE.length - 1), i = Math.min(OUTLINE.length - 2, Math.floor(s)), f = s - i, at = (k) => OUTLINE[Math.max(0, Math.min(OUTLINE.length - 1, k))];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
}
const DEPTH = 0.94;
const head = (u, v) => { const [r, y] = outline(u), a = v * TAU; return [Math.sin(a) * Math.max(0, r), y, Math.cos(a) * Math.max(0, r) * DEPTH]; };
const onHead = (yaw, y) => { let lo = 0, hi = 0.6; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (outline(m)[1] > y) lo = m; else hi = m; } return head(lo, yaw / TAU); };

const beak = (u, v) => {
  const a = v * TAU, r = Math.pow(1 - u, 0.62), s = Math.sin(a), c = Math.cos(a), drop = u * u * 0.2;
  return [s * 0.39 * r, -0.2 - drop + c * (c > 0 ? 0.31 : 0.25) * r, 0.6 + u * 0.72];
};
const eyes = [-1, 1].map((side) => ({ side, at: onHead(side * 0.72, 0.1), out: norm([side * Math.sin(0.72), 0.2, Math.cos(0.72)]) }));
const eye = (e) => (u, v) => {
  const p = u * Math.PI, a = v * TAU, side = norm([e.out[2], 0, -e.out[0]]), up = [e.out[1] * side[2] - e.out[2] * side[1], e.out[2] * side[0] - e.out[0] * side[2], e.out[0] * side[1] - e.out[1] * side[0]];
  return [0, 1, 2].map((k) => e.at[k] + e.out[k] * Math.cos(p) * 0.09 + (side[k] * Math.sin(a) * 0.135 + up[k] * Math.cos(a) * 0.165) * Math.sin(p));
};
const LEAN = -0.13, POINTS = 5, BAND = 0.2, SPIKE = 0.27;
const lean = ([x, y, z]) => { const c = Math.cos(LEAN), s = Math.sin(LEAN), q = y - 0.54; return [x * c - q * s, 0.54 + x * s + q * c, z]; };
const spike = (v) => { const f = (v * POINTS) % 1; return 1 - Math.abs(f - 0.5) * 2; };
const crown = (inner) => (u, v) => { const a = v * TAU, r = 0.44 + u * 0.085 - inner; return lean([Math.sin(a) * r, 0.54 + u * (BAND + SPIKE), Math.cos(a) * r * 0.97]); };
const tip = (k) => { const a = ((k + 0.5) / POINTS) * TAU; return [Math.sin(a) * 0.525, 0.54 + BAND + SPIKE, Math.cos(a) * 0.51]; };
const ball = (c, r) => (u, v) => { const y = Math.cos(u * Math.PI), q = Math.sin(u * Math.PI); return lean([c[0] + Math.sin(v * TAU) * q * r, c[1] + y * r, c[2] + Math.cos(v * TAU) * q * r]); };
const spots = [[1.05, -0.5, 0.1], [1.3, -0.27, 0.085], [1.45, -0.55, 0.095], [1.72, -0.36, 0.08]].flatMap(([a, y, r]) => [-1, 1].map((s) => [...onHead(s * a, y), r]));

const parts = [
  { f: head, paint(u, v, p) {
    if (Math.hypot(p[0], p[2]) < 0.3 && p[1] > 0.4) return null;
    let c = blend(SHADE, PALE, (p[1] + 1.05) * 1.1); c = blend(c, LIGHT, (p[1] - 0.05) * 1.3);
    for (const s of spots) if (Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) < s[3]) c = blend(c, WHITE, 0.6);
    for (const e of eyes) { const d = Math.hypot(p[0] - e.at[0], (p[1] - e.at[1]) * 0.85, p[2] - e.at[2]); if (d < 0.2) c = blend(SHADE, c, (d - 0.15) / 0.05); }
    return [c, 0];
  } },
  { f: beak, paint(u, v) {
    const c = Math.cos(v * TAU), line = Math.abs(c + 0.18 - u * 0.12);
    if (u < 0.93 && line < 0.075) return [MOUTH, 0];
    return [blend(BEAK_LOW, blend(BEAK, rgb('#ffd27a'), (c - 0.45) * 1.1), (c + 0.5) * 1.1), 0.03];
  } },
  ...eyes.map((e) => ({ f: eye(e), flip: true, paint(u, v) {
    if (u > 0.56) return null;
    const a = v * TAU, r = Math.sin(u * Math.PI), x = Math.sin(a) * r, y = Math.cos(a) * r;
    if (Math.hypot(x + 0.28, y - 0.36) < 0.2) return [WHITE, 0.55];
    if (Math.hypot(x - 0.28, y + 0.34) < 0.1) return [WHITE, 0.3];
    if (Math.hypot(x, y - 0.05) < 0.46) return [PUPIL, 0.02];
    return [r > 0.9 ? PUPIL : blend(IRIS, rgb('#0f4b6d'), y * 0.7 + 0.45), 0.1];
  } })),
  ...[0, 0.03].map((inner) => ({ f: crown(inner), flip: inner === 0, paint(u, v) {
    const h = u * (BAND + SPIKE), top = BAND + spike(v) * SPIKE * 0.98;
    if (h > top) return null;
    if (inner) return [METAL_LOW, 0.02];
    if (h > 0.025 && h < BAND) {
      const f = (v * POINTS) % 1, k = Math.floor(v * POINTS), d = Math.hypot((f - 0.5) * 0.6, h - 0.112);
      if (d < 0.06) return [k % 2 ? SAPPHIRE : RUBY, 0.2];
      if (d < 0.078) return [rgb('#8a5410'), 0.02];
    }
    if (h < 0.028 || Math.abs(h - BAND) < 0.014 || top - h < 0.02) return [rgb('#ffe08a'), 0.08];
    return [blend(METAL_LOW, METAL, 0.45 + h * 1.4), 0.05];
  } })),
  ...Array.from({ length: POINTS }, (_, k) => ({ f: ball(tip(k), 0.05), paint: () => [k % 2 ? RUBY : rgb('#fff1c2'), 0.15] })),
];

export function pigeonPoints(n) {
  let seed = 4217;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ROWS = 160, COLS = 60, plans = parts.map((part) => {
    const sums = [0]; let used = 0;
    for (let i = 0; i < ROWS; i++) {
      let row = 0;
      for (let j = 0; j < COLS; j++) {
        const u = i / ROWS, v = j / COLS, a = part.f(u, v), b = part.f(u + 1 / ROWS, v), c = part.f(u, v + 1 / COLS), p = b.map((x, k) => x - a[k]), q = c.map((x, k) => x - a[k]);
        const area = Math.hypot(p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]);
        row += area; if (part.paint(u + 0.5 / ROWS, v + 0.5 / COLS, a)) used += area;
      }
      sums.push(sums[i] + row);
    }
    return { part, sums, used, all: sums[ROWS] };
  });
  const area = plans.reduce((s, p) => s + p.used, 0), list = [];
  for (const { part, sums, all, used } of plans) {
    const tries = Math.max(1, Math.round((n * used / area) * (all / used)));
    let r = 0;
    for (let i = 0; i < tries; i++) {
      const s = ((i + 0.5) / tries) * all; while (r < ROWS - 1 && sums[r + 1] < s) r++;
      const u = (r + (s - sums[r]) / (sums[r + 1] - sums[r] || 1)) / ROWS, v = (i * GOLD) % 1, p = part.f(u, v), look = part.paint(u, v, p);
      if (!look) continue;
      const e = 0.004, u0 = Math.max(0.002, u - e), u1 = Math.min(0.998, u + e), a = part.f(u1, v).map((x, k) => x - part.f(u0, v)[k]), b = part.f(u, v + e).map((x, k) => x - part.f(u, v - e)[k]);
      let m = norm([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
      if (part.flip) m = m.map((x) => -x);
      list.push([p, m, look]);
    }
  }
  const pos = new Float32Array(n * 4), nor = new Float32Array(n * 4), skin = new Uint8Array(n * 4);
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  for (let i = 0; i < n; i++) {
    const [p, m, [c, glow]] = list[i % list.length];
    pos.set([p[0] * 0.94, p[1] * 0.94 + 0.05, p[2] * 0.94, 1], i * 4); nor.set([...m, 0.95 + (rnd() - 0.5) * 0.1], i * 4); skin.set([...c, glow].map((x) => Math.round(clamp(x) * 255)), i * 4);
  }
  return { pos, nor, skin, area: area * 0.94 * 0.94 };
}
