import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { shapes } from './shapes.js';
import { portrait } from './portrait2.js';
import { buildStreet } from '../demos/street.js';
import { PLACES, CHUNKS } from '../demos/exchange.js';
import { people, walls, FLOOR_Y, EDGE, PERSON, RIPPLE, SWEEP, LINK } from '../demos/nearby.js';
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

const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.07+3.1;a*=.5;}return s;}
`;

const STONE_VERT = `
varying vec3 vP; varying vec3 vN;
void main(){
  vec4 w=vec4(position,1.); vec3 n=normal;
  #ifdef USE_INSTANCING
    w=instanceMatrix*w; n=mat3(instanceMatrix)*n;
  #endif
  w=modelMatrix*w; vP=w.xyz; vN=normalize(mat3(modelMatrix)*n);
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const STONE_FRAG = `
uniform float uTime,uReveal,uDim,uPower; uniform vec3 uCenter,uGlow,uSoft;
varying vec3 vP; varying vec3 vN;
${NOISE}
void main(){
  vec3 n=normalize(vN); if(!gl_FrontFacing)n=-n;
  float tex=fbm(vP*vec3(1.3,.42,1.3)), fine=fbm(vP*7.);
  float streak=fbm(vec3(vP.x*2.2,vP.y*.12,vP.z*2.2));
  n=normalize(n+(vec3(fbm(vP*5.+9.),fbm(vP*5.+21.),fbm(vP*5.+43.))-.47)*.55);
  vec3 stone=mix(vec3(.018,.022,.024),vec3(.12,.115,.105),tex*.75+fine*.35)*(.45+streak*1.1);
  float col=floor(vn(vec3(floor(vP.x*1.1),floor(vP.z*1.1),2.))*40.)*.17;
  float seam=smoothstep(.0,.02,abs(fract(vP.y*.23+col+fbm(vP*.8)*.10)-.5)-.003);
  stone*=mix(.82,1.,seam);
  vec3 d=uCenter-vP; float l=length(d);
  vec3 c=stone*uGlow*max(dot(n,d/l),0.)*uPower*20./(6.+l*l);
  float up=exp(-max(vP.y,0.)*.62);
  float pool=.35+.65*smoothstep(.25,.75,vn(vec3(vP.xz*.5,3.)));
  c+=stone*uSoft*up*pool*(1.-abs(n.y))*4.0;
  c+=stone*vec3(.17,.34,.40)*(max(n.y,0.)*1.1+.14+.22*smoothstep(0.,9.,vP.y));
  c+=stone*vec3(.5,.75,.8)*max(dot(n,normalize(vec3(-.6,.7,.3))),0.)*smoothstep(1.,8.,vP.y)*1.2;
  float dist=length(cameraPosition-vP);
  vec3 fog=mix(vec3(.006,.011,.013),vec3(.007,.020,.025),smoothstep(0.,10.,vP.y));
  c=mix(c,fog,1.-exp(-pow(dist*.040,2.2)));
  float r=length(vP.xz)*.8+vP.y*.45+fbm(vP*.6)*3.;
  float e=uReveal*30.-3.;
  float shown=smoothstep(e,e-2.5,r);
  float edge=exp(-pow((r-e)*1.1,2.))*step(.005,uReveal)*step(uReveal,.995);
  float g=1.-smoothstep(0.,.035,abs(fract(vP.y*.9)-.5));
  c=mix(vec3(.02,.045,.05)*g*.25*smoothstep(.0,.12,uReveal),c,shown)+uSoft*edge*(.02+g*.8);
  gl_FragColor=vec4(c*uDim,1.);
}`;

const FLOOR = {
  name: 'WetFloor',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    uTime: { value: 0 }, uReveal: { value: 0 }, uDim: { value: 1 }, uPower: { value: 1 }, uCenter: { value: CENTER }, uGlow: { value: new THREE.Color() } },
  vertexShader: `
  uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vP;
  void main(){vUv=textureMatrix*vec4(position,1.);vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `
  uniform sampler2D tDiffuse; uniform float uTime,uReveal,uDim,uPower; uniform vec3 uCenter,uGlow,uSoft; varying vec4 vUv; varying vec3 vP;
  ${NOISE}
  void main(){
    float wet=smoothstep(.36,.60,fbm(vec3(vP.xz*.42,1.)));
    float rad=length(vP.xz);
    float basin=smoothstep(2.75,2.7,rad); wet=max(wet,basin);
    vec2 rip=vec2(fbm(vec3(vP.xz*2.4,uTime*.16)),fbm(vec3(vP.xz*2.4+17.,uTime*.16)))-.47;
    rip+=basin*normalize(vP.xz+1e-4)*sin(rad*15.-uTime*1.7)*.10*exp(-rad*.35);
    vec2 uv=vUv.xy/vUv.w+rip*.045;
    vec3 refl=vec3(0.); float rough=mix(.016,.0028,wet);
    for(int i=0;i<7;i++){float a=float(i)*2.4,k=sqrt(float(i)/7.);refl+=min(texture2D(tDiffuse,uv+vec2(cos(a),sin(a)*2.2)*k*rough).rgb,vec3(4.));}
    refl/=7.;
    vec3 V=normalize(cameraPosition-vP);
    float fr=.07+.75*pow(1.-max(V.y,0.),3.);
    float tex=fbm(vec3(vP.xz*1.6,4.));
    vec3 stone=vec3(.05,.051,.05)*(.35+tex);
    float ang=atan(vP.z,vP.x)/6.2831853*24.;
    float inlay=(1.-smoothstep(.0,.02,abs(fract(rad*.333)-.5)))*.7+(1.-smoothstep(0.,.008*8./max(rad,1.),abs(fract(ang)-.5)))*.5*step(3.2,rad);
    stone*=1.-inlay*.6;
    vec3 d=uCenter-vP; float l2=dot(d,d);
    vec3 c=stone*uGlow*uPower*24.*(d.y/sqrt(l2))/(5.+l2)+stone*vec3(.10,.22,.26);
    c*=mix(1.,.4,wet); c+=refl*fr*mix(.35,1.25,wet);
    float rim=exp(-pow((rad-2.82)*16.,2.));
    c+=uSoft*rim*.55*uPower;
    float dist=length(cameraPosition-vP);
    c=mix(c,vec3(.006,.012,.014),1.-exp(-pow(dist*.044,2.4)));
    float r=rad*.8+fbm(vP*.6)*3.,e=uReveal*30.-3.;
    float shown=smoothstep(e,e-2.5,r),edge=exp(-pow((r-e)*1.1,2.))*step(.005,uReveal)*step(uReveal,.995);
    vec2 q=fract(vP.xz*3.)-.5; float dots=smoothstep(.13,.05,length(q))*exp(-rad*.17)*(.35+.65*vn(vec3(vP.xz*.6,uTime*.4)));
    c=mix(vec3(.16,.22,.22)*dots,c,shown)+uSoft*edge*(.02+dots*2.);
    gl_FragColor=vec4(c*uDim,1.);
  }`,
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
    vertexShader: `varying vec3 vP;varying vec3 vN;varying vec2 vU;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader: `uniform float uTime,uReveal,uDim;varying vec3 vP;varying vec3 vN;varying vec2 vU;${NOISE}
    void main(){vec3 V=normalize(cameraPosition-vP);float f=pow(abs(dot(V,normalize(vN))),1.7);
    float s=fbm(vec3(atan(vP.z,vP.x)*4.,vP.y*.07,uTime*.05));
    gl_FragColor=vec4(vec3(.20,.42,.47)*f*smoothstep(.3,.75,s)*pow(max(vU.y,0.),1.2)*.24*smoothstep(.1,1.,uReveal)*uDim,1.);}`,
  }));
  shaft.position.set(-1.6, 7, -1.4); shaft.rotation.z = -0.2; scene.add(shaft);

  const dustN = small ? 500 : 1100, dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dustPos[i*3] = (Math.random() - .5) * 20; dustPos[i*3+1] = Math.random() * 10; dustPos[i*3+2] = (Math.random() - .5) * 18; }
  const uScale = { value: 1 };
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dustPos, 3)), new THREE.ShaderMaterial({
    uniforms: { ...u, uScale }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime,uScale;varying float vA;void main(){vec3 p=position;p.x+=sin(uTime*.12+position.z*3.)*.5;p.y=mod(p.y+uTime*(.03+.05*fract(position.x*7.)),10.);
    vec4 mv=viewMatrix*vec4(p,1.);vA=(.3+.7*fract(position.z*13.))*smoothstep(.5,3.,-mv.z);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(.022*uScale/-mv.z,1.,4.);}`,
    fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.55,.6,.55)*vA*.5*smoothstep(.5,.0,d),1.);}`,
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
  const DELAY = 0.45;
  const sculpture = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: pu,
    vertexShader: `
    attribute float aTag; uniform vec4 uMate[${people.length}],uHome[${people.length}],uRip,uLink; uniform vec2 uSweep; uniform float uPriv,uClicks,uStill; uniform float uFlow,uAllow,uPack,uVerdict; attribute vec3 aTo; attribute vec4 aRand,aFace,aMoon,aMoonN,aColFrom,aColTo; varying vec4 vCol;
    uniform float uBird,uNod; attribute vec4 aSkin; varying vec4 vSkin; varying vec3 vMN;
    uniform float uFace,uFill,uShow,uPort,uSway,uMoonSpin,uDot; uniform vec4 uPx,uPortPx; uniform vec3 uCamP,uCamR,uCamU,uCamF;
    varying float vF,vP,vV,vFill; varying vec2 vQ; varying float vLit,vAlb;
    uniform float uTime,uScale,uMorph,uSpin,uTilt,uPush,uSize,uGrow,uBurst,uFog,uLens,uClear,uSeen[5]; uniform vec4 uBox[5]; uniform vec3 uMouse,uCenter,uBurstAt;
    varying vec3 vL; varying float vHot,vR;
    ${NOISE}
    const vec3 PRV=vec3(${PLACES.provider.map((v) => v.toFixed(3)).join()}),CON=vec3(${PLACES.consumer.map((v) => v.toFixed(3)).join()}),EXC=vec3(${PLACES.exchange.map((v) => v.toFixed(3)).join()});
    float seg(float a,float b){float k=clamp((uFlow-a)/(b-a),0.,1.);return k*k*(3.-2.*k);}
    void main(){
      float t=clamp((uMorph-aRand.x*${DELAY})/${1 - DELAY},0.,1.); t=t*t*(3.-2.*t);
      vec3 p=mix(position,aTo,t);
      float mid=sin(t*3.14159)*smoothstep(.002,.12,distance(position,aTo))*(1.-.82*uStill);
      vec4 cf=vec4(aColFrom.rgb*aColFrom.rgb,aColFrom.a),ct0=vec4(aColTo.rgb*aColTo.rgb,aColTo.a);
      vCol=vec4(mix(mix(cf.rgb,ct0.rgb,step(cf.a,.01)),mix(ct0.rgb,cf.rgb,step(ct0.a,.01)),t),mix(cf.a,ct0.a,t));
      float sw=mid*(1.1+aRand.y*1.4); p.xz=mat2(cos(sw),-sin(sw),sin(sw),cos(sw))*p.xz;
      p+=(aRand.yzw-.5)*mid*1.5;
      p+=normalize(p+1e-4)*(vn(p*1.6+uTime*.25)-.5)*.07*(1.-.75*vCol.a);
      p+=(aRand.yzw-.5)*.025*(1.-.6*vCol.a);
      p+=step(.972+.02*vCol.a,aRand.w)*(aRand.xyz-.5)*(.7+.4*sin(uTime*.5+aRand.y*20.));
      float hd=0.;
      if(uPriv>0.&&aTag<.5&&length(p.xz)>.26)vCol.rgb*=1.-.6*uPriv;
      if(aTag>99.5){
        float rk=floor(aTag-99.5),on=smoothstep(rk,rk+1.,uClicks);
        vCol.rgb=mix(vCol.rgb,vec3(.08,.95,.55),on); p.y+=on*(.11+${reduced ? '0.' : '.045*sin(uTime*3.2+rk*1.7)'})*smoothstep(.75,1.,t);
      }else if(aTag>${PERSON - 0.5}){
        vec3 at=p; const float G=${FLOOR_Y.toFixed(3)};
        if(aTag<${RIPPLE - 0.5}){
          int i=int(aTag-${PERSON - 0.5}); vec4 m=uMate[i],hm=uHome[i]; vec3 o=p-vec3(hm.x,G,hm.y);
          at=vec3(m.x,G,m.y)+o*m.z; hd=step(m.z,.03);
          vec3 cc=mix(mix(vec3(.62,.63,.58),vec3(1.,.47,.04),m.w),vec3(.05,.62,.12),hm.w);
          float pk=clamp(uPriv*1.6-aRand.x*.6,0.,1.); pk=pk*pk*(3.-2.*pk); float an=aRand.y*6.28318+uTime*.04;
          vec3 rg=vec3(cos(an),0.,sin(an))*(hm.z+(aRand.w-.5)*.075); rg.y=G+.2+(aRand.z-.5)*.06;
          at=mix(at,rg,pk); vCol.rgb=mix(cc,vec3(.62,.85,.6),pk); at.y+=sin(pk*3.14159)*(.2+aRand.z*.5);
        }else if(aTag<${SWEEP - 0.5}){
          at=vec3(uRip.x,0.,uRip.y)+vec3(p.x*uRip.z,p.y,p.z*uRip.z); hd=step(uRip.w,aRand.x); vCol.rgb*=1.5;
        }else if(aTag<${LINK - 0.5}){
          at=vec3(p.x*uSweep.x,p.y,p.z*uSweep.x); hd=step(uSweep.y,aRand.x); vCol.rgb*=1.6;
        }else{
          at=vec3(uLink.x*p.x,p.y+sin(p.x*3.14159)*.22,uLink.y*p.x+p.z); hd=max(step(uLink.z,p.x),step(uLink.w,aRand.x)); vCol.rgb*=1.4;
        }
        p=mix(p,at,smoothstep(.75,1.,t)); hd*=step(.6,t);
      }else if(aTag>.5){
        vec3 at=p,bs=PRV,vt=p; float sz=uPack;
        if(aTag<1.5){
          bs=CON; at=mix(CON+vec3(0.,.95,0.),EXC+vec3(0.,0.,.28),seg(.1,1.));
          if(uAllow>.5){at=mix(at,CON+vec3(-.2,.2,.5),seg(1.6,2.3));at=mix(at,PRV,seg(2.4,3.1));at.y+=sin(seg(2.4,3.1)*3.14159)*.35;sz*=1.-seg(2.9,3.1);}
          else at=mix(at,CON+vec3(0.,.95,0.),seg(1.6,2.4));
          if(uFlow<0.)at=CON+vec3(0.,.95,0.);
          vCol.rgb=mix(vCol.rgb,mix(vec3(.75,.05,.03),vec3(.08,.7,.22),uAllow),seg(1.35,1.6));
        }else if(aTag<11.5){
          float i=aTag-2.,s=3.1+i*1.1,k=seg(s,s+.62); vec3 slot=CON+vec3(0.,-.46+i*.29,0.);
          at=mix(PRV,slot,k); at.y+=sin(k*3.14159)*.42; sz*=uAllow*smoothstep(0.,.14,k)*mix(.72,1.,k);
        }else if(aTag<30.){
          float i=aTag-12.,s=3.1+i*1.1+.62,k=seg(s,s+.46);
          at=mix(CON+vec3(-.4,-.2,.5),PRV+vec3(.4,-.2,.5),k); at.y-=sin(k*3.14159)*.3; sz*=uAllow*smoothstep(0.,.1,k)*(1.-smoothstep(.86,1.,k));
        }else{
          vCol.rgb=mix(vCol.rgb,uVerdict>0.?vec3(.06,.75,.22):vec3(.85,.05,.03),abs(uVerdict)); sz=-1.;
        }
        if(sz>-.5){vt=at+(p-bs)*sz; p=mix(p,vt,smoothstep(.75,1.,t));}
      }
      vec3 L=p;
      float c=cos(uSpin),s=sin(uSpin); p.xz=mat2(c,-s,s,c)*p.xz;
      c=cos(uTilt);s=sin(uTilt); p.yz=mat2(c,s,-s,c)*p.yz;
      vec3 w=p*uGrow+uCenter;
      vec3 d=w-uMouse; float f=exp(-dot(d.xy,d.xy)*2.2)*uPush;
      w+=normalize(vec3(d.xy,.5)+1e-4)*f*.34;
      if(uFog>.001){
        float see=max(uClear,exp(-dot(d.xy,d.xy)*2.1)*uLens);
        for(int i=0;i<5;i++){vec2 e=abs(L.xz-uBox[i].xy)-uBox[i].zw;if(max(e.x,e.y)<.05&&L.y>-.86)see=max(uSeen[i],see);}
        float fg=uFog*(1.-clamp(see,0.,1.));
        vec3 drift=vec3(vn(L*1.3+uTime*.16),vn(L*1.3+7.+uTime*.12),vn(L*1.3+15.-uTime*.14))-.5;
        w+=((aRand.yzw-.5)*vec3(.85,.75,.85)+drift*.75)*fg*(.35+aRand.x*1.1);
        vCol.rgb=mix(vCol.rgb,vec3(.24,.26,.26)*(.5+aRand.y*.7),fg*.95);
      }
      float bk=uBurst>.0005?pow(uBurst,.6+aRand.x*1.9):0.;
      if(bk>0.){
        vec3 away=normalize(w-mix(uCenter,uBurstAt,.55)+(aRand.yzw-.5)*.9+1e-4);
        vec3 o=w-uCenter+away*(.30+aRand.y*aRand.y*1.55)*bk;
        float ba=bk*(.5+aRand.z*.9), bc=cos(ba), bs=sin(ba); o.xz=mat2(bc,-bs,bs,bc)*o.xz;
        o+=(vec3(vn(L*2.+uTime*.6),vn(L*2.+9.-uTime*.5),vn(L*2.+21.+uTime*.4))-.5)*bk*1.1;
        w=uCenter+o;
      }
      w.y=max(w.y,.02);
      vHot=smoothstep(.62,.80,vn(L*1.5+vec3(0.,-uTime*.16,uTime*.05)))*(1.-vCol.a)+f*.25*(1.-vCol.a)+mid*.45*(1.-.6*vCol.a)+bk*(.12+aRand.z*.55)*(1.-.6*vCol.a);
      vL=p; vR=aRand.z;
      float pk=clamp((uPort-(.5-aFace.y)*.30-aRand.x*.16)/.54,0.,1.); pk=pk*pk*(3.-2.*pk);
      if(uPort>0.){
        vec2 q=aFace.xy;
        float z=(aFace.z-.4)*.018-q.x*q.x*.50, cs=cos(uSway), sn=sin(uSway);
        vec3 pw=uCamP+uCamF*(uPortPx.z-(z*cs-q.x*sn)*uPortPx.x)+uCamR*((q.x*cs+z*sn)*uPortPx.x)+uCamU*(q.y*uPortPx.x+uPortPx.y);
        float mp=sin(pk*3.14159), an=aRand.y*6.28318+mp*3.;
        w=mix(w,pw,pk)+(uCamR*cos(an)+uCamU*sin(an)*.6+uCamF*(aRand.w-.5))*mp*(.2+aRand.z*.6);
      }
      float cm=cos(uMoonSpin),sm=sin(uMoonSpin),ct=cos(mix(.32,.05,uBird)),st=sin(mix(.32,.05,uBird));
      vec3 mn=aMoonN.xyz,mg=aMoon.xyz;
      mn.xz=mat2(cm,-sm,sm,cm)*mn.xz; mg.xz=mat2(cm,-sm,sm,cm)*mg.xz;
      mn.xy=mat2(ct,st,-st,ct)*mn.xy; mg.xy=mat2(ct,st,-st,ct)*mg.xy;
      float fk=clamp(((1.-uFace)-(.5+mg.y*.5)*.34-aRand.x*.14)/.52,0.,1.); fk=1.-fk*fk*(3.-2.*fk);
      float phase=mix(2.12,.20,smoothstep(0.,1.,uFill));
      vec3 sun=vec3(-sin(phase)*cos(.30),-sin(phase)*sin(.30),cos(phase));
      float nod=mix(0.,uNod,uBird); mn.yz=mat2(cos(nod),sin(nod),-sin(nod),cos(nod))*mn.yz; mg.yz=mat2(cos(nod),sin(nod),-sin(nod),cos(nod))*mg.yz;
      if(uBird>.5){ phase=mix(1.62,.42,smoothstep(0.,1.,uFill)); sun=normalize(vec3(-sin(phase)*.9,.22+.30*uFill,cos(phase))); }
      vLit=smoothstep(-.02,.58,dot(mn,sun))*mix(smoothstep(-.10,.12,dot(mg,sun)),1.,uBird); vAlb=aMoonN.w; vSkin=aSkin; vMN=mn;
      if(uFace>0.){
        vec3 v=mg*aMoon.w*.5*uPx.x;
        vec3 fw=uCamP+uCamF*(uPx.z-v.z)+uCamR*v.x+uCamU*(v.y+uPx.y);
        float mf=sin(fk*3.14159), an=aRand.y*6.28318+mf*3.;
        w=mix(w,fw,fk)+(uCamR*cos(an)+uCamU*sin(an)*.6+uCamF*(aRand.w-.5))*mf*(.25+aRand.z*.75);
      }
      vF=fk; vP=pk; vV=aFace.z; vFill=.5+aFace.y; vQ=aFace.xy; vHot+=(sin(fk*3.14159)+sin(pk*3.14159))*.6;
      vec4 mv=viewMatrix*vec4(w,1.);
      gl_Position=projectionMatrix*mv;
      float ps=uSize*mix(.55+aRand.z*.9,1.22+aRand.z*.4,vCol.a)*uScale/-mv.z, qs=aFace.w*uPortPx.w*2., ms=uDot*uPx.w*.5*(.62+.5*vLit);
      gl_PointSize=max(mix(mix(ps,qs,pk),ms,fk),1.);
      if(hd>.5&&fk<.03&&pk<.03)gl_Position=vec4(2.,2.,2.,1.);
      if(fk>.97&&mix(mg.z,mn.z+.02,uBird)<-.12)gl_Position=vec4(2.,2.,2.,1.);
      if(fk<.03&&pk>.97&&aFace.w==0.)gl_Position=vec4(2.,2.,2.,1.);
    }`,
    fragmentShader: `
    uniform float uBird; varying vec4 vSkin; varying vec3 vMN; uniform float uPower,uFill,uShow,uTime; uniform vec3 uSoft,uHotA,uHotB; varying vec4 vCol; varying vec3 vL; varying float vHot,vR,vF,vP,vV,vFill,vLit,vAlb; varying vec2 vQ;
    ${NOISE}
    void main(){
      vec2 q=gl_PointCoord*2.-1.; q.y=-q.y; float r=dot(q,q); if(r>1.)discard;
      vec3 n=vec3(q,sqrt(1.-r));
      float key=max(dot(n,normalize(vec3(-.45,.8,.45))),0.);
      float big=smoothstep(-2.,2.,vL.y*.9-vL.x*.5+vL.z*.6);
      vec3 base=mix(vec3(.018,.036,.042),vec3(.62,.62,.57),pow(big,1.5)*key*1.1+.015);
      base+=uSoft*pow(1.-n.z,2.)*.10;
      if(vCol.a>0.){
        vec3 paint=vCol.rgb*(.16+key*.98)+vec3(.010,.012,.014)+uSoft*pow(1.-n.z,2.)*.05+vec3(.05)*pow(key,9.);
        base=mix(base,paint*(.72+.28*big),vCol.a);
      }
      vec3 hot=mix(uHotA,uHotB,key)*(.45+vR*.9);
      vec3 c=mix(base,hot,clamp(vHot,0.,1.))*(.12+.88*uPower);
      if(vP>0.){
        float em=smoothstep(.56,.76,vn(vec3(vQ*3.4,uTime*.16)));
        vec3 pc=mix(vec3(.60,.61,.60),vec3(1.1,.27,.06),em)*(.035+vV*vV*.8);
        c=mix(c,pc*smoothstep(1.,.45,r),vP);
      }
      if(vF>0.){
        float warm=smoothstep(.30,1.,uFill);
        vec3 tint=mix(vec3(.66,.67,.68),vec3(1.0,.27,.06),warm);
        vec3 mc=tint*vLit*(.07+vAlb*vAlb*1.25)+vec3(.010,.016,.019)*(.5+vAlb*.6)*(1.-vLit);
        if(uBird>.5){
          vec3 skin=vSkin.rgb*vSkin.rgb, gray=vec3(dot(skin,vec3(.30,.55,.15)));
          skin=mix(gray,skin,.30+.70*smoothstep(0.,.7,uFill));
          float rim=pow(clamp(1.-vMN.z,0.,1.),3.);
          mc=skin*(vLit*mix(.50,.56,uFill)*vAlb+.014+.07*uFill+vSkin.a*(.25+.5*uFill))+vec3(.05,.07,.085)*rim*.35*(1.-uFill)+vec3(.9,.34,.10)*rim*.16*uFill*vLit;
        }
        c=mix(c,mc*smoothstep(1.,.40,r)*uShow,vF);
      }
      gl_FragColor=vec4(c,1.);
    }`,
  }));
  sculpture.frustumCulled = false; scene.add(sculpture);

  const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { uAlpha: { value: 0 }, uHalo: { value: new THREE.Color(0, 0, 0) } }, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uAlpha;uniform vec3 uHalo;varying vec2 vU;void main(){float l=length(vU);gl_FragColor=vec4(vec3(.001,.0016,.002)+uHalo*exp(-max(l-.5,0.)*8.),smoothstep(1.,.35,l)*uAlpha);}`,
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
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uShift;varying vec2 vUv;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec2 c=vUv-.5;float k=dot(c,c);vec2 o=c*k*(.004+uShift);
    vec3 col=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
    col*=1.-smoothstep(.12,.72,k)*.85;col+=(h(gl_FragCoord.xy+mod(uTime*61.,500.))-.5)*.035;
    gl_FragColor=vec4(col,1.);}`,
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
