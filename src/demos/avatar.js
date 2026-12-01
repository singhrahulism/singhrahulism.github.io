const HAIR = ['#2a2423', '#ffffff', '#77311d', '#fc909f', '#d2eff3', '#506af4', '#f48150'];
export const choices = [
  { key: 'hairStyle', label: 'Hair', values: [['normal', 'Normal'], ['thick', 'Thick'], ['mohawk', 'Mohawk'], ['womanLong', 'Long'], ['womanShort', 'Short']] },
  { key: 'hatStyle', label: 'Hat', values: [['none', 'None'], ['beanie', 'Beanie'], ['turban', 'Turban']] },
  { key: 'hairColor', label: 'Color', swatches: HAIR },
  { key: 'hatColor', label: 'Color', swatches: HAIR },
  { key: 'faceColor', label: 'Skin', swatches: ['#f9c9b6', '#e0a98a', '#c98b6b', '#ac6651', '#7a4534'] },
  { key: 'eyeStyle', label: 'Eyes', values: [['circle', 'Circle'], ['oval', 'Oval'], ['smile', 'Smile']] },
  { key: 'glassesStyle', label: 'Glasses', values: [['none', 'None'], ['round', 'Round'], ['square', 'Square']] },
  { key: 'noseStyle', label: 'Nose', values: [['short', 'Short'], ['long', 'Long'], ['round', 'Round']] },
  { key: 'earSize', label: 'Ears', values: [['small', 'Small'], ['big', 'Big']] },
  { key: 'shirtStyle', label: 'Shirt', values: [['hoody', 'Hoody'], ['short', 'Tee'], ['polo', 'Polo']] },
  { key: 'shirtColor', label: 'Color', swatches: ['#9287ff', '#6bd9e9', '#fc909f', '#f4d150', '#77311d', '#cb3837'] },
];
export const firstAvatar = { hairStyle: 'thick', hatStyle: 'none', hairColor: '#2a2423', hatColor: '#506af4', faceColor: '#c98b6b', eyeStyle: 'circle', glassesStyle: 'square', noseStyle: 'short', earSize: 'small', shirtStyle: 'hoody', shirtColor: '#cb3837' };
export function shuffleAvatar() {
  const pick = (a) => a[(Math.random() * a.length) | 0], out = {};
  for (const c of choices) out[c.key] = c.swatches ? pick(c.swatches) : pick(c.values)[0];
  if (Math.random() < 0.6) out.hatStyle = 'none';
  if (Math.random() < 0.45) out.glassesStyle = 'none';
  return out;
}
const SEED = {
  sex: ['man', 'woman'], skin: ['#F9C9B6', '#AC6651'], ears: ['small', 'big'], hair: ['#000', '#fff', '#77311D', '#FC909F', '#D2EFF3', '#506AF4', '#F48150'],
  man: ['normal', 'thick', 'mohawk'], woman: ['normal', 'womanLong', 'womanShort'], hat: ['beanie', 'turban', 'none'], eyes: ['circle', 'oval', 'smile'],
  glasses: ['round', 'square', 'none'], nose: ['short', 'long', 'round'], shirt: ['hoody', 'short', 'polo'], cloth: ['#9287FF', '#6BD9E9', '#FC909F', '#F4D150', '#77311D'],
};
const hash = (text) => { let h = 0; for (let i = 0; i < text.length; i++) { h = ((h << 5) - h) + text.charCodeAt(i); h |= 0; } return Math.abs(h); };
export function seedConfig(text) {
  const code = hash(text), pick = (list, { avoid = [], usually = [] } = {}) => { const all = usually.flatMap((v) => new Array(15).fill(v)).concat(list.filter((v) => !avoid.includes(v))); return all[code % all.length]; };
  const man = pick(SEED.sex) === 'man', faceColor = pick(SEED.skin), hatStyle = pick(SEED.hat, { usually: ['none'] }), hatColor = pick(SEED.hair);
  const hairColor = pick(SEED.hair, man ? { usually: ['#000'] } : { avoid: faceColor === SEED.skin[1] ? ['#77311D'] : [] });
  return {
    hairStyle: man ? pick(SEED.man, { usually: ['normal', 'thick'] }) : pick(SEED.woman), hatStyle, hairColor, hatColor, faceColor, eyeStyle: pick(SEED.eyes), glassesStyle: pick(SEED.glasses, { usually: ['none'] }),
    noseStyle: pick(SEED.nose), earSize: pick(SEED.ears), shirtStyle: pick(SEED.shirt), shirtColor: pick(SEED.cloth, { avoid: [hatStyle === 'none' ? hairColor : hatColor] }),
  };
}
const PAINT = { '#000': '#2a2423', '#fff': '#ffffff' };
export const seedAvatar = (text) => Object.fromEntries(Object.entries(seedConfig(text)).map(([k, v]) => [k, PAINT[v] || v.toLowerCase().replace(/^woman(.)/, (m, c) => `woman${c.toUpperCase()}`)]));
export const seedCode = (text) => `import Avatar from 'rn-svg-avatar'\n\nexport const MyAvatar = () => (\n  <Avatar\n    size={160}\n    shape="circle"\n    config={${JSON.stringify(text)}}\n  />\n)\n`;
export const installLine = 'npm i rn-svg-avatar react-native-svg chroma-js';
export function avatarCode(a) {
  const all = { ...a, mouthStyle: 'peace', eyeBrowStyle: 'up', bgColor: '#d2eff3' };
  const order = ['faceColor', 'hairStyle', 'hairColor', 'hatStyle', 'hatColor', 'eyeStyle', 'eyeBrowStyle', 'glassesStyle', 'noseStyle', 'mouthStyle', 'earSize', 'shirtStyle', 'shirtColor', 'bgColor'];
  return `import Avatar from 'rn-svg-avatar'\n\nexport const MyAvatar = () => (\n  <Avatar\n    size={160}\n    shape="circle"\n    config={{\n${order.map((k) => `      ${k}: '${all[k]}',`).join('\n')}\n    }}\n  />\n)\n`;
}

const TAU = Math.PI * 2, CY = 0.95, RX = 0.78, RY = 0.92, RZ = 0.8;
const rgb = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const shade = (c, k) => c.map((v) => v * k);
const front = (x, y, out = 1) => { const q = 1 - (x / RX) ** 2 - ((y - CY) / RY) ** 2; return RZ * Math.sqrt(Math.max(0.02, q)) * out; };

export function buildAvatar(n, a) {
  const pos = new Float32Array(n * 3), col = new Uint8Array(n * 4);
  const skin = rgb(a.faceColor), hair = rgb(a.hairColor), hat = rgb(a.hatColor), shirt = rgb(a.shirtColor), dark = [0.012, 0.01, 0.012], white = [0.9, 0.9, 0.9];
  let at = 0, seed = 1;
  const R = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const S = () => R() * 2 - 1;
  function group(id, share, fn) {
    seed = id * 7919;
    const end = Math.min(n, at + Math.floor(n * share));
    for (; at < end; at++) {
      const [x, y, z, c] = fn();
      pos[at*3] = x; pos[at*3+1] = y; pos[at*3+2] = z;
      col[at*4] = Math.min(1, c[0]) ** 0.5 * 255; col[at*4+1] = Math.min(1, c[1]) ** 0.5 * 255; col[at*4+2] = Math.min(1, c[2]) ** 0.5 * 255; col[at*4+3] = 255;
    }
  }
  const ball = (k = 1, ky = k) => { const t = R() * TAU, y = S(), q = Math.sqrt(1 - y * y); return [Math.cos(t) * q * RX * k, CY + y * RY * ky, Math.sin(t) * q * RZ * k]; };
  const blob = (cx, cy, cz, rx, ry, rz, c) => { const t = R() * TAU, y = S(), q = Math.sqrt(1 - y * y); return [cx + Math.cos(t) * q * rx, cy + y * ry, cz + Math.sin(t) * q * rz, c]; };
  const side = () => (R() < 0.5 ? -1 : 1);
  const until = (make, ok) => { let p; for (let k = 0; k < 60; k++) { p = make(); if (ok(p)) break; } return p; };

  group(2, 0.03, () => { const s = side(), k = a.earSize === 'big' ? 1.5 : 1; return blob(s * (0.8 + 0.03 * k), 0.92, 0.02, 0.09 * k, 0.15 * k, 0.1 * k, shade(skin, 0.92)); });
  group(3, 0.035, () => { const t = R() * TAU; return [Math.cos(t) * 0.33, -0.3 + R() * 0.55, Math.sin(t) * 0.33, shade(skin, 0.78)]; });

  group(4, 0.29, () => {
    const t = R() * TAU, y = R(), q = Math.sqrt(1 - y * y), w = 1.5, z = Math.sin(t) * q * 0.84, x = Math.cos(t) * q * w, yy = y * 1.28 - 1.42;
    const seam = a.shirtStyle === 'short' && Math.abs(Math.abs(x) - 0.98 - yy * -0.08) < 0.025, pocket = a.shirtStyle === 'hoody' && z > 0.3 && Math.abs(x) < 0.5 && Math.abs(yy + 1.02 + Math.abs(x) * 0.1) < 0.03;
    return [x, yy, z, shade(shirt, seam || pocket ? 0.45 : 1)];
  });
  group(5, 0.075, () => {
    const t = R() * TAU, u = R() * TAU;
    if (a.shirtStyle === 'hoody') {
      if (R() < 0.12) { const s = side(), y = -0.28 - R() * 0.5; return [s * 0.2 + S() * 0.018, y, 0.64 + (-0.28 - y) * 0.22 + S() * 0.02, white]; }
      const r = 0.15 + 0.05 * Math.max(0, -Math.sin(t)); return [Math.cos(t) * (0.5 + r * Math.cos(u)), -0.16 + r * Math.sin(u) + 0.1 * -Math.sin(t), Math.sin(t) * (0.44 + r * Math.cos(u)), shade(shirt, 0.82)];
    }
    if (a.shirtStyle === 'polo') {
      const pick = R();
      if (pick < 0.07) { const k = Math.floor(R() * 2); return blob(0, -0.4 - k * 0.2, 0.7 + k * 0.07, 0.035, 0.035, 0.03, white); }
      if (pick < 0.26) { const y = -0.25 - R() * 0.48; return [S() * 0.09, y, 0.63 + (-0.25 - y) * 0.28, shade(shirt, 0.6)]; }
      const s = side(), k = R(), w = R(); return pick < 0.62 ? [s * (0.06 + k * 0.4), -0.06 - w * 0.26 * (1 - k * 0.35) - k * -0.04, 0.56 - k * 0.22 + w * 0.1, shade(shirt, 1.35)] : [Math.cos(t) * 0.44, -0.12 + S() * 0.09, Math.sin(t) * 0.42, shade(shirt, 1.25)];
    }
    return [Math.cos(t) * (0.45 + 0.05 * Math.cos(u)), -0.16 + 0.05 * Math.sin(u) - 0.08 * Math.max(0, Math.sin(t)), Math.sin(t) * (0.45 + 0.05 * Math.cos(u)), shade(shirt, 0.55)];
  });

  group(6, 0.22, () => {
    if (a.hatStyle === 'beanie') {
      const p = R();
      if (p < 0.1) return blob(0, 1.98, 0, 0.19, 0.19, 0.19, shade(hat, 1.3));
      if (p < 0.42) { const t = R() * TAU, u = R() * TAU, rib = Math.sin(t * 34) > 0 ? 1 : 0.6; return [Math.cos(t) * (0.79 + 0.07 * Math.cos(u)), 1.34 + 0.13 * Math.sin(u), Math.sin(t) * (0.81 + 0.07 * Math.cos(u)), shade(hat, 0.75 * rib)]; }
      const q = until(() => ball(1.09, 1.04), (v) => v[1] > 1.38); return [...q, hat];
    }
    if (a.hatStyle === 'turban') {
      const q = until(() => { const b = ball(1.2, 1.1), f = Math.max(0, b[2]); return [b[0], b[1] + 0.03, b[2], f]; }, (v) => v[1] > 1.18 + Math.abs(v[0]) * -0.2 + 0.1);
      const wave = Math.sin((q[1] + Math.abs(q[0]) * 0.75) * 34); return [q[0] * (1 + wave * 0.012), q[1], q[2] * (1 + wave * 0.012), shade(hat, wave > -0.35 ? 1 : 0.35)];
    }
    const s = a.hairStyle, cap = (k, ky, line, back) => until(() => ball(k, ky), (v) => v[1] > (v[2] > 0.1 ? line + (v[0] ** 2) * -0.25 : back));
    const tone = (p) => [p[0], p[1], p[2], shade(hair, 0.75 + 0.45 * Math.abs(Math.sin(p[0] * 21 + p[2] * 9)))];
    if (s === 'mohawk') {
      if (R() < 0.3) { const p = cap(1.02, 1.02, 1.42, 1.0); return [p[0], p[1], p[2], shade(hair, 0.45)]; }
      const t = -0.15 + R() * 2.7, k = R(), h = 0.95 + k * (0.44 + 0.08 * Math.sin(t * 16)); return tone([S() * 0.17 * (1.15 - k * 0.6), CY + Math.sin(t * 0.93 + 0.55) * RY * h, Math.cos(t * 0.93 + 0.55) * RZ * h]);
    }
    if (s === 'thick') { const p = cap(1.1, 1.1, 1.4, 0.72), b = 1 + 0.05 * Math.sin(p[0] * 13) * Math.sin(p[2] * 11 + p[1] * 7) + Math.max(0, p[2]) * 0.1; return tone([p[0] * b, CY + (p[1] - CY) * (b + 0.1), p[2] * b]); }
    if (s === 'womanLong') {
      if (R() < 0.45) return tone(cap(1.09, 1.07, 1.36, 0.7));
      const t = R() * 4.3 - 0.58 - Math.PI, k = R(), w = 1.06 + 0.18 * k; return tone([Math.cos(t) * RX * w, 1.15 - k * 1.5, Math.sin(t) * RZ * (1.02 + 0.1 * k) + Math.max(0, Math.sin(t)) * 0.1]);
    }
    if (s === 'womanShort') {
      if (R() < 0.5) return tone(cap(1.1, 1.08, 1.34, 0.7));
      const t = R() * 4.1 - 0.48 - Math.PI, k = R(); return tone([Math.cos(t) * RX * (1.08 + 0.16 * Math.sin(k * 3)), 1.2 - k * 0.8, Math.sin(t) * RZ * (1.06 + 0.1 * Math.sin(k * 3))]);
    }
    return tone(cap(1.05, 1.05, 1.42, 0.78));
  });

  group(7, 0.026, () => {
    const s = side(), cx = s * 0.27, cy = 1.0;
    if (a.eyeStyle === 'smile') { const t = R() * Math.PI, x = cx + Math.cos(t) * 0.12 + S() * 0.018, y = cy - 0.03 + Math.sin(t) * 0.1 + S() * 0.018; return [x, y, front(x, y, 1.05), dark]; }
    const t = R() * TAU, r = Math.sqrt(R()), w = a.eyeStyle === 'oval' ? 0.07 : 0.105, h = a.eyeStyle === 'oval' ? 0.135 : 0.105, x = cx + Math.cos(t) * r * w, y = cy + Math.sin(t) * r * h;
    const shine = Math.hypot(x - cx - 0.032, y - cy - 0.04) < 0.032; return [x, y, front(x, y, shine ? 1.1 : 1.05), shine ? white : dark];
  });
  group(8, 0.013, () => { const s = side(), u = S(), x = s * 0.28 + u * 0.15 + S() * 0.01, y = 1.235 + (1 - u * u) * 0.045 + S() * 0.02; return [x, y, front(x, y, 1.05), shade(hair, 0.6)]; });
  group(9, 0.02, () => {
    if (a.noseStyle === 'round') return blob(0, 0.8, 0.84, 0.12, 0.11, 0.12, shade(skin, 0.8));
    const tall = a.noseStyle === 'long' ? 0.3 : 0.16, k = R(), w = 0.035 + 0.06 * k; return [S() * w, 0.74 + tall * (1 - k), 0.79 + 0.13 * k + S() * 0.015, shade(skin, 0.72)];
  });
  group(10, 0.013, () => { const t = Math.PI * (1.12 + R() * 0.76), x = Math.cos(t) * 0.24 + S() * 0.014, y = 0.6 + Math.sin(t) * 0.14 + S() * 0.016; return [x, y, front(x, y, 1.05), [0.16, 0.02, 0.02]]; });
  group(11, 0.04, () => {
    if (a.glassesStyle === 'none') { const p = ball(); return [...p, skin]; }
    const q = R(), th = 0.016;
    if (q < 0.07) return [S() * 0.07, 1.04 + S() * th, 0.93, dark.map((v) => v + 0.02)];
    if (q < 0.2) { const s = side(), k = R(); return [s * (0.52 + k * 0.27), 1.04 + S() * th, 0.86 - k * 0.8, dark.map((v) => v + 0.02)]; }
    const s = side(), t = R() * TAU; let x, y;
    if (a.glassesStyle === 'round') { x = Math.cos(t) * 0.225; y = Math.sin(t) * 0.225; } else { const c = Math.cos(t), d = Math.sin(t), m = (Math.abs(c) ** 6 + Math.abs(d) ** 6) ** (1 / 6); x = (c / m) * 0.23; y = (d / m) * 0.18; }
    return [s * 0.29 + x * (1 + S() * 0.06), 1.0 + y * (1 + S() * 0.06), 0.92 - Math.abs(s * 0.29 + x) ** 2 * 0.28, dark.map((v) => v + 0.02)];
  });
  group(1, 1, () => {
    const p = until(() => ball(), (v) => v[2] > -0.2 || v[1] < 1.2), x = Math.abs(p[0]), blush = p[2] > 0.2 ? Math.max(0, 1 - Math.hypot(x - 0.42, p[1] - 0.72) / 0.17) : 0;
    const hatOn = a.hatStyle !== 'none', long = !hatOn && a.hairStyle.startsWith('woman'), line = hatOn ? 1.34 : (a.hairStyle === 'mohawk' || a.hairStyle === 'normal' ? 1.44 : 1.39) - x * x * 0.25;
    if (p[1] > (p[2] > 0.1 ? line : hatOn ? 1.34 : a.hairStyle === 'mohawk' ? 1.0 : long ? 0.6 : 0.76)) return [p[0], p[1], p[2], shade(hatOn ? hat : hair, a.hairStyle === 'mohawk' && !hatOn ? 0.45 : 0.75)];
    return [p[0], p[1], p[2], [skin[0], skin[1] * (1 - blush * 0.32), skin[2] * (1 - blush * 0.32)]];
  });
  return { pos, col };
}
