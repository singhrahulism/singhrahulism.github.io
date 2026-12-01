import { VERT, LAND, BLUR, DOTS } from './shaders.js';
import { frameView, treeMap } from './land.js';

export function createLand(canvas, life) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false }); if (!gl) throw new Error('WebGL 2 is not available');
  let view, dpr = 1;
  function program(frag) {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'at'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const names = {}; return { p, at: (n) => (n in names ? names[n] : (names[n] = gl.getUniformLocation(p, n))) };
  }
  const land = program(LAND), blur = program(BLUR), dots = program(DOTS);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = (filter) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
  const tree = texture(gl.NEAREST), sprites = texture(gl.NEAREST);
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  const blank = (t, w, h, data = null) => { bind(0, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); };
  const targets = [gl.NEAREST, gl.LINEAR, gl.LINEAR].map((f) => ({ t: texture(f), fb: gl.createFramebuffer() }));
  function pass(prog, fb, w, h, set) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(prog.p); set(prog.at); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  return {
    get view() { return view; },
    resize(low) {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      dpr = Math.min(2, devicePixelRatio || 1); view = frameView(w, h, low);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      blank(tree, view.cols, view.rows, treeMap(view));
      for (const { t, fb } of targets) { blank(t, view.cols, view.rows); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); }
      life.resize(view);
    },
    toWorld(px, py) { return [(px / view.cell - view.ox) / view.scale, ((canvas.clientHeight - py) / view.cell - view.oy) / view.scale]; },
    draw(m, rings, lamps) {
      const { cols, rows } = view;
      bind(1, sprites); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, life.canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      bind(0, tree);
      pass(land, targets[0].fb, cols, rows, (u) => {
        gl.uniform1i(u('uTree'), 0); gl.uniform1i(u('uLife'), 1);
        gl.uniform2f(u('uGrid'), cols, rows); gl.uniform2f(u('uOrigin'), view.ox, view.oy); gl.uniform2f(u('uOrb'), ...view.orb); gl.uniform1f(u('uScale'), view.scale);
        for (const [k, v] of [['uTime', m.time], ['uNight', m.night], ['uRain', m.rain], ['uLeaf', m.leaf], ['uSnow', m.snow], ['uLitter', m.litter], ['uWind', m.wind], ['uGlow', m.glow]]) gl.uniform1f(u(k), v);
        gl.uniform4fv(u('uYear'), m.year); gl.uniform3fv(u('uRings'), rings); gl.uniform3fv(u('uLamps'), lamps.flat());
      });
      bind(0, targets[0].t);
      pass(blur, targets[1].fb, cols, rows, (u) => { gl.uniform1i(u('uTex'), 0); gl.uniform2f(u('uStep'), 1 / cols, 0); gl.uniform1f(u('uCut'), 0.38); });
      bind(0, targets[1].t);
      pass(blur, targets[2].fb, cols, rows, (u) => { gl.uniform2f(u('uStep'), 0, 1 / rows); gl.uniform1f(u('uCut'), 0); });
      bind(0, targets[0].t); bind(1, targets[2].t);
      pass(dots, null, canvas.width, canvas.height, (u) => { gl.uniform1i(u('uLand'), 0); gl.uniform1i(u('uBloom'), 1); gl.uniform2f(u('uGrid'), cols, rows); gl.uniform2f(u('uSize'), canvas.width, canvas.height); gl.uniform1f(u('uCell'), view.cell * dpr); gl.uniform1f(u('uOpen'), m.open); gl.uniform1f(u('uHalo'), 0.32 + 0.28 * m.night); });
    },
  };
}
