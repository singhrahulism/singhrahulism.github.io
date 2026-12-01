const KEY = 'rs-sound';
const load = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
const save = (on) => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { return; } };
const NOTES = [220, 261.63, 293.66, 329.63, 392];

export function createSound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let on = load(), ctx = null, master, wet, noise, bed, bedTone, rise, riseTone, riseOscs, rub, rubTone, rubbed = 0, pendingSwell = 0, sleep = 0, wasLive = false, makeMusic = null, music = null;
  const st = { hold: 0, entered: false, about: false };

  const live = () => on && ctx && ctx.state === 'running';
  const glide = (param, value, time) => param.setTargetAtTime(value, ctx.currentTime, time);
  const node = (gain, ...to) => { const g = ctx.createGain(); g.gain.value = gain; to.forEach((t) => g.connect(t)); return g; };
  const osc = (type, freq, to, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = detune; o.connect(to); o.start(); return o; };
  const lowpass = (freq, to) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.connect(to); return f; };

  function build() {
    ctx = new Ctx();
    const limit = ctx.createDynamicsCompressor(); limit.connect(ctx.destination);
    master = node(0, limit);
    const rate = ctx.sampleRate;
    noise = ctx.createBuffer(1, rate * 3, rate);
    const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const hall = ctx.createBuffer(2, rate * 3, rate);
    for (let c = 0; c < 2; c++) { const d = hall.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
    const room = ctx.createConvolver(); room.buffer = hall; room.connect(master); wet = node(0.5, room);

    bed = node(0, master, wet); bedTone = lowpass(420, bed);
    [[55, 0.5], [110, 0.34], [164.8, 0.26], [220, 0.18]].forEach(([f, g], i) => { const v = node(g, bedTone); osc('triangle', f, v, -4); osc('triangle', f, v, 5 + i); });
    const air = ctx.createBufferSource(); air.buffer = noise; air.loop = true; air.connect(lowpass(300, node(0.1, bed))); air.start();
    osc('sine', 0.07, node(90, bedTone.frequency));

    rub = node(0, master, wet); rubTone = ctx.createBiquadFilter(); rubTone.type = 'bandpass'; rubTone.frequency.value = 300; rubTone.Q.value = 1.2; rubTone.connect(rub);
    const grit = ctx.createBufferSource(); grit.buffer = noise; grit.loop = true; grit.connect(rubTone); grit.start();

    rise = node(0, master, wet); riseTone = lowpass(200, rise);
    riseOscs = [osc('sawtooth', 73.4, riseTone, -7), osc('sawtooth', 73.4, riseTone, 7), osc('triangle', 146.8, riseTone)];
    ctx.onstatechange = () => { if (ctx.state === 'running') { mix(); if (performance.now() < pendingSwell) { pendingSwell = 0; swell(); } } };
  }
  function mix() {
    if (!live()) return;
    glide(master.gain, 0.8, 0.15);
    glide(bed.gain, makeMusic ? 0 : st.entered ? (st.about ? 0.07 : 0.1) : 0.075, 0.6);
    glide(bedTone.frequency, st.about ? 260 : 420, 0.8);
    if (makeMusic) { music ??= makeMusic({ ctx, out: master, room: wet, noise }); music.start(); }
    hold();
  }
  function hold() {
    if (!live()) return;
    const h = st.entered ? 0 : st.hold;
    glide(rise.gain, h * 0.1, st.entered ? 0.35 : 0.06);
    glide(riseTone.frequency, 180 + h * h * 1500, 0.08);
    if (!st.entered) riseOscs.forEach((o, i) => glide(o.frequency, (i === 2 ? 146.8 : 73.4) * 2 ** h, 0.08));
  }
  function tone(freq, gain, length, delay = 0) {
    const t = ctx.currentTime + delay, g = node(0, master, wet), o = osc('sine', freq, g), end = t + length;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.stop(end + 0.05); o.onended = () => g.disconnect();
  }
  function whoosh(gain, from, to, length) {
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = node(0, master, wet);
    s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.9; s.connect(f); f.connect(g);
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + length * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    s.start(t); s.stop(t + length + 0.05); s.onended = () => g.disconnect();
  }
  function swell() { whoosh(0.14, 1800, 160, 2.2); [110, 164.8, 220, 329.63].forEach((f, i) => tone(f, 0.075 - i * 0.012, 3.6, i * 0.07)); }

  function unlock() {
    if (!on || !Ctx) return;
    clearTimeout(sleep);
    if (!ctx) build();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    else mix();
  }
  const gestures = ['pointerdown', 'mousedown', 'touchstart', 'pointerup', 'mouseup', 'touchend', 'click', 'keydown', 'keyup'];
  gestures.forEach((g) => addEventListener(g, () => {
    if (g === 'pointerdown' || g === 'keydown') wasLive = !!live();
    if (!live()) unlock();
  }, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { if (!makeMusic) ctx.suspend(); } else if (on) ctx.resume().catch(() => {}); });

  const api = {
    get on() { return on; },
    start: unlock,
    toggle() {
      if (on && !wasLive) { unlock(); return on; }
      wasLive = false; on = !on; save(on);
      if (on) unlock();
      else if (ctx) { glide(master.gain, 0, 0.08); sleep = setTimeout(() => ctx.suspend(), 500); }
      return on;
    },
    hold(v) { if (v === st.hold) return; st.hold = v; hold(); },
    enter() { st.entered = true; mix(); if (live()) swell(); else pendingSwell = performance.now() + 2500; },
    chill(make) { makeMusic = make; if (!make) music?.stop(); mix(); },
    about(v) { st.about = v; mix(); },
    spin(v) {
      v = Math.min(1, v / 7); if (Math.abs(v - rubbed) < 0.01 || !live()) return;
      rubbed = v; glide(rub.gain, v < 0.03 ? 0 : v * 0.11, 0.08); glide(rubTone.frequency, 260 + v * 900, 0.08);
    },
    burst(i) {
      if (!live()) return;
      const f = NOTES[i % NOTES.length], t = ctx.currentTime, g = node(0, master, wet), o = osc('sine', 130, g);
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.35);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); o.stop(t + 0.65); o.onended = () => g.disconnect();
      whoosh(0.12, 2200, 320, 0.8);
      [2, 3, 4, 5].forEach((m, k) => tone(f * m, 0.028 - k * 0.004, 1.1, 0.03 + k * 0.06));
    },
    gather(i) { if (!live()) return; whoosh(0.07, 280, 1500, 1.1); tone(NOTES[i % NOTES.length], 0.06, 1.6, 0.55); },
    wave() { if (!live()) return; [293.66, 440].forEach((f, i) => tone(f, 0.05, 0.9, i * 0.12)); },
    meet() { if (!live()) return; [146.83, 220, 293.66, 369.99].forEach((f, i) => tone(f, 0.06 - i * 0.008, 2.6, i * 0.09)); },
    no() { if (!live()) return; tone(155.6, 0.09, 0.7); tone(146.8, 0.09, 0.9, 0.12); },
    tick(k) { if (live()) tone(NOTES[k % NOTES.length] * 2, 0.035, 0.5); },
    move(i) { if (!live()) return; whoosh(0.07, 260, 1300, 0.9); tone(NOTES[i % NOTES.length], 0.07, 1.8, 0.08); tone(NOTES[i % NOTES.length] * 1.5, 0.03, 1.6, 0.16); },
  };
  return api;
}
