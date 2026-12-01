import { SWING, LANTERNS } from './land.js';

const PIGEON = ['....y.y.y..', '....yyyyy..', '....aaaa...', '...aaaeak..', '...aaaaakk.', '..bnnmaa...', '.bbbaaaaa..', 'bbbbbaaaa..', 'bsbbaaaaa..', '.ssbaaaa...', '....k.k....'];
const COATS = { y: '#f2c14e', a: '#d9cfbd', b: '#978a79', s: '#6f665a', e: '#10202c', k: '#f7a125', n: '#6f9a86', m: '#9a7fa8' };
const TUMBLE = { spring: ['#ffd0de', '#ffb3cb', '#fff0f4'], summer: ['#a8cf4a', '#7fb03a'], autumn: ['#e8672a', '#f2a53a', '#b8371a', '#ffcf5a'], winter: ['#ffffff', '#eef4ff'] };
const FALLING = { spring: 34, summer: 5, autumn: 44, winter: 110 };
const any = (list) => list[(Math.random() * list.length) | 0], span = (a, b) => a + Math.random() * (b - a);

export function createLife(on = {}) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  let view = null, angle = 0.05, speed = 0, push = 0, hop = 0, t = 0, nextFish = 6, nextBirds = 3, dim = [1, 1, 1];
  const bits = [], fish = [], birds = [], stars = [], flies = Array.from({ length: 22 }, () => ({ x: span(-100, 100), y: span(-46, 10), p: span(0, 9), s: span(0.5, 1.2) }));
  const shade = (hex, a = 1) => `rgba(${[1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * dim[k])).join()},${a})`;
  const cx = (x) => Math.floor(x * view.scale + view.ox), cy = (y) => Math.floor(view.rows - (y * view.scale + view.oy));
  const dot = (x, y, fill, w = 1, h = 1) => { g.fillStyle = fill; g.fillRect(cx(x), cy(y), w, h); };
  const left = () => -view.ox / view.scale, right = () => (view.cols - view.ox) / view.scale, top = () => (view.rows - view.oy) / view.scale;

  const seat = () => { const x = (SWING.left + SWING.right) / 2; return [x + Math.sin(angle) * SWING.length, SWING.top - Math.cos(angle) * SWING.length]; };
  function drop(season, burst) {
    const snow = season === 'winter' && !burst;
    bits.push({ x: snow ? span(left(), right() + 20) : span(-100, 30), y: snow ? top() + 2 : span(34, burst ? 62 : 74), vx: 0, vy: snow ? span(5, 11) : span(3.5, 7), p: span(0, 6), w: span(1, 2.2), floor: span(-66, -8), age: 0, big: Math.random() < 0.3, fill: any(TUMBLE[burst && season === 'winter' ? 'winter' : season]) });
  }
  function line(x0, y0, x1, y1, fill, broken) {
    const a = [cx(x0), cy(y0)], b = [cx(x1), cy(y1)], n = Math.max(1, Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); g.fillStyle = fill;
    for (let i = 0; i <= n; i++) if (!broken || i % broken) g.fillRect(Math.round(a[0] + ((b[0] - a[0]) * i) / n), Math.round(a[1] + ((b[1] - a[1]) * i) / n), 1, 1);
  }
  function drawSwing(snow, glow) {
    const [sx, sy] = seat(), half = (SWING.right - SWING.left) / 2, tilt = Math.trunc(Math.sin(angle) * 7);
    dim = dim.map((v, i) => Math.min(1, v + glow * [0.4, 0.28, 0.08][i]));
    line(SWING.left, SWING.top, sx - half, sy + 1 - tilt, shade('#d8b47a'), 4); line(SWING.right, SWING.top, sx + half, sy + 1 + tilt, shade('#d8b47a'), 4);
    line(sx - half - 2, sy - tilt, sx + half + 2, sy + tilt, shade('#b98452')); line(sx - half - 2, sy - 1 - tilt, sx + half + 2, sy - 1 + tilt, shade('#6b4226'));
    if (snow > 0.5) { line(sx - half - 1, sy + 1 - tilt, sx - 4, sy + 1, shade('#f4f8ff')); line(sx + 4, sy + 1, sx + half + 1, sy + 1 + tilt, shade('#f4f8ff')); }
    const px = cx(sx) - 5, py = cy(sy) - PIGEON.length - Math.round(hop * 5), blink = t % 4.3 < 0.14;
    PIGEON.forEach((row, j) => [...row].forEach((k, i) => { if (COATS[k]) { g.fillStyle = shade(k === 'e' && blink ? COATS.b : COATS[k]); g.fillRect(px + i, py + j + (j < 6 && Math.sin(t * 1.6) > 0.75 ? 1 : 0), 1, 1); } }));
  }
  function drawLanterns(glow) {
    return LANTERNS.map(([x, y, drop], i) => {
      const a = Math.sin(t * 0.9 + i * 2) * 0.05 + angle * 0.12, lx = x + Math.sin(a) * drop, ly = y - drop;
      line(x, y, lx, ly, shade('#4a3524'));
      dot(lx - 1.4, ly, shade('#3a2416'), 4, 1);
      const body = glow > 0.4 ? ['#ffe7a8', '#ffb347', '#ff8a2c'] : ['#e8c9a0', '#d98a52', '#b9602f'].map((c) => shade(c));
      dot(lx - 1.4, ly - 1, body[1], 4, 4); dot(lx - 0.6, ly - 1.8, body[0], 2, 2); dot(lx - 1.4, ly - 5, body[2], 4, 1);
      return [lx, ly - 2.5, 1 + Math.sin(t * 5 + i * 3) * 0.04];
    });
  }
  const api = {
    canvas,
    get angle() { return angle; },
    resize(v) { view = v; canvas.width = v.cols; canvas.height = v.rows; bits.length = 0; },
    onSwing(x, y) { const [sx, sy] = seat(); return Math.abs(x - sx) < 13 && y > sy - 7 && y < sy + 24; },
    push(way) { push = way; hop = 0.5; },
    shake(season) { for (let i = 0; i < 40; i++) drop(season, true); },
    wish() { stars.push({ x: span(left() + 30, right()), y: span(top() * 0.55, top()), age: 0 }); },
    step(dt, m) {
      t += dt;
      speed += (-3.3 * Math.sin(angle) - 0.12 * speed + Math.sin(t * 0.7) * 0.03 + m.wind * 0.02) * dt + push * 0.42; push = 0; angle = Math.max(-0.6, Math.min(0.6, angle + speed * dt));
      hop = Math.max(0, hop - dt * 1.4);
      const want = FALLING[m.season] * (m.season === 'winter' ? Math.min(1.4, view.cols / 180) * m.snow : 1);
      if (bits.length < want && Math.random() < (want / 11) * dt * 1.6) drop(m.season, false);
      for (let i = bits.length; i--;) {
        const b = bits[i]; b.age += dt;
        if (b.y > b.floor) { b.y -= b.vy * dt; b.x += (Math.sin(b.age * b.w + b.p) * 5 - 2 + m.wind * 4) * dt; }
        else { b.rest = (b.rest || 0) + dt; if (b.floor > -22) b.x -= dt * 0.8; if (b.rest > 4) bits.splice(i, 1); }
      }
      if (t > nextFish) { nextFish = t + span(9, 18); if (m.snow < 0.3 && m.rain < 0.5) { const f = { x: span(22, Math.min(80, right() - 8)), y: span(-18, -9), way: Math.random() < 0.5 ? -1 : 1, age: 0 }; fish.push(f); on.splash?.(f.x, f.y); } }
      if (t > nextBirds) { nextBirds = t + span(22, 40); if (m.night < 0.4 && m.rain < 0.5) { const y = span(34, 62), n = 3 + ((Math.random() * 4) | 0); for (let i = 0; i < n; i++) birds.push({ x: right() + 4 + i * span(5, 8), y: y + span(-5, 5), p: span(0, 6) }); } }
      for (const f of fish) { const was = f.age; f.age += dt; if (was < 1.1 && f.age >= 1.1) on.splash?.(f.x + f.way * 12, f.y); }
      for (const b of birds) b.x -= dt * 9;
      for (const s of stars) s.age += dt;
      for (const f of flies) { f.x += Math.sin(t * 0.4 * f.s + f.p) * dt * 3; f.y += Math.cos(t * 0.55 * f.s + f.p * 2) * dt * 2; }
      for (const list of [fish, birds, stars]) while (list.length && (list === fish ? list[0].age > 1.2 : list === birds ? list[0].x < left() - 60 : list[0].age > 1.2)) list.shift();
    },
    draw(m) {
      g.clearRect(0, 0, view.cols, view.rows);
      let night; const wet = 1 - 0.26 * m.rain, k = m.night; dim = [1 - 0.68 * k, 1 - 0.6 * k, 1 - 0.38 * k].map((v) => v * wet);
      for (const b of birds) { const up = Math.sin(t * 7 + b.p) > 0 ? 1 : -1, ink = shade('#2c3742'); dot(b.x, b.y, ink); g.fillRect(cx(b.x) - 1, cy(b.y) - up, 1, 1); g.fillRect(cx(b.x) + 1, cy(b.y) - up, 1, 1); g.fillRect(cx(b.x) - 2, cy(b.y) - up * 2, 1, 1); g.fillRect(cx(b.x) + 2, cy(b.y) - up * 2, 1, 1); }
      for (const s of stars) for (let i = 0; i < 12; i++) dot(s.x - (s.age * 60 - i * 1.6), s.y - (s.age * 22 - i * 0.6), `rgba(235,242,255,${Math.max(0, (1 - i / 12) * (1 - s.age / 1.2))})`);
      for (const f of fish) { const q = f.age / 1.1; if (q > 1) continue; for (let i = 0; i < 5; i++) { const z = q - i * 0.035; if (z > 0) dot(f.x + f.way * 12 * z, f.y + Math.sin(z * Math.PI) * 11, shade(i ? '#b9d3dc' : '#f0a860'), 1, i === 1 || i === 2 ? 2 : 1); } }
      const lamps = drawLanterns(m.glow); night = dim; drawSwing(m.snow, m.night * m.glow); dim = night;
      for (const b of bits) { const a = b.rest ? Math.max(0, 1 - b.rest / 4) : 1, flat = Math.sin(b.age * 3 + b.p) > 0; dot(b.x, b.y, shade(b.fill, a), b.big && flat ? 2 : 1, b.big && !flat ? 2 : 1); }
      const buzz = m.fireflies; if (buzz > 0.05) for (const f of flies) { const a = Math.max(0, Math.sin(t * 1.5 * f.s + f.p * 3)) ** 2 * buzz; if (a > 0.05) dot(f.x, f.y, `rgba(236,255,130,${a})`); }
      if (m.rain > 0.02) { const n = Math.round(view.cols * 0.9 * m.rain); g.fillStyle = `rgba(200,220,240,${0.42 - 0.18 * k})`; for (let i = 0; i < n; i++) { const q = (t * (1.1 + (i % 7) * 0.06) + i * 0.618) % 1; g.fillRect(Math.floor((i * 37.7 + q * -14) % view.cols + view.cols) % view.cols, Math.floor(q * view.rows * 1.1), 1, 3); } }
      return lamps;
    },
  };
  return api;
}
