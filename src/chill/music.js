import { tracks } from './tracks.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12), pick = (list) => list[(Math.random() * list.length) | 0];
const SCALES = { spring: [74, 76, 78, 81, 83, 86], summer: [69, 71, 74, 76, 78, 81], autumn: [66, 69, 71, 74, 76, 78], winter: [78, 81, 83, 86, 88, 90] };

export function createMusic({ ctx, out, room, noise }, mood, onTrack) {
  const node = (gain, ...to) => { const g = ctx.createGain(); g.gain.value = gain; to.forEach((t) => g.connect(t)); return g; };
  const filter = (type, freq, to, q = 0.7) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; f.connect(to); return f; };
  const glide = (param, v, time) => param.setTargetAtTime(v, ctx.currentTime, time);
  const lfo = (freq, depth, param) => { const o = ctx.createOscillator(); o.frequency.value = freq; o.connect(node(depth, param)); o.start(); };
  const loop = (to) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(0, Math.random() * 2); };

  const all = node(0, out), hall = node(0, room), lead = node(0.5, all, hall);
  const deck = node(0, out), tape = filter('lowpass', 16000, deck), audio = new Audio(); audio.preload = 'auto';
  ctx.createMediaElementSource(audio).connect(tape);

  const wind = node(0, all), windTone = filter('bandpass', 420, wind, 0.6); loop(windTone); lfo(0.11, 190, windTone.frequency);
  const lap = node(0, all), lapGain = node(0.6, lap); loop(filter('lowpass', 520, lapGain)); lfo(0.23, 0.4, lapGain.gain);
  const rain = node(0, all); loop(filter('highpass', 900, filter('lowpass', 6500, rain))); loop(filter('lowpass', 260, node(0.7, rain)));

  const ended = (src, ...nodes) => { src.onended = () => nodes.forEach((n) => n.disconnect()); };
  function voice(type, freq, t, peak, attack, hold, release, to, detune = 0) {
    const o = ctx.createOscillator(), g = node(0, to); o.type = type; o.frequency.value = freq; o.detune.value = detune; o.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.setTargetAtTime(peak * 0.55, t + attack, hold * 0.4 + 0.05); g.gain.setTargetAtTime(0.0001, t + attack + hold, release / 4);
    o.start(t); o.stop(t + attack + hold + release * 1.4); ended(o, g);
  }
  function hiss(t, gain, type, freq, length, to, attack = 0.002) {
    const s = ctx.createBufferSource(), g = node(0, to), f = filter(type, freq, g); s.buffer = noise; s.connect(f);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + length); s.start(t, Math.random() * 2, length + 0.05); ended(s, g, f);
  }
  const pluck = (m, t, vel, to = lead) => { voice('sine', hz(m), t, vel, 0.008, 0.18, 1.5, to); voice('triangle', hz(m), t, vel * 0.22, 0.008, 0.05, 0.5, to, 4); voice('sine', hz(m) * 3, t, vel * 0.07, 0.004, 0.02, 0.2, to); };

  let at = 0, loaded = -1, misses = 0, timer = 0, beat = 0, playing = false;
  function chirp(t) { const f = 2300 + Math.random() * 1300, n = 2 + ((Math.random() * 4) | 0); for (let i = 0; i < n; i++) { const at = t + i * 0.13, o = ctx.createOscillator(), g = node(0, all, hall); o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * pick([0.8, 1.25]), at + 0.08); o.connect(g); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.016, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11); o.start(at); o.stop(at + 0.12); ended(o, g); } }
  function nature() {
    if (ctx.state !== 'running') return;
    const { season, night, rain: wet } = mood, t = ctx.currentTime + 0.05; if (wet) return;
    if (!night && season !== 'winter') for (let i = season === 'autumn' ? 1 : 2; i--;) if (Math.random() < 0.6) chirp(t + Math.random() * 3);
    if (night && season !== 'winter') for (let k = 0; k < (season === 'summer' ? 4 : 2); k++) for (let i = 0; i < 4; i++) voice('sine', 4250 + k * 60, t + k * 0.85 + i * 0.06, 0.005, 0.01, 0.015, 0.04, all);
    if (season === 'winter' && Math.random() < 0.3) pluck(pick([93, 95, 98]), t + Math.random() * 3, 0.03);
  }
  function roll() {
    if (!tracks.length || !playing || ctx.state !== 'running') return;
    if (loaded !== at) { loaded = at; audio.src = tracks[at].url; onTrack(tracks[at].title); }
    audio.play().catch(() => {});
  }
  function skip(by) { if (!tracks.length) return; at = (at + by + tracks.length) % tracks.length; if (loaded === at) audio.currentTime = 0; roll(); }
  audio.addEventListener('playing', () => { misses = 0; });
  audio.addEventListener('ended', () => skip(1));
  audio.addEventListener('error', () => { if (++misses < tracks.length) skip(1); });
  ctx.addEventListener('statechange', () => { if (ctx.state === 'running') roll(); else audio.pause(); });
  addEventListener('pointerup', () => { if (audio.paused) roll(); });

  const api = {
    start() { if (playing) return; playing = true; clearTimeout(timer); glide(all.gain, 0.95, 0.9); glide(hall.gain, 0.5, 0.5); glide(deck.gain, 0.8, 0.9); api.mood(); roll(); clearInterval(beat); beat = setInterval(nature, 3500); },
    stop() { if (!playing) return; playing = false; clearInterval(beat); for (const g of [all, hall, deck]) glide(g.gain, 0, 0.25); timer = setTimeout(() => audio.pause(), 1200); },
    skip,
    mood() {
      const { season, night, rain: wet } = mood;
      glide(wind.gain, { spring: 0.035, summer: 0.03, autumn: 0.06, winter: 0.085 }[season], 1.5); glide(lap.gain, season === 'winter' ? 0.03 : 0.075, 1.5);
      glide(rain.gain, wet ? 0.075 : 0, 1.2); glide(tape.frequency, wet ? 6500 : 16000, 1.5);
    },
    sound(kind) {
      if (!playing || ctx.state !== 'running') return;
      const t = ctx.currentTime + 0.01, scale = SCALES[mood.season];
      if (kind === 'water') { pluck(pick(scale), t, 0.12); hiss(t, 0.05, 'bandpass', 900, 0.4, all, 0.03); }
      if (kind === 'splash') hiss(t, 0.035, 'bandpass', 1400, 0.35, all, 0.02);
      if (kind === 'tree') { for (let i = 0; i < 6; i++) hiss(t + i * 0.09, 0.05, 'bandpass', 2600 + i * 150, 0.22, all, 0.04); pluck(scale[1], t, 0.06); }
      if (kind === 'sky') [0, 2, 3, 5].forEach((n, i) => pluck(scale[n] + 12, t + i * 0.07, 0.055));
      if (kind === 'swing') { [0, 0.34].forEach((d, i) => { const o = ctx.createOscillator(), g = node(0, all, hall); o.type = 'triangle'; o.frequency.setValueAtTime(330 + i * 30, t + d); o.frequency.linearRampToValueAtTime(390 + i * 20, t + d + 0.1); o.frequency.linearRampToValueAtTime(290, t + d + 0.26); lfoInto(o, t + d); o.connect(g); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.07, t + d + 0.05); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.28); o.start(t + d); o.stop(t + d + 0.3); ended(o, g); }); }
    },
  };
  function lfoInto(o, t) { const l = ctx.createOscillator(), g = node(22, o.frequency); l.frequency.value = 24; l.connect(g); l.start(t); l.stop(t + 0.3); ended(l, g); }
  return api;
}
