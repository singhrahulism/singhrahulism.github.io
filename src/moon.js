export function moonPoints(n) {
  let seed = 4217;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dir = () => { const y = rnd() * 2 - 1, a = rnd() * Math.PI * 2, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q]; };
  const craters = Array.from({ length: 420 }, (_, i) => { const size = i < 5 ? 0.11 + rnd() * 0.06 : 0.014 + Math.pow(rnd(), 4) * 0.1; return [...dir(), size, Math.cos(size * 1.7)]; });
  const maria = Array.from({ length: 15 }, () => [...dir(), 0.22 + rnd() * 0.34]);
  const waves = Array.from({ length: 10 }, (_, i) => [...dir(), 5 + i * 3.4, rnd() * 6.28, 0.006 / (1 + i * 0.35)]);
  const height = (x, y, z) => {
    let h = 0;
    for (const w of waves) h += Math.sin((x * w[0] + y * w[1] + z * w[2]) * w[3] + w[4]) * w[5];
    for (const c of craters) {
      const d = x * c[0] + y * c[1] + z * c[2]; if (d < c[4]) continue;
      const k = Math.acos(Math.min(1, d)) / c[3];
      h += c[3] * (k < 1 ? (k * k - 1) * 0.14 + Math.exp(-((k - 1) ** 2) * 30) * 0.08 : Math.exp(-((k - 1) ** 2) * 30) * 0.1);
    }
    return h;
  };
  const pos = new Float32Array(n * 4), nor = new Float32Array(n * 4), golden = Math.PI * (3 - Math.sqrt(5)), e = 0.006;
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2, q = Math.sqrt(1 - y * y), a = i * golden, x = Math.cos(a) * q, z = Math.sin(a) * q;
    const u = Math.abs(y) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let t = [u[1] * z - u[2] * y, u[2] * x - u[0] * z, u[0] * y - u[1] * x]; const l = Math.hypot(...t); t = t.map((v) => v / l);
    const b = [y * t[2] - z * t[1], z * t[0] - x * t[2], x * t[1] - y * t[0]];
    const h = height(x, y, z), ht = (height(x + t[0] * e, y + t[1] * e, z + t[2] * e) - h) / e, hb = (height(x + b[0] * e, y + b[1] * e, z + b[2] * e) - h) / e;
    const nx = x - t[0] * ht - b[0] * hb, ny = y - t[1] * ht - b[1] * hb, nz = z - t[2] * ht - b[2] * hb, m = Math.hypot(nx, ny, nz);
    let dark = 0;
    for (const s of maria) { const k = Math.acos(Math.max(-1, Math.min(1, x * s[0] + y * s[1] + z * s[2]))) / s[3] + h * 9; dark = Math.max(dark, Math.min(1, Math.max(0, (1.1 - k) * 3))); }
    pos.set([x, y, z, 1 + h], i * 4); nor.set([nx / m, ny / m, nz / m, 0.92 - dark * 0.56 + (rnd() - 0.5) * 0.1], i * 4);
  }
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = j * 4 + k; [pos[a], pos[b]] = [pos[b], pos[a]]; [nor[a], nor[b]] = [nor[b], nor[a]]; }
  }
  return { pos, nor };
}
