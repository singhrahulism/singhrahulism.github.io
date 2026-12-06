import './chill.css';
import { $, $$, reduced } from '../dom.js';
import { createLand } from './land-gl.js';
import { createLife } from './life.js';
import { site } from '../me.js';
import { youtubeId } from './tube.js';
import { loadMine } from './saved.js';
import { createPlayer } from './player.js';
import { createMusic } from './music.js';
import { SEASONS } from './chill.js';

const LEAF = { spring: 0.94, summer: 1, autumn: 0.8, winter: 0 }, LITTER = { spring: 0.35, summer: 0, autumn: 1, winter: 0.5 }, STAY = 36, IDLE = 5000;
const toward = (v, to, most) => v + Math.max(-most, Math.min(most, to - v));

export function createCorner(nook, sound) {
  const hour = new Date().getHours(), month = new Date().getMonth(), canvas = $('canvas', nook), readout = $('[data-readout]', nook);
  const mood = { season: SEASONS[Math.floor(((month + 10) % 12) / 3)], night: hour < 6 || hour >= 18, rain: false };
  const m = { time: 0, year: SEASONS.map((s) => +(s === mood.season)), leaf: LEAF[mood.season], litter: LITTER[mood.season], snow: +(mood.season === 'winter'), night: +mood.night, rain: 0, wind: 0, glow: +mood.night, fireflies: 0, open: 0, season: mood.season };
  let music = null, drift = !reduced, stay = 0, raf = 0, last = 0, closing = null, ringAt = 0, idle = 0, down = null, shown = '', restart = null;
  const tracks = (site.tunes ?? []).map(([file, title, credit]) => ({ id: youtubeId(file), url: import.meta.env.BASE_URL + file, title, credit })).concat(loadMine()), player = createPlayer(nook, sound, tracks);
  const rings = new Float32Array(24).fill(-99);
  const ring = (x, y) => { rings.set([x, y, m.time], ringAt * 3); ringAt = (ringAt + 1) % 8; };
  const life = createLife({ splash: (x, y) => { ring(x, y); music?.sound('splash'); } }), land = createLand(canvas, life);

  function settle(dt) {
    if (reduced) dt = 99;
    const i = SEASONS.indexOf(mood.season), slow = dt / 5; m.season = mood.season;
    m.year = m.year.map((v, k) => toward(v, +(k === i), slow)); const sum = m.year.reduce((a, b) => a + b, 0); m.year = m.year.map((v) => v / sum);
    m.leaf = toward(m.leaf, LEAF[mood.season], dt / 7); m.litter = toward(m.litter, LITTER[mood.season], dt / 8); m.snow = toward(m.snow, +(mood.season === 'winter'), dt / 7);
    m.night = toward(m.night, +mood.night, dt / 3.5); m.rain = toward(m.rain, +mood.rain, dt / 3); m.glow = toward(m.glow, mood.night ? 1 : mood.rain ? 0.45 : 0, dt / 2.5);
    m.fireflies = toward(m.fireflies, +(mood.night && !mood.rain && mood.season !== 'winter'), dt / 4); m.wind *= Math.exp(-Math.min(dt, 1) * 1.2);
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 30) return;
    const dt = Math.min(0.06, (now - last) / 1000); last = now;
    m.open = reduced ? +!closing : toward(m.open, closing ? 0 : 1, dt / (closing ? 0.55 : 1.3));
    if (closing && m.open <= 0) return finish();
    settle(dt);
    if (!reduced) { m.time += dt; life.step(dt, m); if (drift && (stay += dt) > STAY) { stay = 0; change({ season: SEASONS[(SEASONS.indexOf(mood.season) + 1) % 4] }); } }
    land.draw(m, rings, life.draw(m));
    player.draw(reduced);
    const deg = (life.angle * 180) / Math.PI, text = `${mood.season} · ${mood.rain ? 'rain' : mood.night ? 'night' : 'day'} · swing ${deg < 0 ? '-' : '+'}${Math.abs(deg).toFixed(1)}°`;
    if (text !== shown) readout.textContent = shown = text;
  }
  function mark() {
    for (const b of $$('[data-season]', nook)) b.setAttribute('aria-pressed', b.dataset.season === mood.season);
    $('[data-drift]', nook).setAttribute('aria-pressed', drift); $('[data-night]', nook).setAttribute('aria-pressed', mood.night); $('[data-rain]', nook).setAttribute('aria-pressed', mood.rain);
  }
  function change(next) { Object.assign(mood, next); mark(); music?.mood(); }
  function stir() { nook.classList.remove('still'); clearTimeout(idle); idle = setTimeout(() => { if (!player.busy && !$(':focus-visible', nook)) nook.classList.add('still'); }, IDLE); }
  function touch(px, py) {
    const [x, y] = land.toWorld(px, py);
    if (life.onSwing(x, y)) { life.push(x > 9.5 ? -1 : 1); return music?.sound('swing'); }
    if (y < -24) return;
    if (y < 0 && !(x < -30 && x > -46)) { ring(x, y); return music?.sound('water'); }
    if (x < 34 && (y > 30 || x < -26)) { life.shake(mood.season); m.wind += 1.5; return music?.sound('tree'); }
    if (mood.night && y > 8) life.wish();
    if (y > 8) music?.sound('sky');
  }
  canvas.addEventListener('pointerdown', (e) => { if (!e.button) down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 12 && !reduced) touch(e.clientX, e.clientY); down = null; });
  canvas.addEventListener('pointermove', (e) => {
    m.wind = Math.max(-3, Math.min(3, m.wind + e.movementX * 0.006));
    if (e.pointerType === 'mouse' && land.view) canvas.style.cursor = life.onSwing(...land.toWorld(e.clientX, e.clientY)) ? 'pointer' : '';
  });
  nook.addEventListener('click', (e) => {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if (player.click(d)) return;
    if (d.season) { drift = false; change({ season: d.season }); }
    else if ('drift' in d) { drift = !drift && !reduced; stay = 0; mark(); }
    else if ('night' in d) change({ night: !mood.night });
    else if ('rain' in d) change({ rain: !mood.rain });
  });
  for (const t of ['pointermove', 'pointerdown', 'keydown', 'focusin']) nook.addEventListener(t, stir);
  addEventListener('resize', () => { if (raf) fit(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; restart?.(); });

  const fit = () => land.resize($('.player', nook).offsetHeight + 24);
  function finish() { cancelAnimationFrame(raf); raf = 0; clearTimeout(idle); const done = closing; closing = null; done?.(); }
  return {
    open(lost) {
      restart = lost; closing = null; stay = 0; mark(); stir();
      sound.chill((kit) => { music = createMusic(kit, mood, tracks, $('.tube', nook), player.show); player.use(music); return music; });
      if (!raf) { m.open = 0; fit(); last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    close(done) { sound.chill(null); if (raf) closing = done; else done(); },
  };
}
