import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { shapes } from './shapes.js';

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
uniform float uTime,uReveal,uDim,uPower; uniform vec3 uCenter,uGlow;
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
  c+=stone*vec3(1.,.40,.15)*up*pool*(1.-abs(n.y))*4.0;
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
  c=mix(vec3(.02,.045,.05)*g*.25*smoothstep(.0,.12,uReveal),c,shown)+vec3(1.,.42,.16)*edge*(.02+g*.8);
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
  uniform sampler2D tDiffuse; uniform float uTime,uReveal,uDim,uPower; uniform vec3 uCenter,uGlow; varying vec4 vUv; varying vec3 vP;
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
    c+=vec3(1.,.40,.13)*rim*.55*uPower;
    float dist=length(cameraPosition-vP);
    c=mix(c,vec3(.006,.012,.014),1.-exp(-pow(dist*.044,2.4)));
    float r=rad*.8+fbm(vP*.6)*3.,e=uReveal*30.-3.;
    float shown=smoothstep(e,e-2.5,r),edge=exp(-pow((r-e)*1.1,2.))*step(.005,uReveal)*step(uReveal,.995);
    vec2 q=fract(vP.xz*3.)-.5; float dots=smoothstep(.13,.05,length(q))*exp(-rad*.17)*(.35+.65*vn(vec3(vP.xz*.6,uTime*.4)));
    c=mix(vec3(.16,.22,.22)*dots,c,shown)+vec3(1.,.42,.16)*edge*(.02+dots*2.);
    gl_FragColor=vec4(c*uDim,1.);
  }`,
};

export function createScene(canvas, { initialShape, reduced }) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const N = small ? 26000 : 64000;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.setClearColor(0x020405);
  let dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  const u = {
    uTime: { value: 0 }, uReveal: { value: 0 }, uDim: { value: 1 }, uPower: { value: 0 },
    uCenter: { value: CENTER }, uGlow: { value: new THREE.Color(1.0, 0.72, 0.52) },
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
  for (const k of ['uTime', 'uReveal', 'uDim', 'uPower', 'uGlow', 'uCenter']) floor.material.uniforms[k] = u[k];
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

  const cache = {}, cloud = (k) => (cache[k] ||= shapes[k](N));
  const from = new Float32Array(N * 3), to = new Float32Array(N * 3), rand = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 2.7;
    from[i*3] = Math.cos(a) * r; from[i*3+1] = -CENTER.y + 0.03; from[i*3+2] = Math.sin(a) * r;
    for (let k = 0; k < 4; k++) rand[i*4+k] = Math.random();
  }
  to.set(cloud(initialShape));
  const geo = new THREE.BufferGeometry();
  const aFrom = new THREE.BufferAttribute(from, 3).setUsage(THREE.DynamicDrawUsage);
  const aTo = new THREE.BufferAttribute(to, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', aFrom); geo.setAttribute('aTo', aTo); geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 4));
  const pu = { ...u, uScale, uMorph: { value: 0 }, uSpin: { value: 0 }, uTilt: { value: 0 }, uMouse: { value: new THREE.Vector3(99, 99, 99) }, uPush: { value: 0 }, uSize: { value: small ? 0.036 : 0.027 }, uGrow: { value: 1 } };
  const DELAY = 0.45;
  const sculpture = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: pu,
    vertexShader: `
    attribute vec3 aTo; attribute vec4 aRand;
    uniform float uTime,uScale,uMorph,uSpin,uTilt,uPush,uSize,uGrow; uniform vec3 uMouse,uCenter;
    varying vec3 vL; varying float vHot,vR;
    ${NOISE}
    void main(){
      float t=clamp((uMorph-aRand.x*${DELAY})/${1 - DELAY},0.,1.); t=t*t*(3.-2.*t);
      vec3 p=mix(position,aTo,t);
      float mid=sin(t*3.14159);
      float sw=mid*(1.1+aRand.y*1.4); p.xz=mat2(cos(sw),-sin(sw),sin(sw),cos(sw))*p.xz;
      p+=(aRand.yzw-.5)*mid*1.5;
      p+=normalize(p+1e-4)*(vn(p*1.6+uTime*.25)-.5)*.07;
      p+=(aRand.yzw-.5)*.025;
      p+=step(.972,aRand.w)*(aRand.xyz-.5)*(.7+.4*sin(uTime*.5+aRand.y*20.));
      vec3 L=p;
      float c=cos(uSpin),s=sin(uSpin); p.xz=mat2(c,-s,s,c)*p.xz;
      c=cos(uTilt);s=sin(uTilt); p.yz=mat2(c,s,-s,c)*p.yz;
      vec3 w=p*uGrow+uCenter;
      vec3 d=w-uMouse; float f=exp(-dot(d.xy,d.xy)*2.2)*uPush;
      w+=normalize(vec3(d.xy,.5)+1e-4)*f*.34;
      w.y=max(w.y,.02);
      vHot=smoothstep(.62,.80,vn(L*1.5+vec3(0.,-uTime*.16,uTime*.05)))+f*.25+mid*.45;
      vL=p; vR=aRand.z;
      vec4 mv=viewMatrix*vec4(w,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=max(uSize*(.55+aRand.z*.9)*uScale/-mv.z,1.);
    }`,
    fragmentShader: `
    uniform float uPower; varying vec3 vL; varying float vHot,vR;
    void main(){
      vec2 q=gl_PointCoord*2.-1.; q.y=-q.y; float r=dot(q,q); if(r>1.)discard;
      vec3 n=vec3(q,sqrt(1.-r));
      float key=max(dot(n,normalize(vec3(-.45,.8,.45))),0.);
      float big=smoothstep(-2.,2.,vL.y*.9-vL.x*.5+vL.z*.6);
      vec3 base=mix(vec3(.018,.036,.042),vec3(.62,.62,.57),pow(big,1.5)*key*1.1+.015);
      base+=vec3(1.,.36,.10)*pow(1.-n.z,2.)*.10;
      vec3 hot=mix(vec3(1.0,.20,.035),vec3(1.9,.72,.22),key)*(.45+vR*.9);
      vec3 c=mix(base,hot,clamp(vHot,0.,1.));
      gl_FragColor=vec4(c*(.12+.88*uPower),1.);
    }`,
  }));
  sculpture.frustumCulled = false; scene.add(sculpture);

  let morphT = 0, morphing = false, auto = false;
  function setShape(key) {
    const m = pu.uMorph.value;
    for (let i = 0; i < N; i++) {
      let t = clamp((m - rand[i*4] * DELAY) / (1 - DELAY), 0, 1); t = t * t * (3 - 2 * t);
      for (let k = 0; k < 3; k++) from[i*3+k] += (to[i*3+k] - from[i*3+k]) * t;
    }
    to.set(cloud(key)); aFrom.needsUpdate = aTo.needsUpdate = true;
    morphT = 0; pu.uMorph.value = 0; morphing = true;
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

  const st = { reveal: 0, revealTarget: 0, entered: false, about: 0, aboutTarget: 0, mx: 0, my: 0, cx: 0, cy: 0, pointer: false, spin: 0, kick: 0 };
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
  addEventListener('resize', resize); resize();

  function applyOffset() {
    const a = st.about, portrait = W < H;
    if (a < 0.001) camera.clearViewOffset();
    else camera.setViewOffset(W, H, portrait ? 0 : W * 0.22 * a, portrait ? H * 0.2 * a : 0, W, H);
  }

  const clock = { last: performance.now(), t: 0 }; let slow = 0, frames = 0;
  function frame(now) {
    const raw = (now - clock.last) / 1000; clock.last = now;
    const dt = Math.min(raw, 0.05); clock.t += dt; u.uTime.value = clock.t;
    if (document.visibilityState === 'visible' && raw < 0.3 && ++frames > 90) {
      slow = lerp(slow, raw, 0.04);
      if (slow > 0.027 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.82); slow = 0; frames = 0; resize(); }
    }

    st.reveal = st.entered ? Math.min(1, st.reveal + dt * 0.5) : damp(st.reveal, st.revealTarget, 6, dt);
    st.about = damp(st.about, st.aboutTarget, 2.6, dt); if (Math.abs(st.about - st.aboutTarget) < 0.0005) st.about = st.aboutTarget;
    st.kick = damp(st.kick, 0, 2.5, dt);
    st.cx = damp(st.cx, st.mx, 2.5, dt); st.cy = damp(st.cy, st.my, 2.5, dt);
    u.uReveal.value = st.reveal;
    u.uDim.value = 1 - st.about * 0.93;
    u.uPower.value = damp(u.uPower.value, st.entered ? 1 : st.reveal * 0.6, 2.2, dt);

    if (morphing) { morphT += dt / (reduced ? 0.4 : 1.9); pu.uMorph.value = Math.min(1, morphT); if (morphT >= 1) morphing = false; }
    else if (!st.entered) pu.uMorph.value = st.reveal * 0.62;
    else if (!auto) { const v = pu.uMorph.value + dt / 1.9; pu.uMorph.value = Math.min(1, v); if (v >= 1) auto = true; }

    st.spin += dt * ((reduced ? 0.03 : 0.16) + st.kick * 2.2);
    pu.uSpin.value = st.spin; pu.uTilt.value = lerp(0.10, 0.50, st.about); pu.uGrow.value = lerp(1, 0.80, st.about);
    const rv = clamp((st.reveal - 0.25) / 0.75, 0, 1);
    rings.scale.setScalar(0.001 + rv); ringMat.opacity = tickMat.opacity = rv * (1 - st.about * 0.75);
    ringSet.forEach((g, i) => { g.rotation.z += dt * (0.05 + i * 0.03) * (i % 2 ? -1 : 1); g.rotation.y += dt * 0.03 * (i - 1); });
    grade.uniforms.uShift.value = st.kick * 0.05;

    const e = st.reveal * st.reveal * (3 - 2 * st.reveal), portrait = W < H, sway = reduced ? 0 : 1;
    const dist = lerp(15.5, portrait ? 13.4 : 11.2, e) - st.about * 1.6;
    const az = st.cx * 0.10 * sway + st.about * 0.35;
    camera.position.set(Math.sin(az) * dist, lerp(1.1, 2.45, e) + st.about * 1.4 - st.cy * 0.35 * sway, Math.cos(az) * dist);
    look.set(0, lerp(2.2, portrait ? 2.9 : 3.25, e), 0); camera.lookAt(look); applyOffset(); camera.updateMatrixWorld();

    if (st.pointer) { plane.normal.set(Math.sin(az), 0, Math.cos(az)); ray.setFromCamera({ x: st.mx, y: -st.my }, camera); if (ray.ray.intersectPlane(plane, hit)) pu.uMouse.value.lerp(hit, Math.min(1, dt * 8)); }
    pu.uPush.value = damp(pu.uPush.value, st.pointer && st.entered && !reduced ? 1 : 0, 3, dt);

    composer.render(dt);
    api.onFrame?.();
    requestAnimationFrame(frame);
  }

  const api = {
    onFrame: null,
    start: () => requestAnimationFrame((t) => { clock.last = t; frame(t); }),
    setHold: (v) => { st.revealTarget = v * 0.6; },
    enter: () => { st.entered = true; },
    setProject: (key) => { setShape(key); st.kick = 1; },
    setAbout: (on) => { st.aboutTarget = on ? 1 : 0; },
    setPointer: (x, y, active) => { st.mx = (x / W) * 2 - 1; st.my = (y / H) * 2 - 1; st.pointer = active; },
    anchor: () => { anchor.set(0.75, 0.95, 0.9).add(CENTER).project(camera); return { x: (anchor.x * .5 + .5) * W, y: (-anchor.y * .5 + .5) * H }; },
  };
  return api;
}
