import '@fontsource-variable/saira/wdth.css';
import '@fontsource-variable/martian-mono';
import './style.css';
import { site, projects } from './me.js';
import { esc, slug, storyHtml } from './shared.js';
import { $, $$, reduced } from './dom.js';
import { copyHint, pageHtml } from './page.js';
import { createScene, faceHeight } from './scene/scene.js';
import { createSound } from './sound.js';
import { createStudios, studioLabel } from './studios/studios.js';
import { quickHash } from './quick/quick.js';
import { chillHash, createChill } from './chill/chill.js';
import { createDust } from './quick/dust.js';
import { createTalk } from './ask/dialog.js';

function route() {
  const key = location.hash.slice(1).toLowerCase(), i = projects.findIndex((p) => slug(p) === key);
  return key === 'about' ? { view: 'about', deep: true } : { view: 'work', index: i < 0 ? undefined : i, deep: i >= 0 };
}
const refreshed = performance.getEntriesByType('navigation')[0]?.type === 'reload';
const sound = createSound();
document.title = `${site.name} - Portfolio`;

$('#app').innerHTML = pageHtml();

const hud = $('.hud'), gate = $('.gate'), label = $('.label'), about = $('.about'), panel = $('.panel'), sheet = $('.sheet'), talk = $('.talk'), nook = $('.nook');
const start = route();
let index = start.index ?? 0, view = 'work', entered = false;

let scene = null;
try { scene = createScene($('#stage'), { initialShape: projects[index].shape, reduced, opening: site.opening }); }
catch (e) { console.warn('3D unavailable, showing the flat version.', e); document.body.classList.add('flat'); }
const studios = createStudios({ scene, sound, project: () => projects[index], turn: () => index }), chat = createTalk(talk, sound), chill = createChill(nook, sound);

const GLYPHS = '/\\|-+=<>·:01';
const jobs = new WeakMap();
function decode(el, text) {
  cancelAnimationFrame(jobs.get(el));
  if (reduced) { el.textContent = text; return; }
  const t0 = performance.now(), dur = 420 + text.length * 16;
  const run = (now) => {
    const k = Math.min(1, (now - t0) / dur), done = Math.floor(k * text.length);
    el.textContent = text.slice(0, done) + [...text.slice(done)].map((c) => (c === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('').slice(0, 6);
    if (k < 1) jobs.set(el, requestAnimationFrame(run)); else el.textContent = text;
  };
  jobs.set(el, requestAnimationFrame(run));
}

function setAccent() {
  document.title = `${view === 'about' ? 'About' : projects[index].title} - ${site.name}`;
  const own = view === 'work' && projects[index].color, hex = own || site.accent, [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  document.documentElement.style.setProperty('--accent', hex);
  document.documentElement.style.setProperty('--on-accent', r * 0.3 + g * 0.59 + b * 0.11 < 115 ? '#fff' : '#0a0604');
  scene?.setAccent(hex, !own);
}
function paint() {
  const p = projects[index];
  setAccent();
  $$('[data-f]').forEach((el) => { const text = p[el.dataset.f]; el.hidden = !text; decode(el, text); });
  $$('[data-go]').forEach((b, i) => b.toggleAttribute('aria-current', i === index && view === 'work'));
  const talks = p.talk && site.asks?.length; $('.make').hidden = !talks && !(p.demo && scene); $('.make').textContent = talks ? `→ Ask ${site.bot}` : p.demo ? `→ ${studioLabel(p.demo)}` : '';
  $$('.rail i').forEach((r, i) => r.classList.toggle('on', i === index));
}
function navigate(v, i, mode) {
  i = (i + projects.length) % projects.length;
  const turned = v !== view, moved = i !== index;
  if (!turned && !moved) return;
  letGo(null, true); document.body.classList.remove('can-grab'); if (studios.name) studios.set(false, true);
  view = v; index = i;
  const on = v === 'about';
  if (turned) {
    document.body.classList.toggle('is-about', on);
    about.inert = !on; $('.work').inert = on;
    if (on) { about.scrollTop = 0; about.focus({ preventScroll: true }); }
    scene?.setAbout(on); sound.about(on);
  }
  if (!on) scene?.setProject(projects[index].shape);
  sound.move(on ? 0 : index);
  markNav(); paint();
  const hash = `#${on ? 'about' : slug(projects[index])}`;
  if (mode && location.hash !== hash) history[mode](null, '', hash);
}
const go = (i) => navigate('work', i, view === 'work' ? 'replaceState' : 'pushState');
const setView = (v) => navigate(v, index, 'pushState');
function markSound() { $$('[data-sound]').forEach((b) => { b.textContent = `Sound ${sound.on ? 'on' : 'off'}`; }); }
markSound(); sound.start();
function markNav() { $$('nav [data-view]').forEach((b) => b.toggleAttribute('aria-current', b.dataset.view === view)); }
let dust = null, toSculpture = false;
if (!reduced) (window.requestIdleCallback ?? setTimeout)(() => { try { dust = createDust(); } catch { dust = null; } });
const quickLink = () => $(entered ? `nav a[href="${quickHash}"]` : '.gate .quick');
function syncQuick(animate = true) {
  const on = location.hash.toLowerCase() === quickHash, page = $('.page', sheet);
  if (on && !sheet.open) { held = false; if (panel.open) panel.close(); if (talk.open) talk.close(); sheet.showModal(); sheet.scrollTop = 0; if (animate) dust?.open(sheet, page, quickLink()); }
  else if (!on && sheet.open) { dust?.close(page, toSculpture ? null : quickLink(), document.body); toSculpture = false; sheet.close(); }
  return on;
}
let full = false;
function syncChill() {
  const on = location.hash.toLowerCase() === chillHash;
  if (on && !chill.on) { held = false; letGo(null, true); if (panel.open) panel.close(); if (talk.open) talk.close(); chill.open(leave); }
  else if (!on) { chill.close(); if (full) { full = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } }
  return on;
}
function syncOver(animate) {
  const quick = syncQuick(animate), rest = syncChill(), on = quick || rest;
  scene?.setPaused(on);
  return on;
}
function leave() {
  history.pushState(null, '', entered ? `#${view === 'about' ? 'about' : slug(projects[index])}` : location.pathname + location.search);
  syncOver();
}
$('[data-leave]').addEventListener('click', leave);
$('[data-unchill]').addEventListener('click', leave);
$(`nav a[href="${chillHash}"]`).addEventListener('click', async (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
  e.preventDefault();
  try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); full = true; } catch { full = false; }
  if (location.hash !== chillHash) history.pushState(null, '', chillHash);
  syncOver();
});
document.addEventListener('fullscreenchange', () => { if (full && !document.fullscreenElement) { full = false; if (chill.on) leave(); } });
nook.addEventListener('cancel', (e) => { e.preventDefault(); if (chill.on) leave(); });
for (const t of ['keydown', 'keyup', 'wheel', 'pointerdown', 'pointermove', 'touchstart', 'touchend']) nook.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
$('[data-print]').addEventListener('click', () => print());
for (const a of $$('.see', sheet)) a.addEventListener('click', () => { toSculpture = true; });
sheet.addEventListener('scroll', () => { if (sheet.scrollTop) dust?.stop(); });
addEventListener('resize', () => dust?.stop());
sheet.addEventListener('cancel', (e) => { e.preventDefault(); leave(); });
for (const t of ['keydown', 'keyup', 'wheel', 'pointerdown', 'pointermove', 'touchstart', 'touchend']) addEventListener(t, (e) => { if (sheet.open || talk.open) e.stopImmediatePropagation(); }, { capture: true, passive: true });
addEventListener('popstate', () => {
  if (talk.open) talk.close();
  if (syncOver()) return;
  const r = route();
  if (entered) { if (panel.open) panel.close(); navigate(r.view, r.view === 'about' ? index : r.index ?? (location.hash ? index : 0), null); }
  else if (r.deep) { if (r.index !== undefined && r.index !== index) { index = r.index; scene?.setProject(projects[index].shape); } enter(true); }
});

function openPanel() {
  const p = projects[index];
  for (const k of ['type', 'year', 'title', 'summary']) { const el = $(`[data-p="${k}"]`); el.textContent = (k === 'summary' && p.story?.lead) || p[k]; el.hidden = !p[k]; }
  $('[data-p="story"]').hidden = !p.story; $('[data-p="story"]').innerHTML = p.story ? storyHtml(p.story, import.meta.env.BASE_URL) : '';
  const t = $('[data-try]'); t.hidden = !(p.demo && scene); t.textContent = $('.make').textContent; $('[data-talk]').hidden = !p.talk || !site.asks?.length;
  $('[data-p="facts"]').innerHTML = [['Role', p.role ? [p.role] : []], ['Stack', p.stack]].filter(([, v]) => v.length)
    .map(([k, v]) => `<dt>${k}:</dt><dd>${v.map((s) => `<span>${esc(s)}</span>`).join('')}</dd>`).join('');
  const a = $('[data-p="url"]'); a.hidden = !p.url; if (p.url) a.href = p.url;
  panel.showModal(); panel.scrollTop = 0;
}
panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if ('sound' in d) { sound.toggle(); markSound(); return; }
  if (!entered) return;
  if (d.studio === 'open' && projects[index].talk) return chat.open();
  if (d.studio === 'open' || d.studio === 'close') return studios.set(d.studio === 'open');
  if ('bird' in d) { if (panel.open) panel.close(); return chat.open(); }
  if (studios.click(b) || chat.click(d, b)) return;
  if (d.view) setView(d.view);
  else if (d.go) go(+d.go);
  else if (d.step) go(index + +d.step);
  else if ('more' in d) about.scrollTo({ top: about.clientHeight * 0.85, behavior: reduced ? 'auto' : 'smooth' });
  else if ('open' in d) openPanel();
  else if ('close' in d) panel.close();
  else if ('try' in d) { panel.close(); studios.set(true); }
  else if ('share' in d) {
    const url = new URL(`${import.meta.env.BASE_URL}${slug(projects[index])}/`, location.origin).href;
    try { await navigator.clipboard.writeText(url); b.textContent = 'Copied'; } catch { b.textContent = url; }
    setTimeout(() => (b.textContent = 'Copy link'), 1800);
  }
  else if ('copy' in d) {
    const n = $('[data-copied]');
    try { await navigator.clipboard.writeText(site.email); n.textContent = 'Copied'; } catch { location.href = `mailto:${site.email}`; }
    setTimeout(() => (n.textContent = copyHint), 1800);
  }
});

about.addEventListener('scroll', () => { document.body.classList.toggle('has-read', about.scrollTop > 24); document.body.style.setProperty('--read', Math.min(1, about.scrollTop / (innerHeight * 0.6)).toFixed(2)); }, { passive: true });

let wheelLock = 0, wheelSum = 0;
addEventListener('wheel', (e) => {
  if (!entered || view !== 'work' || panel.open || studios.name) return;
  const now = performance.now(); if (now < wheelLock) return;
  wheelSum += e.deltaY; if (Math.abs(wheelSum) < 60) return;
  go(index + Math.sign(wheelSum)); wheelSum = 0; wheelLock = now + 1100;
}, { passive: true });
addEventListener('keydown', (e) => {
  if (!entered || panel.open) return;
  if (e.key === 'Escape') return studios.name ? studios.set(false) : setView('work');
  if (view !== 'work' || studios.name) return;
  if (['ArrowDown', 'ArrowRight'].includes(e.key)) go(index + 1);
  if (['ArrowUp', 'ArrowLeft'].includes(e.key)) go(index - 1);
});
const stage = $('#stage');
let grab = null, wasGrab = false;
function letGo(e, cancelled) {
  if (!grab || (e && e.pointerId !== grab.id)) return;
  const g = grab; grab = null; clearTimeout(g.timer); document.body.classList.remove('grabbing'); scene.release();
  if (g.kept) sound.gather(index);
  else if (!cancelled && !g.moved && scene.burst(g.x, g.y, false)) sound.burst(index);
}
function lens(e, on) { scene.setPointer(e.clientX, e.clientY, on); scene.scan(e.clientX, e.clientY, on); }
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(t, (e) => { if (studios.name === 'fog' && (e.pointerType !== 'mouse' || t === 'pointerleave')) lens(e, false); });
stage.addEventListener('pointerdown', (e) => {
  wasGrab = false;
  if (studios.name === 'fog') { if (!e.button) { stage.setPointerCapture?.(e.pointerId); lens(e, true); } return; }
  if (grab || e.button || !entered || view !== 'work' || panel.open || !scene?.touches(e.clientX, e.clientY)) return;
  wasGrab = true;
  const g = grab = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, moved: false, kept: false, timer: 0 };
  try { stage.setPointerCapture(e.pointerId); } catch { g.id = e.pointerId; }
  scene.grab(); document.body.classList.add('grabbing', 'has-played');
  g.timer = setTimeout(() => { if (grab === g && !g.moved && scene.burst(g.x, g.y, true)) { g.kept = true; sound.burst(index); } }, 260);
});
stage.addEventListener('pointermove', (e) => {
  if (studios.name === 'fog') return lens(e, true);
  if (!grab) { if (e.pointerType === 'mouse') document.body.classList.toggle('can-grab', entered && view === 'work' && !!scene?.touches(e.clientX, e.clientY)); return; }
  if (e.pointerId !== grab.id) return;
  if (!grab.moved && Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) > 6) { grab.moved = true; clearTimeout(grab.timer); }
  if (!grab.moved) return;
  scene.drag(e.clientX - grab.x, e.clientY - grab.y, Math.max(0.008, (e.timeStamp - grab.t) / 1000));
  grab.x = e.clientX; grab.y = e.clientY; grab.t = e.timeStamp;
});
stage.addEventListener('pointerup', (e) => letGo(e, false));
stage.addEventListener('pointercancel', (e) => letGo(e, true));
stage.addEventListener('lostpointercapture', (e) => letGo(e, true));
stage.addEventListener('contextmenu', (e) => { if (wasGrab) e.preventDefault(); });
addEventListener('blur', () => letGo(null, true));
let touch = null;
addEventListener('touchstart', (e) => { touch = grab ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
addEventListener('touchend', (e) => {
  if (!touch || !entered || view !== 'work' || panel.open || studios.name) return;
  const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1]; touch = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(index - Math.sign(dx));
});

const xy = $('[data-xy]');
addEventListener('pointermove', (e) => {
  if (studios.name !== 'fog') scene?.setPointer(e.clientX, e.clientY, e.pointerType === 'mouse');
  xy.textContent = `X ${(e.clientX / innerWidth).toFixed(3)} · Y ${(e.clientY / innerHeight).toFixed(3)}`;
});
document.documentElement.addEventListener('pointerleave', () => scene?.setPointer(innerWidth / 2, innerHeight / 2, false));
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: site.timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' });
const tick = () => ($('time').textContent = fmt.format(new Date())); tick(); setInterval(tick, 1000);

const path = $('.leader path'), dot = $('.leader rect');
function drawLeader() {
  if (!entered || view !== 'work' || innerWidth < 768 || studios.name) return;
  const a = scene.anchor(), r = label.getBoundingClientRect(), y = r.top + r.height * 0.5, x = r.left - 14;
  const bend = Math.min(x - 24, a.x + Math.abs(a.y - y) * 0.9 + 20);
  path.setAttribute('d', `M${a.x} ${a.y}L${bend} ${y}L${x} ${y}`);
  dot.setAttribute('x', a.x - 3); dot.setAttribute('y', a.y - 3);
}

const pct = $('.pct');
let held = false, prog = 0, lastT = performance.now();
const sizeGate = () => gate.style.setProperty('--face', `${faceHeight(innerWidth, innerHeight)}px`);
addEventListener('resize', sizeGate); sizeGate();
function enter(instant = false) {
  if (entered) return; entered = true; held = false;
  scene?.enter(instant); sound.enter(); gate.classList.add('gone'); hud.inert = false; document.body.classList.add('is-in');
  if (instant) gate.remove(); else setTimeout(() => gate.remove(), 1200);
  markNav(); paint(); $('.work').inert = false;
  if (route().view === 'about') navigate('about', index, null);
}
function gateLoop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000)); lastT = now;
  prog = Math.max(0, Math.min(1, prog + (held ? dt / 2.4 : -dt / 0.9)));
  pct.textContent = String(Math.round(prog * 100)).padStart(2, '0'); scene?.setHold(prog); sound.hold(prog);
  if (prog >= 1) enter();
  if (!entered) requestAnimationFrame(gateLoop);
}
if (start.deep && !refreshed) enter(true); else requestAnimationFrame(gateLoop);
syncOver(false);
const skip = $('.gate .skip');
for (const b of $$('.gate .skip, .gate .quick, .gate .snd')) b.addEventListener('pointerdown', (e) => e.stopPropagation());
skip?.addEventListener('click', () => enter());
const press = () => { if (entered) return; reduced ? enter() : (held = true); };
gate.addEventListener('pointerdown', press);
addEventListener('pointerup', () => (held = false)); addEventListener('pointercancel', () => (held = false)); addEventListener('blur', () => (held = false));
gate.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (!entered && !e.target.closest?.('.skip, .quick, .snd') && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); press(); } });
addEventListener('keyup', () => (held = false));
$('.hold')?.addEventListener('click', (e) => { if (e.detail === 0) { e.stopPropagation(); enter(); } });

if (scene) { scene.onFrame = () => { drawLeader(); studios.draw(); sound.spin(scene.speed()); }; scene.start(); }
