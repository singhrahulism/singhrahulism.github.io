export const asks = [
  { key: 'column', label: 'Data', values: ['Team', 'Start date', 'Salary'], ok: [0, 1], why: 'Salary is not in the agreement' },
  { key: 'purpose', label: 'Used for', values: ['Reporting', 'Marketing'], ok: [0], why: 'Marketing is not an agreed purpose' },
  { key: 'day', label: 'Day', values: ['Tuesday', 'Sunday'], ok: [0], why: 'Sunday is outside the agreed days' },
  { key: 'time', label: 'Time', values: ['11 am', '9 pm'], ok: [0], why: '9 pm is outside the agreed hours' },
];
export const firstAsk = { column: 0, purpose: 0, day: 0, time: 0 };
export const broken = (ask) => asks.filter((a) => !a.ok.includes(ask[a.key]));
export const clauses = [['column', 'team and start date'], ['purpose', 'for reporting'], ['day', 'Monday to Friday'], ['time', '9 am to 5 pm']];
export const CHUNKS = 4;
export const PLACES = { provider: [-1.55, -0.35, 0], consumer: [1.55, -0.35, 0], exchange: [0, 1.2, 0] };

export function buildExchange(n) {
  const pos = new Float32Array(n * 3), col = new Uint8Array(n * 4), tag = new Uint8Array(n);
  const TAU = Math.PI * 2, R = Math.random, S = () => R() * 2 - 1, P = PLACES.provider, C = PLACES.consumer, X = PLACES.exchange;
  const blue = [0.03, 0.34, 0.62], deep = [0.015, 0.12, 0.24], pale = [0.5, 0.62, 0.66], grey = [0.2, 0.23, 0.25], white = [0.8, 0.82, 0.82];
  let at = 0;
  const group = (share, id, fn) => {
    const end = Math.min(n, at + Math.floor(n * share));
    for (; at < end; at++) {
      const [x, y, z, c] = fn(); pos.set([x, y, z], at * 3); tag[at] = id;
      col.set([0, 1, 2].map((k) => Math.sqrt(Math.min(1, c[k])) * 255).concat(255), at * 4);
    }
  };
  const cube = (o, hx, hy, hz, c) => { const f = (R() * 3) | 0, s = R() < 0.5 ? -1 : 1, v = [S(), S(), S()]; v[f] = s; return [o[0] + v[0] * hx, o[1] + v[1] * hy, o[2] + v[2] * hz, c]; };
  const ball = (o, r, c) => { const t = R() * TAU, y = S(), q = Math.sqrt(1 - y * y); return [o[0] + Math.cos(t) * q * r, o[1] + y * r, o[2] + Math.sin(t) * q * r, c]; };
  for (let i = 0; i < CHUNKS; i++) {
    group(0.055, 2 + i, () => cube(P, 0.36, 0.13, 0.36, i % 2 ? blue : [0.08, 0.5, 0.75]));
    group(0.012, 12 + i, () => ball(P, 0.075, [0.75, 0.6, 0.15]));
  }
  group(0.03, 1, () => ball(C, 0.13, white));
  group(0.11, 40, () => { const t = R() * TAU, u = R() * TAU; return [X[0] + Math.cos(t) * (0.56 + 0.055 * Math.cos(u)), X[1] + Math.sin(t) * (0.56 + 0.055 * Math.cos(u)), X[2] + 0.055 * Math.sin(u), pale]; });
  group(0.09, 0, () => { const b = cube(X, 0.24, 0.32, 0.035, white), y = (b[1] - X[1]) / 0.32; if (b[2] > 0.02 && Math.abs(b[0] - X[0]) < 0.17 && ((y + 2) % 0.36) < 0.13) b[3] = deep; return b; });
  group(0.12, 0, () => {
    if (R() < 0.45) { const t = R() * TAU, q = Math.sqrt(R()); return [C[0] + Math.cos(t) * q * 0.62, C[1] - 0.66 + S() * 0.04, C[2] + Math.sin(t) * q * 0.62, grey]; }
    const sx = R() < 0.5 ? -1 : 1, sz = R() < 0.5 ? -1 : 1, e = (R() * 3) | 0, j = () => S() * 0.018;
    if (e === 0) return [C[0] + sx * 0.46 + j(), C[1] + S() * 0.62, C[2] + sz * 0.46 + j(), pale];
    const y = C[1] + (R() < 0.5 ? -0.62 : 0.62) + j(); return e === 1 ? [C[0] + S() * 0.46, y, C[2] + sz * 0.46 + j(), pale] : [C[0] + sx * 0.46 + j(), y, C[2] + S() * 0.46, pale];
  });
  group(0.03, 0, () => {
    const p = R(), dot = (a, b, count) => { const k = (Math.floor(R() * count) + 0.5) / count, d = ball([0, 0, 0], 0.022, grey); return [a[0] + (b[0] - a[0]) * k + d[0], a[1] + (b[1] - a[1]) * k + d[1], a[2] + (b[2] - a[2]) * k + d[2], grey]; };
    return p < 0.5 ? dot([C[0] - 0.35, C[1] + 0.72, 0], [X[0] + 0.5, X[1] - 0.35, 0], 9) : dot([P[0] + 0.7, P[1], 0], [C[0] - 0.6, C[1], 0], 13);
  });
  group(1, 0, () => {
    const t = R() * TAU, k = (R() * 3) | 0, y = P[1] - 0.42 + k * 0.42, r = 0.6, f = R();
    if (f < 0.3) { const q = Math.sqrt(R()); return [P[0] + Math.cos(t) * q * r, y + (R() < 0.5 ? -0.17 : 0.17), P[2] + Math.sin(t) * q * r, blue]; }
    const v = S(), lit = Math.abs(v) > 0.82; return [P[0] + Math.cos(t) * r, y + v * 0.17, P[2] + Math.sin(t) * r, lit ? [0.25, 0.65, 0.85] : blue];
  });
  return { pos, col, tag };
}
