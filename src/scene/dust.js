const MAX = 60000, OPEN = 1250, CLOSE = 800;

const VERT = `
attribute vec2 link; attribute vec2 text; attribute vec4 tint; attribute vec2 rnd;
uniform vec2 size; uniform float t, dpr, melt; uniform vec3 accent; varying vec4 col;
void main() {
  float wait = .28 * rnd.x + .16 * clamp(text.y / size.y, 0., 1.);
  float k = clamp((t - wait) / .56, 0., 1.), e = k * k * k * (k * (k * 6. - 15.) + 10.), air = sin(3.14159 * e);
  vec2 d = text - link, side = vec2(-d.y, d.x) / max(length(d), 1.);
  float a = rnd.y * 6.28318 + e * 5.;
  vec2 p = mix(link, text, e) + side * air * length(d) * .22 * (rnd.y - .35) + vec2(cos(a), sin(a)) * air * (18. + 60. * rnd.x);
  gl_Position = vec4(p / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  gl_PointSize = dpr * mix(1.05, 1.3 + 1.5 * rnd.x * rnd.x, air);
  col = vec4(mix(accent, tint.rgb, smoothstep(.55, 1., e)), mix(.75, tint.a, smoothstep(.7, 1., e)) * mix(1., smoothstep(0., .22, e), melt));
}`;
const FRAG = 'precision mediump float; varying vec4 col; void main() { gl_FragColor = vec4(col.rgb * col.a, col.a); }';

function rasterize(root, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }), range = document.createRange();
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const whole = n.data.trim() && n.parentElement.getBoundingClientRect();
    if (!whole || whole.bottom < 0 || whole.top > H) continue;
    const cs = getComputedStyle(n.parentElement);
    g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; g.fillStyle = cs.color;
    const ascent = g.measureText('x').fontBoundingBoxAscent, upper = cs.textTransform === 'uppercase';
    for (const m of n.data.matchAll(/\S+/g)) {
      range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (r.bottom > 0 && r.top < H) g.fillText(upper ? m[0].toUpperCase() : m[0], r.left, r.top + ascent);
    }
  }
  for (const h of root.querySelectorAll('h2')) { const r = h.getBoundingClientRect(); g.fillStyle = getComputedStyle(h).borderBottomColor; if (r.bottom > 0 && r.top < H) g.fillRect(r.left, r.bottom - 1, r.width, 1); }
  return g.getImageData(0, 0, W, H).data;
}
function pixels(data, W) {
  const out = [];
  for (let i = 3; i < data.length; i += 4) if (data[i] > 40) { const p = i >> 2; out.push(p % W, (p / W) | 0, i - 3); }
  return out;
}

export function createDust() {
  const canvas = document.createElement('canvas');
  canvas.className = 'dust'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  ['link', 'text', 'tint', 'rnd'].forEach((name, i) => gl.bindAttribLocation(prog, i, name));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const at = Object.fromEntries(['size', 't', 'dpr', 'melt', 'accent'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  [[0, 2, 0], [1, 2, 8], [2, 4, 16], [3, 2, 32]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, off); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let raf = 0, finish = null;
  function stop() { cancelAnimationFrame(raf); const f = finish; finish = null; canvas.remove(); f?.(); }

  // particles gather on the link's letters, or in a disc behind the sculpture when there is no link
  function load(page, link) {
    const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    const data = rasterize(page, W, H), px = pixels(data, W), total = px.length / 3;
    if (!total) return 0;
    const spots = link?.getClientRects().length ? pixels(rasterize(link, W, H), W) : [];
    const count = Math.min(MAX, total), buf = new Float32Array(count * 10);
    for (let i = 0; i < count; i++) {
      const j = (count === total ? i : (Math.random() * total) | 0) * 3, o = px[j + 2];
      let x, y;
      if (spots.length) { const s = ((Math.random() * spots.length / 3) | 0) * 3; x = spots[s]; y = spots[s + 1]; }
      else { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * Math.min(W, H) * 0.22; x = W / 2 + Math.cos(a) * r; y = H * 0.42 + Math.sin(a) * r; }
      buf.set([x + Math.random(), y + Math.random(), px[j] + 0.5, px[j + 1] + 0.5, data[o] / 255, data[o + 1] / 255, data[o + 2] / 255, data[o + 3] / 255, Math.random(), Math.random()], i * 10);
    }
    canvas.width = W * dpr; canvas.height = H * dpr; gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STREAM_DRAW);
    const accent = (getComputedStyle(document.documentElement).getPropertyValue('--accent').match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const rgb = accent.length === 3 ? accent : [255, 122, 60];
    gl.uniform2f(at.size, W, H); gl.uniform1f(at.dpr, dpr); gl.uniform3f(at.accent, ...rgb.map((v) => v / 255));
    return count;
  }
  function play(count, ms, from, to) {
    let spent = 0, last = 0; gl.uniform1f(at.melt, to ? 0 : 1);
    const step = (now) => {
      spent += last ? Math.min(now - last, 34) : 0; last = now;
      const k = Math.min(1, spent / ms);
      gl.uniform1f(at.t, from + (to - from) * k); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, count);
      if (k < 1) raf = requestAnimationFrame(step); else stop();
    };
    raf = requestAnimationFrame(step);
  }

  return {
    stop,
    open(sheet, page, link) {
      stop();
      const count = load(page, link); if (!count) return;
      sheet.append(canvas);
      const fades = [
        sheet.animate({ backgroundColor: ['rgba(5, 9, 11, 0)', 'rgba(5, 9, 11, 1)'] }, { duration: OPEN * 0.6, easing: 'ease-out' }),
        page.animate([{ opacity: 0 }, { opacity: 0, offset: 0.86 }, { opacity: 1 }], { duration: OPEN + 80, fill: 'backwards' }),
      ];
      finish = () => fades.forEach((f) => f.cancel());
      play(count, OPEN, 0, 1);
    },
    // call before the sheet closes, while its text can still be measured
    close(page, link, parent) {
      stop();
      const count = load(page, link); if (!count) return;
      parent.append(canvas);
      const fade = canvas.animate([{ backgroundColor: 'rgba(5, 9, 11, 1)' }, { backgroundColor: 'rgba(5, 9, 11, 0)', offset: 0.6 }, { backgroundColor: 'rgba(5, 9, 11, 0)' }], { duration: CLOSE, easing: 'ease-out' });
      finish = () => fade.cancel();
      play(count, CLOSE, 1, 0);
    },
  };
}
