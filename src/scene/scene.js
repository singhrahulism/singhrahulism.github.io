import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { shapes } from './shapes.js';
import {
  DELAY, STONE_VERT, STONE_FRAG, FLOOR_VERT, FLOOR_FRAG, SHAFT_VERT, SHAFT_FRAG,
  DUST_VERT, DUST_FRAG, SCULPTURE_VERT, SCULPTURE_FRAG, VEIL_VERT, VEIL_FRAG, GRADE_VERT, GRADE_FRAG,
} from './shaders.js';
import { portrait } from './portrait.js';
import { buildStreet } from '../demos/street.js';
import { PLACES, CHUNKS } from '../demos/exchange.js';
import { people, walls, FLOOR_Y, EDGE } from '../demos/nearby.js';
import { moonPoints } from './moon.js';
import { pigeonPoints } from './pigeon.js';

export const FACE_Y = 0.44;
export const faceHeight = (w, h) => Math.min(h * 0.52, 520, w * 0.78);
const portraitHeight = (w, h) => (w < h ? Math.min(h * 0.42, w * 0.95) : Math.min(h * 0.68, 680, w * 0.46));

function portraitPoints(n) {
  const raw = atob(portrait.data), w = portrait.cols + 0.5, h = portrait.rows * 0.866, pts = [];
  for (let i = 0; i < raw.length; i++) {
    const v = raw.charCodeAt(i) / 255; if (!v) continue;
    const row = Math.floor(i / portrait.cols), col = i % portrait.cols;
    pts.push([(col + (row % 2 ? 0.5 : 0) + 0.25 - w / 2) / h, 0.5 - (row + 0.5) / portrait.rows, v, (0.2 + Math.sqrt(v) * 0.46) / h]);
  }
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const own = i < pts.length, q = pts[own ? i : (Math.random() * pts.length) | 0];
    a.set([q[0], q[1], q[2], own ? q[3] : 0], i * 4);
  }
  return a;
}

const CENTER = new THREE.Vector3(0, 3.35, 0);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, damp = THREE.MathUtils.damp;

const FLOOR = {
  name: 'WetFloor',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    uTime: { value: 0 }, uReveal: { value: 0 }, uDim: { value: 1 }, uPower: { value: 1 }, uCenter: { value: CENTER }, uGlow: { value: new THREE.Color() } },
  vertexShader: FLOOR_VERT,
  fragmentShader: FLOOR_FRAG,
};

const ORANGE = { soft: [1, 0.4, 0.15], hotA: [1, 0.2, 0.035], hotB: [1.9, 0.72, 0.22], glow: [1, 0.72, 0.52], ring: [0.2, 0.14, 0.09] };
function palette(hex, isDefault) {
  if (isDefault) return ORANGE;
  const c = new THREE.Color(hex), k = Math.max(c.r, c.g, c.b) ** 0.6, n = [c.r / k, c.g / k, c.b / k], grey = 0.3 * n[0] + 0.5 * n[1] + 0.2 * n[2];
  return {
    soft: n.map((v) => v * 0.78 + grey * 0.14), hotA: n.map((v) => v * 0.55), hotB: n.map((v) => v * 1.25 + 0.03),
    glow: n.map((v) => 0.62 + v * 0.38), ring: n.map((v) => 0.06 + v * 0.13),
  };
}

const NAV_END = 94; // phones: the portrait starts below the nav row
export function createScene(canvas, { initialShape, reduced, opening = 'moon' }) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const N = small ? 26000 : 64000;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.setClearColor(0x020405);
  let dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  const u = {
    uTime: { value: 0 }, uReveal: { value: 0 }, uDim: { value: 1 }, uPower: { value: 0 },
    uCenter: { value: CENTER }, uGlow: { value: new THREE.Color(1.0, 0.72, 0.52) },
    uSoft: { value: new THREE.Color(1.0, 0.40, 0.15) }, uHotA: { value: new THREE.Color(1.0, 0.20, 0.035) }, uHotB: { value: new THREE.Color(1.9, 0.72, 0.22) },
  };
  const stone = new THREE.ShaderMaterial({ uniforms: u, vertexShader: STONE_VERT, fragmentShader: STONE_FRAG, side: THREE.DoubleSide });

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(19, 19, 26, 96, 1, true), stone);
  wall.position.y = 13; scene.add(wall);

  const hex = new THREE.CylinderGeometry(0.62, 0.66, 1, 6);
  const cols = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.17, front = Math.cos(a - Math.PI / 2);
    if (front > 0.42) continue;
    const cx = Math.cos(a) * 9.6, cz = Math.sin(a) * 9.6, big = 10 + rnd() * 5;
    cols.push([cx, cz, big]);
    for (let k = 0; k < 6; k++) {
      const b = (k / 6) * Math.PI * 2 + Math.PI / 6;
      if (rnd() < 0.82) cols.push([cx + Math.cos(b) * 1.1, cz + Math.sin(b) * 1.1, k % 3 === 0 ? big * (0.6 + rnd() * 0.4) : 0.3 + rnd() * 3.6]);
    }
  }
  const columns = new THREE.InstancedMesh(hex, stone, cols.length);
  const m4 = new THREE.Matrix4();
  cols.forEach(([x, z, h], i) => columns.setMatrixAt(i, m4.makeScale(1, h, 1).setPosition(x, h / 2, z)));
  columns.frustumCulled = false; scene.add(columns);

  const roof = new THREE.Mesh(new THREE.RingGeometry(4.2, 19, 96, 1), stone);
  roof.rotation.x = Math.PI / 2; roof.position.y = 13; scene.add(roof);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.0, 2.4, 96, 1, true), stone);
  collar.position.y = 12.2; scene.add(collar);

  const lip = new THREE.Mesh(new THREE.TorusGeometry(2.98, 0.09, 6, 96), stone);
  lip.rotation.x = Math.PI / 2; lip.position.y = 0.05; scene.add(lip);

  const floor = new Reflector(new THREE.CircleGeometry(19, 64), { shader: FLOOR, clipBias: 0.003, textureWidth: 1024, textureHeight: 640, multisample: 0 });
  for (const k of ['uTime', 'uReveal', 'uDim', 'uPower', 'uGlow', 'uSoft', 'uCenter']) floor.material.uniforms[k] = u[k];
  floor.rotation.x = -Math.PI / 2; scene.add(floor);

  const rings = new THREE.Group(); rings.position.copy(CENTER); scene.add(rings);
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.20, 0.14, 0.09), transparent: true });
  const tickMat = new THREE.LineBasicMaterial({ color: new THREE.Color(0.28, 0.21, 0.14), transparent: true });
  const ringSet = [2.62, 2.78, 2.95].map((r, i) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.0065, 6, 220), ringMat));
    const pts = [], count = 120;
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2, len = k % 10 === 0 ? 0.11 : 0.045;
      pts.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * (r - len), Math.sin(a) * (r - len), 0);
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), tickMat));
    g.rotation.set([1.25, 0.4, 1.0][i], [0.2, 0.9, -0.8][i], 0);
    rings.add(g); return g;
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.6, 14, 64, 1, true), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: SHAFT_VERT,
    fragmentShader: SHAFT_FRAG,
  }));
  shaft.position.set(-1.6, 7, -1.4); shaft.rotation.z = -0.2; scene.add(shaft);

  const dustN = small ? 500 : 1100, dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dustPos[i*3] = (Math.random() - .5) * 20; dustPos[i*3+1] = Math.random() * 10; dustPos[i*3+2] = (Math.random() - .5) * 18; }
  const uScale = { value: 1 };
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dustPos, 3)), new THREE.ShaderMaterial({
    uniforms: { ...u, uScale }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
  }));
  dust.frustumCulled = false; scene.add(dust);

  const cache = {}, cloud = (k) => custom[k]?.pos || (cache[k] ||= shapes[k](N)), custom = {}, plain = new Uint8Array(N * 4), tint = (k) => custom[k]?.col || plain;
  const colFrom = new Uint8Array(N * 4), colTo = new Uint8Array(N * 4);
  const from = new Float32Array(N * 3), to = new Float32Array(N * 3), rand = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 4; k++) rand[i*4+k] = Math.random();
  }
  to.set(cloud(initialShape)); from.set(to);
  const geo = new THREE.BufferGeometry();
  const aFrom = new THREE.BufferAttribute(from, 3).setUsage(THREE.DynamicDrawUsage);
  const aTo = new THREE.BufferAttribute(to, 3).setUsage(THREE.DynamicDrawUsage);
  const tags = new Uint8Array(N), aTag = new THREE.BufferAttribute(tags, 1).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aTag', aTag);
  const aColFrom = new THREE.BufferAttribute(colFrom, 4, true).setUsage(THREE.DynamicDrawUsage), aColTo = new THREE.BufferAttribute(colTo, 4, true).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aColFrom', aColFrom); geo.setAttribute('aColTo', aColTo);
  geo.setAttribute('position', aFrom); geo.setAttribute('aTo', aTo); geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 4)); geo.setAttribute('aFace', new THREE.BufferAttribute(portraitPoints(N), 4));
  const bird = opening === 'pigeon', moon = bird ? pigeonPoints(N) : moonPoints(N);
  if (bird) geo.setAttribute('aSkin', new THREE.BufferAttribute(moon.skin, 4, true));
  geo.setAttribute('aMoon', new THREE.BufferAttribute(moon.pos, 4)); geo.setAttribute('aMoonN', new THREE.BufferAttribute(moon.nor, 4));
  const pu = { ...u, uScale, uMorph: { value: 1 }, uFace: { value: 1 }, uFill: { value: 0 }, uShow: { value: 0 }, uPx: { value: new THREE.Vector4() }, uPort: { value: 0 }, uPortPx: { value: new THREE.Vector4() }, uSway: { value: 0 }, uMoonSpin: { value: 0 }, uBird: { value: bird ? 1 : 0 }, uNod: { value: 0.09 }, uDot: { value: (bird ? 1.3 : 1.12) * Math.sqrt((moon.area || 4 * Math.PI) / N) }, uCamP: { value: new THREE.Vector3() }, uCamR: { value: new THREE.Vector3() }, uCamU: { value: new THREE.Vector3() }, uCamF: { value: new THREE.Vector3() }, uSpin: { value: 0 }, uTilt: { value: 0 }, uMate: { value: people.map((p) => new THREE.Vector4(p.x, p.z, 0, 0)) }, uHome: { value: people.map((p) => new THREE.Vector4(p.x, p.z, p.r, 0)) }, uRip: { value: new THREE.Vector4() }, uSweep: { value: new THREE.Vector2() }, uLink: { value: new THREE.Vector4() }, uPriv: { value: 0 }, uClicks: { value: 0 }, uStill: { value: 0 }, uFlow: { value: -1 }, uAllow: { value: 0 }, uPack: { value: 1 }, uVerdict: { value: 0 }, uFog: { value: 0 }, uLens: { value: 0 }, uClear: { value: 0 }, uSeen: { value: new Array(5).fill(0) }, uBox: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, uBurst: { value: 0 }, uBurstAt: { value: new THREE.Vector3() }, uMouse: { value: new THREE.Vector3(99, 99, 99) }, uPush: { value: 0 }, uSize: { value: small ? 0.036 : 0.027 }, uGrow: { value: 1 } };
  const sculpture = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: pu,
    vertexShader: SCULPTURE_VERT,
    fragmentShader: SCULPTURE_FRAG,
  }));
  sculpture.frustumCulled = false; scene.add(sculpture);

  const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { uAlpha: { value: 0 }, uHalo: { value: new THREE.Color(0, 0, 0) } }, transparent: true, depthWrite: false,
    vertexShader: VEIL_VERT,
    fragmentShader: VEIL_FRAG,
  }));
  veil.renderOrder = 5; veil.layers.set(1); camera.layers.enable(1); scene.add(veil);

  let morphT = 0, morphing = false, colored = false;
  function setShape(key, still = 0) {
    const m = pu.uMorph.value;
    for (let i = 0; i < N; i++) {
      let t = clamp((m - rand[i*4] * DELAY) / (1 - DELAY), 0, 1); t = t * t * (3 - 2 * t);
      for (let k = 0; k < 3; k++) from[i*3+k] += (to[i*3+k] - from[i*3+k]) * t;
    }
    if (colored || custom[key]) {
      for (let i = 0; i < N; i++) {
        let t = clamp((m - rand[i*4] * DELAY) / (1 - DELAY), 0, 1); t = t * t * (3 - 2 * t);
        for (let k = 0; k < 4; k++) colFrom[i*4+k] = lerp(colFrom[i*4+3] || k === 3 ? colFrom[i*4+k] : colTo[i*4+k], colTo[i*4+3] || k === 3 ? colTo[i*4+k] : colFrom[i*4+k], t);
      }
      if (custom[key]?.tag) tags.set(custom[key].tag); else tags.fill(0);
      aTag.needsUpdate = true;
      colTo.set(tint(key)); aColFrom.needsUpdate = aColTo.needsUpdate = true; colored = true;
    }
    to.set(cloud(key)); aFrom.needsUpdate = aTo.needsUpdate = true;
    morphT = 0; pu.uMorph.value = 0; pu.uStill.value = still; morphing = true;
  }

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 0 : 2 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.7, 0.95); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: u.uTime, uShift: { value: 0 } },
    vertexShader: GRADE_VERT,
    fragmentShader: GRADE_FRAG,
  });
  grade.uniforms.uTime = u.uTime;
  composer.addPass(grade);

  const st = { hold: 0, moon: 0, look: 4, gaze: 0, turn: 0, face: -0.4, watch: 0, reveal: 0, revealTarget: 0, entered: false, about: 0, aboutTarget: 0, mx: 0, my: 0, cx: 0, cy: 0, pointer: false, spin: 0, kick: 0, grab: false, vel: 0, pitch: 0, pitchVel: 0, charge: 0, scatter: false, studio: 0, studioTarget: 0, clicks: 0, lean: 0, leanTarget: 0, flow: -1, asked: null, phase: -1, flowing: false, fog: false, scan: false, sx: 0, sy: 0 };
  let street = null;
  const seen = pu.uSeen.value, corner = new THREE.Vector3(), rects = Array.from({ length: 5 }, () => ({ x: 0, y: 0, w: 0, h: 0, seen: 0 }));
  function measure() {
    const c = Math.cos(st.spin), s = Math.sin(st.spin), ct = Math.cos(pu.uTilt.value), sn = Math.sin(pu.uTilt.value);
    street.boxes.forEach((b, i) => {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let k = 0; k < 8; k++) {
        const x = (k & 1 ? b.hi : b.lo)[0], y = (k & 2 ? b.hi : b.lo)[1], z = (k & 4 ? b.hi : b.lo)[2], rx = c * x + s * z, rz = -s * x + c * z;
        corner.set(rx, ct * y - sn * rz, sn * y + ct * rz).multiplyScalar(pu.uGrow.value).add(CENTER).project(camera);
        const px = (corner.x * .5 + .5) * W, py = (-corner.y * .5 + .5) * H; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      Object.assign(rects[i], { x: x0 - 4, y: y0 - 4, w: x1 - x0 + 8, h: y1 - y0 + 8, seen: seen[i] });
    });
  }
  const near = { on: false, look: -1, who: -1, t: 0, priv: false, mood: 0, stage: 0, rip: 0 }, mates = people.map(() => ({ found: false, bond: false }));
  const spot = new THREE.Vector3();
  function place(x, y, z) {
    const c = Math.cos(st.spin), s = Math.sin(st.spin), ct = Math.cos(pu.uTilt.value), sn = Math.sin(pu.uTilt.value), rx = c * x + s * z, rz = -s * x + c * z;
    spot.set(rx, ct * y - sn * rz, sn * y + ct * rz).multiplyScalar(pu.uGrow.value).add(CENTER).project(camera);
    return { x: (spot.x * .5 + .5) * W, y: (-spot.y * .5 + .5) * H };
  }
  const soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  function resetNear() {
    Object.assign(near, { look: -1, who: -1, t: 0, priv: false, stage: 0 });
    mates.forEach((m, i) => { m.found = m.bond = false; pu.uMate.value[i].set(people[i].x, people[i].z, 0, 0); pu.uHome.value[i].w = 0; });
    pu.uRip.value.set(0, 0, 0, 0); pu.uSweep.value.set(0, 0); pu.uLink.value.set(0, 0, 0, 0); pu.uPriv.value = 0;
  }
  function stepNear(dt) {
    const step = dt * (reduced ? 4 : 1), home = pu.uHome.value, mate = pu.uMate.value, rip = pu.uRip.value, link = pu.uLink.value;
    if (near.look >= 0) {
      near.look += step / 2.6;
      const r = near.look * (EDGE + 0.05); pu.uSweep.value.set(Math.min(r, EDGE + 0.05), clamp((1.12 - near.look) * 8, 0, 1));
      people.forEach((p, i) => { if (!mates[i].found && r > p.r) { mates[i].found = true; api.onNear?.('found', i); } });
      if (near.look > 1.15) { near.look = -1; pu.uSweep.value.set(0, 0); api.onNear?.('done', -1); }
    }
    people.forEach((p, i) => {
      mate[i].z = damp(mate[i].z, mates[i].found ? 1 : 0, 7, dt);
      mate[i].w = damp(mate[i].w, p.mood === near.mood ? 1 : 0, 5, dt);
      home[i].w = damp(home[i].w, mates[i].bond ? 1 : 0, 5, dt);
      if (!mates[i].bond) { mate[i].x = damp(mate[i].x, p.x, 2.6, step); mate[i].y = damp(mate[i].y, p.z, 2.6, step); }
    });
    if (near.who >= 0) {
      const i = near.who, p = people[i]; near.t += step;
      const t = near.t, out = soft(0, 0.95, t), back = soft(1.7, 2.6, t), at = p.waves ? out - back : out, waiting = t > 0.95 && t < 1.7 ? Math.sin(((t - 0.95) / 0.75) * Math.PI) : 0;
      rip.set(p.x * at, p.z * at, 1 + waiting * 0.7, clamp(t * 6, 0, 1) * (p.waves ? 1 - soft(2.5, 2.9, t) : 1 - soft(1.4, 2, t)));
      const cue = (n, when, name) => { if (near.stage === n && t >= when) { near.stage = n + 1; api.onNear?.(name, i); } };
      cue(0, 0.95, 'seen');
      if (p.waves) {
        if (near.stage === 1 && t >= 2.6) mates[i].bond = true;
        cue(1, 2.6, 'bond');
        const walk = soft(3.6, 5.2, t), r = lerp(p.r, 0.5, walk) / p.r;
        if (mates[i].bond) { mate[i].x = p.x * r; mate[i].y = p.z * r; }
        link.set(mate[i].x, mate[i].y, soft(2.5, 3.3, t) * 1.1, 1 - soft(4.6, 5.2, t));
        cue(2, 5.2, 'met'); if (near.stage === 3) near.who = -1;
      } else { cue(1, 2, 'pending'); if (near.stage === 2) near.who = -1; }
    }
    pu.uPriv.value = clamp(pu.uPriv.value + (near.priv ? 1 : -1) * step / 1.3, 0, 1);
  }
  let target = ORANGE;
  const ease = (color, to, k) => { color.r += (to[0] - color.r) * k; color.g += (to[1] - color.g) * k; color.b += (to[2] - color.b) * k; };
  const anchor = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const look = new THREE.Vector3(), hit = new THREE.Vector3();
  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    composer.setPixelRatio(dpr); composer.setSize(W, H);
    camera.aspect = W / H; camera.fov = W < H ? 52 : 40; camera.updateProjectionMatrix();
    uScale.value = (H * dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  }
  addEventListener('resize', () => { resize(); if (drawn && paused()) run(); }); resize();

  function applyOffset() {
    const a = st.about, s = st.studio, portrait = W < 768 || W < H;
    if (a < 0.001 && s < 0.001) camera.clearViewOffset();
    else camera.setViewOffset(W, H, portrait ? 0 : W * (0.22 * a + 0.09 * s), portrait ? H * (0.2 * a + 0.145 * s) : 0, W, H);
  }

  const clock = { last: performance.now(), t: 0 }; let slow = 0, frames = 0, raf = 0, drawn = false, covered = false, away = false, awake = 0, wasBusy = false;
  // the GPU rests when nothing needs it: full speed while something moves, 30 fps when idle, nothing when hidden
  const paused = () => covered || away;
  const run = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame((t) => { clock.last = t; drawn = true; wasBusy = false; frame(t, true); }); };
  const rest = (change) => { const was = paused(); change(); if (was && !paused()) run(); else if (!was && paused() && drawn) cancelAnimationFrame(raf); };
  const wake = () => { awake = performance.now() + 1200; if (away) rest(() => { away = false; }); };
  for (const t of ['pointermove', 'pointerdown', 'touchstart', 'touchmove', 'wheel', 'keydown', 'focus', 'pageshow']) addEventListener(t, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
  if (matchMedia('(hover: hover)').matches) addEventListener('blur', () => rest(() => { away = true; }));
  const busy = (now) => now < awake || morphing || st.grab || st.hold > 0 || st.studio > 0 || Math.abs(st.vel) > 0.3 || st.kick > 0.02
    || (st.entered && (st.reveal < 1 || pu.uFace.value > 0)) || st.about !== st.aboutTarget || (pu.uPort.value > 0 && pu.uPort.value < 1);
  function frame(now, force = false) {
    const full = busy(now);
    if (!force && now - clock.last < (full ? 12 : 30)) { raf = requestAnimationFrame(frame); return; }
    const raw = (now - clock.last) / 1000; clock.last = now;
    const dt = Math.min(raw, 0.05); clock.t += dt; u.uTime.value = clock.t;
    if (full && wasBusy && raw < 0.3 && ++frames > 90) {
      slow = lerp(slow, raw, 0.04);
      if (slow > 0.0215 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.82); slow = 0; frames = 0; resize(); }
    }
    wasBusy = full;

    st.reveal = st.entered ? Math.min(1, st.reveal + dt * 0.5) : damp(st.reveal, st.revealTarget, 6, dt);
    st.about = damp(st.about, st.aboutTarget, 2.6, dt); if (Math.abs(st.about - st.aboutTarget) < 0.0005) st.about = st.aboutTarget;
    st.studio = damp(st.studio, st.studioTarget, 3, dt); if (Math.abs(st.studio - st.studioTarget) < 0.0005) st.studio = st.studioTarget;
    st.lean = damp(st.lean, st.leanTarget, 3, dt);
    st.kick = damp(st.kick, 0, 2.5, dt);
    st.cx = damp(st.cx, st.mx, 2.5, dt); st.cy = damp(st.cy, st.my, 2.5, dt);
    u.uReveal.value = st.reveal;
    u.uDim.value = 1 - st.about * 0.93;
    u.uPower.value = damp(u.uPower.value, st.entered ? 1 : st.reveal * 0.6, 2.2, dt);

    if (morphing) { morphT += dt / (reduced ? 0.4 : 1.9); pu.uMorph.value = Math.min(1, morphT); if (morphT >= 1) morphing = false; }
    const ck = 1 - Math.exp(-2.6 * dt);
    ease(u.uSoft.value, target.soft, ck); ease(u.uHotA.value, target.hotA, ck); ease(u.uHotB.value, target.hotB, ck); ease(u.uGlow.value, target.glow, ck);
    ease(ringMat.color, target.ring, ck); tickMat.color.copy(ringMat.color).multiplyScalar(1.45);
    pu.uShow.value = Math.min(1, pu.uShow.value + dt / 0.9);
    pu.uFill.value = st.entered ? 1 : st.hold;
    if (bird) {
      st.look -= dt;
      if (st.look < 0) { const twitch = st.gaze === 0; st.look = twitch ? 0.7 : 4 + Math.random() * 2; st.gaze = twitch && !reduced ? (Math.random() < 0.5 ? -1 : 1) * (0.13 + Math.random() * 0.09) : 0; }
      st.watch = damp(st.watch, st.pointer && !reduced ? 1 : 0, 2.5, dt);
      st.face = damp(st.face, lerp(-0.4, st.cx * 0.8, st.watch), 6, dt); st.turn = damp(st.turn, st.gaze, 15, dt);
      pu.uNod.value = damp(pu.uNod.value, 0.09 + st.cy * 0.13 * st.watch, 6, dt);
      st.moon = st.face + st.turn; pu.uMoonSpin.value = st.moon;
    } else { st.moon += dt * (reduced ? 0 : 0.14 + st.hold * 0.5); pu.uMoonSpin.value = st.moon; }
    pu.uPort.value = clamp(pu.uPort.value + (st.aboutTarget ? 1 : -1) * dt / (reduced ? 0.4 : 1.9), 0, 1);
    pu.uSway.value = reduced ? 0 : Math.sin(clock.t * 0.5) * 0.13 + st.cx * 0.16;
    if (st.entered && pu.uFace.value > 0) pu.uFace.value = Math.max(0, pu.uFace.value - dt / (reduced ? 0.4 : 2.3));

    if (st.grab) { st.vel = damp(st.vel, 0, 9, dt); st.pitchVel = damp(st.pitchVel, 0, 9, dt); }
    else {
      st.vel = damp(st.vel, 0, 1.5, dt); st.pitchVel = damp(st.pitchVel, 0, 4, dt);
      if (st.studioTarget && Math.abs(st.vel) < 0.6) { st.spin += dt * st.vel; st.spin = damp(st.spin, Math.round(st.spin / (Math.PI * 2)) * Math.PI * 2 + (reduced ? 0 : Math.sin(clock.t * 0.55) * (st.fog || st.calm ? 0.16 : 0.4)), 2.2, dt); }
      else st.spin += dt * ((reduced ? 0.03 : 0.16) + st.kick * 2.2 + st.vel);
      st.pitch = damp(clamp(st.pitch + st.pitchVel * dt, -1.2, 1.2), 0, 1.1, dt);
    }
    st.charge = Math.max(0, st.charge - dt);
    const scattering = st.scatter || st.charge > 0;
    pu.uBurst.value = damp(pu.uBurst.value, scattering ? 1 : 0, scattering ? 10 : 2.5, dt); if (!scattering && pu.uBurst.value < 0.0005) pu.uBurst.value = 0;
    pu.uSpin.value = st.spin; pu.uTilt.value = lerp(0.10, 0.50, st.about) + st.pitch * (1 - st.about) + (pu.uFog.value * 0.26 + st.lean) * (1 - st.about); pu.uGrow.value = lerp(1, 0.80, st.about);
    const rv = clamp((0.75 - pu.uFace.value) / 0.75, 0, 1);
    rings.scale.setScalar(0.001 + rv); ringMat.opacity = tickMat.opacity = rv * (1 - st.about) * (1 - 0.8 * st.studio);
    ringSet.forEach((g, i) => { g.rotation.z += dt * (0.05 + i * 0.03 + Math.min(4, Math.abs(st.vel)) * 0.12) * (i % 2 ? -1 : 1); g.rotation.y += dt * 0.03 * (i - 1); });
    grade.uniforms.uShift.value = st.kick * 0.05;

    const e = st.reveal * st.reveal * (3 - 2 * st.reveal), portrait = W < H, sway = reduced ? 0 : 1;
    const dist = lerp(15.5, portrait ? 13.4 : 11.2, e) - st.about * 1.6;
    const az = st.cx * 0.10 * sway + st.about * 0.35;
    camera.position.set(Math.sin(az) * dist, lerp(1.1, 2.45, e) + st.about * 1.4 - st.cy * 0.35 * sway, Math.cos(az) * dist);
    look.set(0, lerp(2.2, portrait ? 2.9 : 3.25, e), 0); camera.lookAt(look); applyOffset(); camera.updateMatrixWorld();

    camera.matrixWorld.extractBasis(pu.uCamR.value, pu.uCamU.value, pu.uCamF.value); pu.uCamF.value.negate(); pu.uCamP.value.copy(camera.position);
    if (pu.uPort.value > 0) {
      const D = camera.position.distanceTo(CENTER) * 0.6, px = (2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / H, ph = portraitHeight(W, H);
      const drop = W < 768 ? Math.max(0, NAV_END - (H * 0.3 - ph / 2)) : 0;
      pu.uPortPx.value.set(ph * px, -drop * px, D, ph * dpr);
    }
    if (pu.uFace.value > 0) {
      const D = camera.position.distanceTo(CENTER) * 0.6, px = (2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / H, ph = faceHeight(W, H);
      pu.uPx.value.set(ph * px, (0.5 - FACE_Y) * H * px, D, ph * dpr);
      veil.position.copy(camera.position).addScaledVector(pu.uCamF.value, D + 0.4).addScaledVector(pu.uCamU.value, pu.uPx.value.y);
      veil.quaternion.copy(camera.quaternion); veil.scale.setScalar(ph * px * 1.9);
      const glow = pu.uFill.value ** 4 * 0.16; veil.material.uniforms.uHalo.value.setRGB(glow, glow * 0.34, glow * 0.1);
      veil.material.uniforms.uAlpha.value = clamp((pu.uFace.value - 0.55) / 0.45, 0, 1) * 0.94;
    }
    veil.visible = pu.uFace.value > 0.55;

    if (st.pointer) { plane.normal.set(Math.sin(az), 0, Math.cos(az)); ray.setFromCamera({ x: st.mx, y: -st.my }, camera); if (ray.ray.intersectPlane(plane, hit)) pu.uMouse.value.lerp(hit, Math.min(1, dt * 8)); }
    pu.uPush.value = damp(pu.uPush.value, st.pointer && st.entered && !reduced && !st.fog ? 1 : 0, 3, dt);

    pu.uFog.value = damp(pu.uFog.value, st.fog ? 1 : 0, st.fog ? 2 : 4, dt);
    pu.uLens.value = damp(pu.uLens.value, st.fog && st.scan ? 0.85 : 0, 7, dt);
    if (st.asked !== null) {
      pu.uPack.value = damp(pu.uPack.value, 0, 14, dt);
      if (pu.uPack.value < 0.03 || st.flow < 0) { pu.uAllow.value = st.asked ? 1 : 0; st.asked = null; st.flow = 0; st.phase = -1; st.flowing = true; }
    } else pu.uPack.value = damp(pu.uPack.value, 1, 12, dt);
    if (st.flowing) {
      st.flow += dt * (reduced ? 4 : 1);
      const ok = pu.uAllow.value > 0.5, last = 3.1 + CHUNKS * 1.1, f = st.flow, phase = f < 0.95 ? 0 : f < 1.5 ? 1 : !ok ? 2 : f < 2.4 ? 2 : f < 3.1 ? 3 : Math.min(3 + CHUNKS, 4 + Math.floor((f - 3.1) / 1.1)) + (f >= last ? 1 : 0);
      if (phase !== st.phase) { st.phase = phase; api.onFlow?.(phase, ok); }
      if (f > (ok ? last + 0.4 : 2.6)) st.flowing = false;
    }
    pu.uFlow.value = st.flow;
    pu.uVerdict.value = damp(pu.uVerdict.value, st.flow > 1.4 && st.asked === null ? (pu.uAllow.value > 0.5 ? 1 : -1) : 0, 8, dt);
    pu.uClicks.value = damp(pu.uClicks.value, st.clicks, 2.6, dt); if (Math.abs(pu.uClicks.value - st.clicks) < 0.02) pu.uClicks.value = st.clicks;
    if (near.on) stepNear(dt);
    if (st.fog) {
      measure();
      let sum = 0;
      for (let i = 0; i < 5; i++) {
        const r = rects[i], over = st.scan && st.sx > r.x && st.sx < r.x + r.w && st.sy > r.y && st.sy < r.y + r.h;
        if (seen[i] < 1) { seen[i] = clamp(seen[i] + (over ? dt / 0.8 : -dt / 1.6), 0, 1); if (seen[i] === 1) api.onSeen?.(i); }
        sum += seen[i] === 1 ? 1 : 0;
      }
      pu.uClear.value = damp(pu.uClear.value, sum === 5 ? 1 : sum * 0.1, 2, dt);
    }
    composer.render(dt);
    api.onFrame?.();
    if (!paused()) raf = requestAnimationFrame(frame);
  }

  const api = {
    onFrame: null,
    setAccent: (hex, isDefault) => { target = palette(hex, isDefault); },
    start: run,
    setPaused: (on) => rest(() => { covered = on; }),
    setHold: (v) => { st.hold = v; st.revealTarget = v * 0.6; },
    enter: (instant) => { st.entered = true; if (instant) { pu.uFace.value = 0; st.reveal = 0.5; } },
    setProject: (key) => { setShape(key); st.kick = 1; },
    setCustom: (key, make, still) => { custom[key] = make(N); setShape(key, still ? 1 : 0); },
    onFlow: null,
    resetFlow: () => { st.flow = -1; st.asked = null; st.flowing = false; st.phase = -1; pu.uPack.value = 1; pu.uVerdict.value = 0; },
    request: (ok) => { st.asked = ok; st.flowing = false; },
    spots: () => ['provider', 'exchange', 'consumer'].map((k, i) => {
      const [x, y, z] = PLACES[k], c = Math.cos(st.spin), s = Math.sin(st.spin), ct = Math.cos(pu.uTilt.value), sn = Math.sin(pu.uTilt.value), yy = y + (i === 1 ? 0.78 : -0.92), rx = c * x + s * z, rz = -s * x + c * z;
      corner.set(rx, ct * yy - sn * rz, sn * yy + ct * rz).multiplyScalar(pu.uGrow.value).add(CENTER).project(camera);
      return { x: (corner.x * .5 + .5) * W, y: (-corner.y * .5 + .5) * H };
    }),
    setClicks: (v, from) => { st.clicks = v; if (from !== undefined) pu.uClicks.value = from; },
    onNear: null,
    setNear: (on, make) => { near.on = on; resetNear(); if (on) api.setCustom('nearby', make); },
    lookAround: () => { resetNear(); near.look = 0; },
    setMood: (m) => { near.mood = m; },
    wave: (i) => { if (near.who >= 0 || near.look >= 0 || !mates[i].found || mates[i].bond) return false; near.who = i; near.t = near.stage = 0; pu.uLink.value.w = 0; return true; },
    part: (i) => { mates[i].bond = false; if (near.who === i) { near.who = -1; pu.uRip.value.w = 0; pu.uLink.value.w = 0; } },
    waving: () => near.who >= 0,
    setPrivate: (on) => { near.priv = on; },
    folk: () => people.map((p, i) => {
      const m = pu.uMate.value[i]; return place(m.x, FLOOR_Y + 0.74, m.y);
    }),
    walls: () => walls.map((w) => place(w.x, FLOOR_Y + 0.22, w.z)),
    onSeen: null,
    setFog: (on) => {
      st.fog = on; st.scan = false;
      if (!on) return;
      if (!street) { street = custom.street = buildStreet(N); street.boxes.forEach(({ lo, hi }, i) => pu.uBox.value[i].set((lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2, (hi[0] - lo[0]) / 2, (hi[2] - lo[2]) / 2)); }
      seen.fill(0); pu.uClear.value = 0; setShape('street');
    },
    refog: () => { seen.fill(0); pu.uClear.value = 0; },
    scan: (x, y, on) => { st.scan = on; st.sx = x; st.sy = y; },
    reveal: (i) => { if (seen[i] < 1) { seen[i] = 1; api.onSeen?.(i); } },
    boxes: () => rects,
    setStudio: (on, lean = 0, calm = false) => { st.calm = calm; st.studioTarget = on ? 1 : 0; st.leanTarget = on ? lean : 0; },
    setAbout: (on) => { st.aboutTarget = on ? 1 : 0; },
    setPointer: (x, y, active) => { st.mx = (x / W) * 2 - 1; st.my = (y / H) * 2 - 1; st.pointer = active; },
    touches: (x, y) => {
      if (!st.entered || st.fog || st.aboutTarget || st.about > 0.2 || pu.uFace.value > 0.3) return false;
      anchor.copy(CENTER).project(camera);
      const r = Math.max(70, (1.8 * uScale.value) / dpr / camera.position.distanceTo(CENTER));
      return Math.hypot((anchor.x * .5 + .5) * W - x, (-anchor.y * .5 + .5) * H - y) < r;
    },
    grab: () => { st.grab = true; st.vel = st.pitchVel = 0; },
    drag: (dx, dy, dt) => {
      const k = 5.2 / Math.min(W, H, 900), sx = dx * k, sy = dy * k;
      st.spin += sx; st.pitch = clamp(st.pitch + sy, -1.2, 1.2);
      st.vel = clamp(lerp(st.vel, sx / dt, 0.4), -9, 9); st.pitchVel = clamp(lerp(st.pitchVel, sy / dt, 0.4), -5, 5);
    },
    release: () => { st.grab = st.scatter = false; },
    burst: (x, y, keep) => {
      if (reduced) return false;
      plane.normal.copy(camera.position).sub(CENTER).normalize(); plane.constant = -plane.normal.dot(CENTER);
      ray.setFromCamera({ x: (x / W) * 2 - 1, y: -(y / H) * 2 + 1 }, camera);
      if (!ray.ray.intersectPlane(plane, pu.uBurstAt.value)) pu.uBurstAt.value.copy(CENTER);
      plane.constant = 0;
      st.scatter = !!keep; st.charge = keep ? 0 : 0.3; st.kick = Math.max(st.kick, 0.5); return true;
    },
    speed: () => Math.abs(st.vel),
    anchor: () => { anchor.set(0.75, 0.95, 0.9).add(CENTER).project(camera); return { x: (anchor.x * .5 + .5) * W, y: (-anchor.y * .5 + .5) * H }; },
  };
  return api;
}
