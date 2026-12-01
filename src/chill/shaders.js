export const VERT = `#version 300 es
in vec2 at; out vec2 uv;
void main() { uv = at * .5 + .5; gl_Position = vec4(at, 0., 1.); }`;

export const LAND = `#version 300 es
precision highp float;
out vec4 color;
uniform sampler2D uTree, uLife;
uniform vec2 uGrid, uOrigin, uOrb;
uniform float uScale, uTime, uNight, uRain, uLeaf, uSnow, uLitter, uWind, uGlow;
uniform vec4 uYear;
uniform vec3 uLamps[3], uRings[8];

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }
vec3 year(vec3 a, vec3 b, vec3 c, vec3 d) { return a * uYear.x + b * uYear.y + c * uYear.z + d * uYear.w; }
#define RGB(h) (vec3((h >> 16) & 255, (h >> 8) & 255, h & 255) / 255.)
const vec3 DUSK = vec3(.27, .34, .58);

vec3 skyLow() { return mix(mix(year(RGB(0xe6b9bf), RGB(0x9fd0d4), RGB(0xe8b777), RGB(0xa9b6cc)), RGB(0x22345f), uNight), RGB(0x8c99a6) * mix(1., .3, uNight), uRain * .75); }
vec3 sky(vec2 p, bool mirror) {
  vec3 high = mix(mix(year(RGB(0x5f93c4), RGB(0x2372b4), RGB(0x3f6a8c), RGB(0x6079a3)), RGB(0x050a1d), uNight), RGB(0x56636f) * mix(1., .2, uNight), uRain * .75);
  vec3 c = mix(skyLow(), high, smoothstep(0., 88., p.y));
  float cloud = smoothstep(.5 - .22 * uRain, .85, fbm(vec2(p.x * .018 + uTime * .006, p.y * .05)));
  c = mix(c, mix(year(RGB(0xf3d9de), RGB(0xd8ecee), RGB(0xf0cfa0), RGB(0xc3cde0)), RGB(0x2c3a60), uNight) * mix(1., .72, uRain), cloud * .55);
  float clear = 1. - uRain * .92, d = length(p - uOrb);
  vec3 warm = mix(year(RGB(0xfff0d8), RGB(0xfff6cf), RGB(0xffd79a), RGB(0xf4f6ff)), RGB(0xdfe6ff), uNight);
  c += warm * (exp(-d / mix(20., 13., uNight)) * .34 + exp(-d / 55.) * .07) * clear;
  if (!mirror) {
    float pits = smoothstep(.6, .82, noise((p - uOrb) * .42 + 9.)) * .3;
    c = mix(c, warm * mix(1., .84 - pits, uNight), smoothstep(10.5, 9.5, d) * clear);
    vec2 cell = floor(gl_FragCoord.xy);
    float star = step(.988, hash(cell)) * (.45 + .55 * sin(uTime * (1. + hash(cell + 3.) * 2.) + hash(cell + 9.) * 6.3));
    c += star * uNight * clear * (1. - cloud) * smoothstep(8., 40., p.y) * step(11., d) * .85;
  }
  return c;
}
float farRidge(float x) { return 11. + 27. * pow(fbm(vec2(x * .021 + 3.1, 1.)), 1.3) + 1.6 * noise(vec2(x * .3, 2.)); }
float nearRidge(float x) { return 3.5 + 9. * noise(vec2(x * .026 + 8., 5.)) + 2.6 * noise(vec2(x * .55, 9.)); }
vec3 backdrop(vec2 p, bool mirror) {
  vec3 c = sky(p, mirror), haze = skyLow(), lamp = mix(vec3(1.), DUSK * .8, uNight);
  float far = farRidge(p.x), near = nearRidge(p.x);
  if (p.y < far) {
    vec3 rock = mix(year(RGB(0x7b93ad), RGB(0x55809a), RGB(0x8c7f86), RGB(0x7d8fab)) * lamp, haze, .42 - p.y * .004);
    rock *= .9 + .22 * noise(p * vec2(.22, .3));
    float cap = smoothstep(-2., 2., p.y - (27. - 22. * uSnow) - 5. * noise(p * .25));
    c = mix(rock, vec3(.84, .88, .96) * mix(1., .4, uNight), cap * .7);
  }
  if (p.y < near) {
    vec3 wood = year(RGB(0x5d8a58), RGB(0x21543c), RGB(0xa65726), RGB(0x55627a)) * lamp;
    wood *= .7 + .6 * noise(p * vec2(.5, .6));
    wood = mix(wood, vec3(.74, .8, .92) * lamp, uSnow * .5 * step(.5, hash(floor(p))));
    c = mix(wood, haze, .16);
  }
  float mist = exp(-p.y * .22) * (.28 + .22 * uRain);
  return mix(c, haze, mist);
}
float shore(float x) { return -24. - 2.2 * sin(x * .035 + .6) - 1.4 * sin(x * .09); }

vec3 water(vec2 p) {
  float deep = -p.y / 26.;
  float wave = noise(vec2(p.x * .16 - uTime * .25, p.y * 1.5 + uTime * .7)) - .5, ring = 0.;
  for (int i = 0; i < 8; i++) {
    float age = uTime - uRings[i].z; if (age < 0. || age > 3.5) continue;
    float d = length((p - uRings[i].xy) * vec2(1., 2.6));
    ring += (smoothstep(1.6, 0., abs(d - age * 9.)) + .6 * smoothstep(1.4, 0., abs(d - age * 9. + 4.))) * (1. - age / 3.5);
  }
  vec2 m = vec2(p.x + (wave + ring * .5) * (2. + 7. * deep), -p.y * 1.5 + wave * 5.);
  vec3 tint = year(RGB(0x4a93ad), RGB(0x14799c), RGB(0x2a6a82), RGB(0x4d6688)) * mix(vec3(1.), DUSK * .75, uNight);
  vec3 c = mix(backdrop(max(m, vec2(-999., .1)), true), tint, .34 + .3 * deep);
  c *= .86 + .3 * wave + .12 * noise(vec2(p.x * .5 + uTime * .4, p.y * 2.));
  vec2 cell = floor(gl_FragCoord.xy);
  float path = exp(-pow((p.x - uOrb.x) / (4. + 9. * deep), 2.)), beat = floor(uTime * 5. + hash(cell) * 9.);
  float glint = step(.84 - .22 * path, hash(cell + beat * 1.7)) * path * (1. - uRain);
  c += glint * mix(vec3(1., .97, .84), vec3(.72, .8, 1.), uNight) * .8;
  c += step(.9955, hash(cell + beat * 3.1)) * .4 * (1. - uRain) * mix(1., .4, uNight);
  c += step(.985, hash(cell + floor(uTime * 9.) * 2.3)) * .35 * uRain * mix(1., .45, uNight);
  c += ring * mix(vec3(.5), vec3(.26, .32, .5), uNight);
  float edge = smoothstep(2.2, 0., p.y - shore(p.x));
  return mix(c, vec3(.9, .95, 1.) * mix(1., .4, uNight), edge * (.25 + .5 * uSnow) * step(.4, noise(vec2(p.x * .5 + uTime * .2, uTime * .5))));
}
vec3 grass(vec2 p, vec2 cell, float bank) {
  float low = bank - p.y, tuft = noise(vec2(p.x * .9 + uWind * .5, p.y * .28)) * .55 + hash(cell) * .3;
  vec3 dark = year(RGB(0x2b5a2c), RGB(0x1d4817), RGB(0x644816), RGB(0x66644f)), lit = year(RGB(0xa9d862), RGB(0xa3d044), RGB(0xe4b443), RGB(0xb0a888));
  float shade = smoothstep(1.25, .5, length((p - vec2(-36., -48.)) / vec2(78., 15.)) + (fbm(p * vec2(.07, .16) + vec2(uWind * .04, 0.)) - .5) * 1.5);
  shade *= .3 + .7 * uLeaf; shade *= 1. - .6 * uRain;
  vec3 c = mix(dark, lit, clamp(tuft + .22 - low * .004, 0., 1.)) * mix(1., .42, shade * .8);
  float bloom = step(.976, hash(cell + 31.)) * step(2., low);
  vec3 petal = hash(cell + 5.) > .5 ? vec3(1., .86, .93) : (hash(cell + 6.) > .5 ? vec3(1., .86, .35) : vec3(.83, .68, 1.));
  c = mix(c, petal, bloom * (uYear.x + uYear.y * .55) * mix(1., .55, shade));
  float fallen = step(1. - uLitter * .34 * (.35 + fbm(p * .07 + 2.)), hash(cell + 12.)) * smoothstep(0., 5., low);
  vec3 leaf = mix(RGB(0xffd0de), mix(RGB(0xc2431a), RGB(0xf2a53a), hash(cell + 2.)), clamp(uYear.z + uYear.w, 0., 1.));
  c = mix(c, leaf * mix(1., .6, shade), fallen * .9);
  float cover = smoothstep(.0, .22, uSnow * 1.25 - (fbm(p * vec2(.1, .22)) * .7 + hash(cell + 4.) * .3));
  return mix(c, mix(vec3(.5, .6, .8), vec3(.86, .9, .98), clamp(tuft + .22 - shade * .6, 0., 1.)), cover);
}
void main() {
  vec2 cell = floor(gl_FragCoord.xy), p = (gl_FragCoord.xy - uOrigin) / uScale;
  vec3 dim = mix(vec3(1.), DUSK, uNight) * mix(1., .74, uRain * (1. - uNight * .4)), glow = vec3(0.), c;
  for (int i = 0; i < 3; i++) { float d = length(p - uLamps[i].xy); glow += vec3(1., .58, .22) * (1.5 / (1. + d * d * .009)) * uLamps[i].z * uGlow; }
  float bank = shore(p.x) + (hash(vec2(cell.x, 2.)) - .4) * 2.2 * (1. - uSnow * .6);
  vec3 light = dim + glow * .8;
  if (p.y < bank) c = grass(p, cell, bank) * light;
  else if (p.y < 0.) c = water(p) + glow * vec3(.2, .12, .06);
  else c = backdrop(p, false) + glow * .05;

  vec2 one = 1. / uGrid, uv = (cell + .5) * one;
  vec4 t = texture(uTree, uv);
  if (t.r > 0.) {
    vec3 bark = mix(RGB(0x120b08), year(RGB(0x7a5640), RGB(0x6d4a31), RGB(0x744a2e), RGB(0x6a5a55)), t.r);
    float top = 1. - step(.01, texture(uTree, uv + vec2(0., one.y)).r);
    bark = mix(bark, vec3(.93, .96, 1.), top * uSnow * step(-30., p.y) * step(.25, hash(cell)));
    c = bark * light;
  }
  float gust = sin(p.x * .06 - uTime * 1.1) * .6 + sin(p.y * .13 + uTime * 1.7 + p.x * .2) * .5;
  vec4 f = texture(uTree, uv + vec2(floor(gust * (.6 + abs(uWind) * .5) + .5), floor(gust * .45 + .5)) * one);
  if (f.g > 0. && f.g <= uLeaf) {
    float l = clamp(f.b + (noise(p * .35 + vec2(-uTime * .55, uTime * .2)) - .5) * .5 + (hash(cell) - .5) * .22, 0., 1.);
    vec3 a = year(RGB(0x6a2c4b), RGB(0x10300f), RGB(0x58150b), RGB(0x4a3a30)), b = year(RGB(0xe283a8), RGB(0x4d8c24), RGB(0xd9531a), RGB(0x8a6a4a)), d = year(RGB(0xffdbe7), RGB(0xc8e552), RGB(0xffba4a), RGB(0xb8a080));
    c = mix(mix(a, b, smoothstep(0., .5, l)), d, smoothstep(.5, 1., l)) * light;
  }
  vec2 away = p - uOrb; float beam = smoothstep(.45, .8, noise(vec2(atan(away.y, away.x) * 7., uTime * .08))) * smoothstep(120., 20., length(away)) * step(away.y, 4.);
  c += beam * .1 * mix(vec3(1., .92, .72), vec3(.3, .38, .6), uNight) * (1. - uRain);
  c += glow * .06;
  vec4 life = texture(uLife, vec2(uv.x, 1. - uv.y));
  color = vec4(life.rgb + c * (1. - life.a), 1.);
}`;

export const BLUR = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color; uniform sampler2D uTex; uniform vec2 uStep; uniform float uCut;
void main() {
  vec3 s = vec3(0.); float k = 0.;
  for (int i = -4; i <= 4; i++) { float w = exp(-float(i * i) / 7.); vec3 c = texture(uTex, uv + uStep * float(i)).rgb; s += max(c - uCut, 0.) * w; k += w; }
  color = vec4(s / k, 1.);
}`;

export const DOTS = `#version 300 es
precision highp float;
out vec4 color; uniform sampler2D uLand, uBloom; uniform vec2 uGrid, uSize; uniform float uCell, uOpen, uHalo;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec2 g = gl_FragCoord.xy / uCell, cell = floor(g), uv = (cell + .5) / uGrid, mid = gl_FragCoord.xy / uSize - .5;
  vec3 c = texture(uLand, uv).rgb;
  float far = length((cell + .5) * uCell / uSize - .5) * 1.1, grown = smoothstep(0., .3, uOpen * 1.45 - far - hash(cell) * .25);
  float lum = dot(c, vec3(.3, .59, .11)), r = (.36 + .13 * sqrt(lum)) * grown, aa = 1. / uCell;
  float disc = smoothstep(r + aa, r - aa, length(g - cell - .5)) * step(.01, grown);
  vec3 o = c * (disc * 1.04 + .14 * grown) + texture(uBloom, g / uGrid).rgb * uHalo * grown;
  o *= 1. - smoothstep(.35, .85, length(mid)) * .5;
  color = vec4(o, 1.);
}`;
