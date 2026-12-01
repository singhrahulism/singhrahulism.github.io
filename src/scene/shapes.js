const TAU = Math.PI * 2, R = Math.random;
function build(n, fn) {
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const p = fn(i / n); a[i*3] = p[0]; a[i*3+1] = p[1]; a[i*3+2] = p[2]; }
  return a;
}
const knotAt = (t) => {
  const r = 1.18 + 0.48 * Math.cos(3 * t);
  return [r * Math.cos(2 * t), r * Math.sin(2 * t), 0.68 * Math.sin(3 * t)];
};
export const shapes = {
  knot: (n) => build(n, () => {
    const t = R() * TAU, p = knotAt(t), q = knotAt(t + 0.01);
    let T = [q[0]-p[0], q[1]-p[1], q[2]-p[2]]; const l = Math.hypot(...T); T = T.map(v => v / l);
    let N = [-T[1], T[0], 0]; const m = Math.hypot(...N) || 1; N = N.map(v => v / m);
    const B = [T[1]*N[2]-T[2]*N[1], T[2]*N[0]-T[0]*N[2], T[0]*N[1]-T[1]*N[0]];
    const s = Math.floor(R() * 7) / 7 * TAU + t * 5 + (R() - 0.5) * 0.55, r = 0.31 + R() * 0.02;
    return p.map((v, k) => v + (N[k] * Math.cos(s) + B[k] * Math.sin(s)) * r);
  }),
  nautilus: (n) => build(n, () => {
    const t = Math.pow(R(), 0.55) * 2.6 * TAU, g = Math.exp(0.158 * (t - 2.6 * TAU));
    const chamber = R() < 0.35; const tt = chamber ? Math.round(t / 0.36) * 0.36 : t;
    const a = R() * TAU, r = (chamber ? Math.sqrt(R()) : 1) * 0.62 * g, c = 1.28 * g + r * Math.cos(a);
    return [c * Math.cos(tt) + 0.25, c * Math.sin(tt) + 0.2, r * Math.sin(a) * 1.35];
  }),
  hourglass: (n) => build(n, () => {
    const y = (R() * 2 - 1) * 1.85;
    if (R() < 0.12) { const a = R() * TAU, r = Math.sqrt(R()) * 0.35; return [Math.cos(a)*r, y, Math.sin(a)*r]; }
    const dir = R() < 0.5 ? 1 : -1, s = Math.floor(R() * 18) / 18 * TAU;
    const r = Math.sqrt(0.16 + 0.55 * y * y), a = s + dir * Math.atan(y * 1.6) + (R() - 0.5) * 0.09;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }),
  slabs: (n) => build(n, () => {
    const k = Math.floor(R() * 9), w = 1.12 - Math.abs(k - 4) * 0.12, h = 0.12;
    let x = (R()*2-1)*w, y = (R()*2-1)*h, z = (R()*2-1)*w; const f = R();
    if (f < 0.3) x = Math.sign(x) * w; else if (f < 0.6) z = Math.sign(z) * w; else y = Math.sign(y) * h;
    const a = k * 0.27, c = Math.cos(a), s = Math.sin(a);
    return [x*c - z*s, (k - 4) * 0.42 + y, x*s + z*c];
  }),
  pin: (n) => build(n, () => {
    if (R() < 0.12) { const a = R() * TAU, r = 1.5 + R() * 0.12; return [Math.cos(a) * r * 0.8, -1.9, Math.sin(a) * r * 0.8]; }
    const u = R(), t = u < 0.62 ? 0 : 1;
    if (!t) { const y = R() * 1.55 - 0.45, r = Math.sqrt(Math.max(0, 1.21 - y * y)), a = R() * TAU; if (Math.hypot(Math.cos(a) * r, y) < 0.45 && Math.abs(Math.sin(a)) > 0.5) return [Math.cos(a) * 0.45, Math.sin(a) * 0.45 + 0.75, (R() * 2 - 1) * 1.0]; return [Math.cos(a) * r, y + 0.75, Math.sin(a) * r]; }
    const k = Math.sqrt(R()), a = R() * TAU; return [Math.cos(a) * k * 1.0, -1.85 + k * 2.15, Math.sin(a) * k * 1.0];
  }),
  avatar: (n) => build(n, () => {
    const a = R() * TAU, y = R() * 2 - 1, q = Math.sqrt(1 - y * y);
    if (R() < 0.45) return [Math.cos(a) * q * 0.78, y * 0.92 + 0.95, Math.sin(a) * q * 0.82];
    const h = Math.abs(y); return [Math.cos(a) * q * 1.6, h * 1.3 - 1.36, Math.sin(a) * q * 0.85];
  }),
  galaxy: (n) => build(n, () => {
    if (R() < 0.16) { const r = Math.pow(R(), 1.6) * 0.7, a = R()*TAU, u = R()*2-1, q = Math.sqrt(1-u*u); return [r*q*Math.cos(a), r*u*0.7, r*q*Math.sin(a)]; }
    const r = 0.25 + Math.pow(R(), 0.8) * 2.9, arm = Math.floor(R() * 3) / 3 * TAU;
    const g = (R()+R()+R()-1.5), a = arm + Math.log(r + 0.4) * 2.6 + g * 0.5;
    return [Math.cos(a)*r, (R()+R()-1) * 0.16 * Math.exp(-r*0.3), Math.sin(a)*r];
  }),
};
