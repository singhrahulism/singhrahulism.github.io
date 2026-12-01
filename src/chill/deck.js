import { musicVolume } from './saved.js';
import { createTube } from './tube.js';

const LEVEL = 0.5;

function createFile(ctx, out, on) {
  const audio = new Audio(), volume = ctx.createGain(), tape = ctx.createBiquadFilter(), meter = ctx.createAnalyser(), bins = new Uint8Array(128);
  audio.preload = 'metadata'; tape.type = 'lowpass'; tape.frequency.value = 16000; meter.fftSize = 256; meter.smoothingTimeConstant = 0.8;
  ctx.createMediaElementSource(audio).connect(tape); tape.connect(meter); tape.connect(volume); volume.connect(out);
  const glide = (param, v, time) => param.setTargetAtTime(v, ctx.currentTime, time);
  audio.addEventListener('playing', on.played); audio.addEventListener('ended', on.ended); audio.addEventListener('error', on.error);
  for (const e of ['play', 'pause', 'timeupdate', 'durationchange', 'seeked']) audio.addEventListener(e, on.change);
  return {
    load(url) { audio.src = url; }, play() { audio.play().catch(() => {}); }, pause() { audio.pause(); },
    get paused() { return audio.paused; }, get time() { return audio.currentTime; }, get length() { return Number.isFinite(audio.duration) ? audio.duration : 0; },
    seek(s) { audio.currentTime = s; }, volume(v) { glide(volume.gain, v * v * LEVEL, 0.05); }, muffle(on) { glide(tape.frequency, on ? 6500 : 16000, 1.5); },
    bars(n) {
      meter.getByteFrequencyData(bins);
      return Array.from({ length: n }, (_, i) => { const a = Math.floor(2 ** (i * 6 / n)), b = Math.max(a + 1, Math.floor(2 ** ((i + 1) * 6 / n))); let top = 0; for (let k = a; k < b; k++) top = Math.max(top, bins[k]); return top / 255; });
    },
  };
}

export function createDeck(ctx, out, tracks, host, onChange) {
  const fade = ctx.createGain(); fade.gain.value = 0; fade.connect(out);
  const glide = (v, time) => fade.gain.setTargetAtTime(v, ctx.currentTime, time);
  let loud = musicVolume.load(), at = 0, loaded = -1, misses = 0, live = false, held = false, timer = 0, beat = 0, file = null, tube = null, now = null;
  const ear = (own) => ({
    change: onChange,
    played() { if (now !== own()) return; misses = 0; delete tracks[at]?.bad; if (!live) return own().pause(); held = false; onChange(); },
    halted() { if (now === own() && live && ctx.state === 'running') held = true; },
    ended() { if (now === own()) skip(1); },
    error() { if (now !== own() || loaded !== at || !tracks[at]) return; tracks[at].bad = true; if (++misses < tracks.length) skip(1); else { loaded = -1; onChange(); } },
  });
  function engine(track) {
    const e = track.id ? (tube ??= createTube(host, ear(() => tube))) : (file ??= createFile(ctx, fade, ear(() => file)));
    e.volume(loud); return e;
  }
  function roll() {
    if (!tracks.length || !live || held || ctx.state !== 'running') return;
    if (loaded !== at) { const next = engine(tracks[at]); if (now && now !== next) now.pause(); now = next; loaded = at; now.load(tracks[at].id ?? tracks[at].url); }
    now.play(); onChange();
  }
  function skip(by) {
    if (!tracks.length) return;
    at = (at + by + tracks.length) % tracks.length;
    if (loaded === at) now.seek(0);
    held = false; roll(); onChange();
  }
  ctx.addEventListener('statechange', () => { if (ctx.state === 'running') roll(); else now?.pause(); });
  addEventListener('pointerup', () => { if (!now || (now.paused && misses < tracks.length)) roll(); });
  const deck = {
    get track() { return tracks[at]; }, get at() { return at; }, get paused() { return !now || now.paused; }, get failed() { return tracks.length > 0 && misses >= tracks.length; }, get title() { return loaded === at ? now?.title : ''; },
    get time() { return loaded === at ? now.time : 0; }, get length() { return loaded === at ? now.length : 0; },
    start() { live = true; clearTimeout(timer); clearInterval(beat); beat = setInterval(() => { if (now === tube) onChange(); }, 500); glide(1, 0.9); roll(); },
    stop() { live = false; clearInterval(beat); glide(0, 0.25); if (now === tube) now?.pause(); else timer = setTimeout(() => now?.pause(), 1200); },
    play() { held = false; if (misses) { misses = 0; loaded = -1; } roll(); },
    pause() { held = true; now?.pause(); onChange(); },
    seek(s) { if (deck.length) now.seek(Math.max(0, Math.min(deck.length - 0.5, s))); },
    skip,
    go(i) { if (!tracks[i]) return; at = i; held = false; misses = 0; if (tracks[i].bad) loaded = -1; roll(); onChange(); },
    remove(i) {
      tracks.splice(i, 1);
      if (i < at) at--; else if (i === at) { now?.pause(); at = tracks.length ? at % tracks.length : 0; }
      if (loaded === i) loaded = -1; else if (loaded > i) loaded--;
      misses = 0; roll(); onChange();
    },
    setVolume(v) { loud = v; now?.volume(v); },
    muffle(on) { file?.muffle(on); },
    bars: (n) => now?.bars?.(n) ?? new Array(n).fill(0),
  };
  return deck;
}
