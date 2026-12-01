const TAU = Math.PI * 2, R = Math.random, S = () => R() * 2 - 1, G = -0.85;
export const objects = ['Car', 'Bus', 'Truck', 'Person', 'Bicycle'];
const DARK = [0.02, 0.022, 0.026], GLASS = [0.05, 0.11, 0.14], LAMP = [1, 0.85, 0.5], RED = [0.75, 0.05, 0.03];

function block(cx, cy, cz, hx, hy, hz, c) {
  const ax = hy * hz, ay = hx * hz, az = hx * hy, f = R() * (ax + ay + az), s = R() < 0.5 ? -1 : 1, u = S(), v = S();
  if (f < ax) return [cx + s * hx, cy + u * hy, cz + v * hz, c];
  if (f < ax + ay) return [cx + u * hx, cy + s * hy, cz + v * hz, c];
  return [cx + u * hx, cy + v * hy, cz + s * hz, c];
}
function wheel(cx, cy, cz, r, w) {
  const t = R() * TAU, q = Math.sqrt(R());
  return R() < 0.45 ? [cx + Math.cos(t) * r, cy + Math.sin(t) * r, cz + S() * w, DARK] : [cx + Math.cos(t) * r * q, cy + Math.sin(t) * r * q, cz + (R() < 0.5 ? -w : w), q < 0.5 ? [0.4, 0.41, 0.42] : DARK];
}
function tube(a, b, r, c) { const k = R(), t = R() * TAU; return [a[0] + (b[0] - a[0]) * k + Math.cos(t) * r, a[1] + (b[1] - a[1]) * k + Math.sin(t) * r * 0.6, a[2] + (b[2] - a[2]) * k + Math.sin(t) * r, c]; }
function ball(x, y, z, r, c, ry = r) { const t = R() * TAU, v = S(), q = Math.sqrt(1 - v * v); return [x + Math.cos(t) * q * r, y + v * ry, z + Math.sin(t) * q * r, c]; }

const make = [
  () => {
    const x = -1.2, z = 0.82, c = [0.85, 0.5, 0.03], p = R();
    if (p < 0.2) return wheel(x + (R() < 0.5 ? -0.36 : 0.36), G + 0.16, z + (R() < 0.5 ? -0.26 : 0.26), 0.16, 0.05);
    if (p < 0.24) return ball(x + 0.58, G + 0.34, z + (R() < 0.5 ? -0.18 : 0.18), 0.05, LAMP);
    if (p < 0.27) return ball(x - 0.58, G + 0.34, z + (R() < 0.5 ? -0.18 : 0.18), 0.045, RED);
    if (p < 0.66) return block(x, G + 0.3, z, 0.58, 0.14, 0.28, c);
    const b = block(x - 0.05, G + 0.56, z, 0.34, 0.15, 0.25, c), k = (b[1] - G - 0.41) / 0.3; b[0] = x - 0.05 + (b[0] - x + 0.05) * (1.12 - 0.34 * k);
    if (k > 0.14 && k < 0.84 && Math.abs(b[0] - x + 0.04) > 0.035) b[3] = GLASS; return b;
  },
  () => {
    const x = 0.95, z = -0.72, c = [0.02, 0.3, 0.33], p = R();
    if (p < 0.12) return wheel(x + (R() < 0.5 ? -0.55 : 0.52), G + 0.17, z + (R() < 0.5 ? -0.3 : 0.3), 0.17, 0.05);
    if (p < 0.15) return ball(x - 0.92, G + 0.36, z + (R() < 0.5 ? -0.2 : 0.2), 0.05, LAMP);
    const b = block(x, G + 0.64, z, 0.92, 0.46, 0.32, c), y = b[1] - G, dx = b[0] - x;
    if (y > 0.66 && y < 0.96 && Math.abs(((dx + 0.92) % 0.31) - 0.155) < 0.125) b[3] = GLASS; else if (y > 0.46 && y < 0.53) b[3] = [0.8, 0.8, 0.78]; return b;
  },
  () => {
    const x = -1.25, z = -0.75, p = R();
    if (p < 0.14) return wheel(x + [-0.48, -0.1, 0.62][(R() * 3) | 0], G + 0.17, z + (R() < 0.5 ? -0.29 : 0.29), 0.17, 0.05);
    if (p < 0.17) return ball(x + 0.88, G + 0.3, z + (R() < 0.5 ? -0.2 : 0.2), 0.05, LAMP);
    if (p < 0.64) { const b = block(x - 0.2, G + 0.72, z, 0.66, 0.46, 0.32, [0.62, 0.62, 0.6]); if (Math.abs(b[1] - G - 0.72) < 0.07) b[3] = [0.7, 0.2, 0.02]; return b; }
    const b = block(x + 0.68, G + 0.5, z, 0.2, 0.32, 0.3, [0.7, 0.2, 0.02]); if (b[1] - G > 0.52 && b[1] - G < 0.76) b[3] = GLASS; return b;
  },
  () => {
    const x = 0.3, z = 0.95, skin = [0.5, 0.26, 0.15], top = [0.65, 0.06, 0.06], jean = [0.05, 0.1, 0.32], p = R();
    if (p < 0.17) { const b = ball(x, G + 0.98, z, 0.105, skin, 0.12); if (b[1] > G + 1.02) b[3] = DARK; return b; }
    if (p < 0.5) return ball(x, G + 0.66, z, 0.16 * (0.8 + 0.2 * R()), top, 0.24);
    const s = R() < 0.5 ? -1 : 1;
    if (p < 0.68) return R() < 0.75 ? tube([x + s * 0.15, G + 0.82, z], [x + s * 0.25, G + 0.44, z + s * 0.1], 0.045, top) : ball(x + s * 0.25, G + 0.41, z + s * 0.1, 0.045, skin);
    return R() < 0.82 ? tube([x + s * 0.07, G + 0.5, z], [x + s * 0.13, G + 0.06, z + s * 0.08], 0.062, jean) : ball(x + s * 0.14 + 0.03, G + 0.05, z + s * 0.08, 0.06, DARK, 0.035);
  },
  () => {
    const x = 1.35, z = 0.85, r = 0.27, y = G + r, p = R(), c = [0.06, 0.4, 0.85], A = [x - 0.36, y, z], B = [x + 0.36, y, z], seat = [x - 0.14, y + 0.36, z], crank = [x - 0.02, y, z], head = [x + 0.26, y + 0.34, z];
    if (p < 0.5) { const t = R() * TAU, o = R() < 0.5 ? A : B; return [o[0] + Math.cos(t) * (r + S() * 0.02), y + Math.sin(t) * (r + S() * 0.02), z + S() * 0.022, [0.1, 0.1, 0.11]]; }
    if (p < 0.6) { const t = Math.floor(R() * 8) / 8 * TAU, k = R() * r, o = R() < 0.5 ? A : B; return [o[0] + Math.cos(t) * k, y + Math.sin(t) * k, z, [0.4, 0.4, 0.4]]; }
    const bars = [[A, seat], [A, crank], [crank, seat], [crank, head], [seat, head], [head, B]], b = bars[(R() * 6) | 0];
    if (p < 0.9) return tube(b[0], b[1], 0.026, c);
    return R() < 0.5 ? ball(seat[0], seat[1] + 0.06, z, 0.085, DARK, 0.03) : tube([head[0], head[1] + 0.1, z - 0.17], [head[0], head[1] + 0.1, z + 0.17], 0.025, DARK);
  },
];
function ground() {
  const t = R() * TAU, q = Math.sqrt(R()), x = Math.cos(t) * q * 2.45, z = Math.sin(t) * q * 1.62, lane = Math.abs(z - 0.06) < 0.045 && ((x + 10) % 0.62) < 0.36, stripe = Math.abs(x - 0.02) < 0.3 && z > 0.42 && z < 0.62 && ((x + 10) % 0.2) < 0.1, rim = q > 0.965;
  return [x, G - 0.02 + (rim ? S() * 0.05 : 0), z, lane || stripe ? [0.7, 0.68, 0.58] : rim ? [0.6, 0.4, 0.06] : [0.035, 0.038, 0.042]];
}
export function buildStreet(n) {
  const pos = new Float32Array(n * 3), col = new Uint8Array(n * 4), boxes = [], shares = [0.17, 0.22, 0.22, 0.08, 0.07];
  let at = 0;
  const put = (p) => { const c = p[3]; pos.set([p[0], p[1], p[2]], at * 3); col.set([0, 1, 2].map((k) => Math.sqrt(Math.min(1, c[k])) * 255).concat(255), at * 4); at++; };
  make.forEach((fn, i) => {
    const lo = [9, 9, 9], hi = [-9, -9, -9], end = at + Math.floor(n * shares[i]);
    while (at < end) { const p = fn(); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } put(p); }
    boxes.push({ lo, hi });
  });
  while (at < n) put(ground());
  return { pos, col, boxes };
}
