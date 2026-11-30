import '@fontsource-variable/saira/wdth.css';
import '@fontsource-variable/martian-mono';
import './style.css';
import { site, projects } from './content.js';
import { createScene, faceHeight } from './scene.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
document.title = `${site.name} - Portfolio`;

$('#app').innerHTML = `
<div class="hud" inert>
  <header class="top">
    <nav aria-label="Main"><span class="dim">[ Nav ]</span>
      <button data-view="work">Work</button><button data-view="about">About</button></nav>
    <div class="index"><span class="dim">[ Index ]</span><ol>
      ${projects.map((p, i) => `<li><button data-go="${i}">${esc(p.title)}</button></li>`).join('')}</ol></div>
    <p class="tag">${esc(site.name)}${site.tagline ? `<br><span class="dim">${esc(site.tagline)}</span>` : ''}</p>
    <button class="box" data-view="about">Get in touch →</button>
  </header>

  <main class="work">
    <svg class="leader" aria-hidden="true"><path/><rect width="6" height="6"/></svg>
    <div class="rail" aria-hidden="true">${projects.map(() => '<i></i>').join('')}</div>
    <button class="arrow prev" data-step="-1" aria-label="Previous project">‹</button>
    <button class="arrow next" data-step="1" aria-label="Next project">›</button>
    <section class="label" aria-live="polite">
      <p class="chips"><span data-f="type"></span><span data-f="year"></span></p>
      <h1 data-f="title"></h1>
      <div class="actions">
        <button class="m-step" data-step="-1" aria-label="Previous project">‹</button>
        <button class="view" data-open>→ View project</button>
        <button class="m-step" data-step="1" aria-label="Next project">›</button>
      </div>
    </section>
  </main>

  <section class="about" aria-label="About" tabindex="-1" inert>
    <div class="screen">
      ${site.status ? `<p class="status"><b></b>${esc(site.status)}</p>` : ''}
      <h2>${esc(site.headline)}</h2>
      ${site.subtitle ? `<p class="lede">${esc(site.subtitle)}</p>` : ''}
      <div class="contacts">
        <div><span class="dim">[ Email ]</span><button class="big" data-copy>${esc(site.email)}</button><small data-copied aria-live="polite">Click to copy</small></div>
        ${site.socials.map((x) => `<div><span class="dim">[ ${esc(x.label)} ]</span><a class="big" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.handle)}</a><small>Open profile ↗</small></div>`).join('')}
      </div>
      <p class="more dim">↓ Scroll down</p>
    </div>
    <div class="screen">
      <span class="dim">[ Who ]</span>
      <div class="bio">${site.bio.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      <dl>${site.lists.map((l) => `<dt>${esc(l.label)}:</dt><dd>${l.items.map((x) => `<span>${esc(x)}</span>`).join('')}</dd>`).join('')}</dl>
    </div>
  </section>

  <button class="scroll-hint" data-more>Scroll down <i aria-hidden="true">↓</i></button>

  <footer class="bottom"><span data-xy>X 0.500 · Y 0.500</span><span><time></time> <span class="dim">${esc(site.place)}</span></span></footer>
</div>

<dialog class="panel" aria-labelledby="panel-title">
  <button class="box close" data-close>Close ×</button>
  <p class="chips"><span data-p="type"></span><span data-p="year"></span></p>
  <h2 id="panel-title" data-p="title"></h2>
  <p class="sum" data-p="summary"></p>
  <dl data-p="facts"></dl>
  <a class="box" data-p="url" target="_blank" rel="noopener">Visit project ↗</a>
</dialog>

<div class="gate">
  <i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>
  <span class="who">${esc(site.name)}</span>
  <button class="hold" aria-label="${esc(site.gate)}">
    <span class="prompt">${esc(reduced ? 'Press to open' : site.gate)}</span><span class="dim">or ${reduced ? 'press' : 'hold'} space</span></button>
  <span class="pct">00</span>
</div>`;

const hud = $('.hud'), gate = $('.gate'), label = $('.label'), about = $('.about'), panel = $('.panel');
let index = 0, view = 'work', entered = false;

let scene = null;
try { scene = createScene($('#stage'), { initialShape: projects[0].shape, reduced }); }
catch (e) { console.warn('3D unavailable, showing the flat version.', e); document.body.classList.add('flat'); }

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
  $$('.rail i').forEach((r, i) => r.classList.toggle('on', i === index));
}
function go(i) {
  i = (i + projects.length) % projects.length;
  const changed = i !== index; index = i;
  if (view !== 'work') return setView('work');
  if (changed) { scene?.setProject(projects[index].shape); paint(); }
}
function setView(v) {
  if (v === view) return;
  view = v;
  const on = v === 'about';
  document.body.classList.toggle('is-about', on);
  about.inert = !on; $('.work').inert = on;
  if (on) { about.scrollTop = 0; about.focus({ preventScroll: true }); }
  scene?.setAbout(on); if (!on) scene?.setProject(projects[index].shape);
  markNav(); paint();
  const hash = on ? '#about' : '#work';
  if (location.hash !== hash) history.pushState(null, '', hash);
}
function markNav() { $$('nav [data-view]').forEach((b) => b.toggleAttribute('aria-current', b.dataset.view === view)); }
addEventListener('popstate', () => { if (entered) { if (panel.open) panel.close(); setView(location.hash === '#about' ? 'about' : 'work'); } });

function openPanel() {
  const p = projects[index];
  for (const k of ['type', 'year', 'title', 'summary']) { const el = $(`[data-p="${k}"]`); el.textContent = p[k]; el.hidden = !p[k]; }
  $('[data-p="facts"]').innerHTML = [['Role', p.role ? [p.role] : []], ['Stack', p.stack]].filter(([, v]) => v.length)
    .map(([k, v]) => `<dt>${k}:</dt><dd>${v.map((s) => `<span>${esc(s)}</span>`).join('')}</dd>`).join('');
  const a = $('[data-p="url"]'); a.hidden = !p.url; if (p.url) a.href = p.url;
  panel.showModal();
}
panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b || !entered) return;
  const d = b.dataset;
  if (d.view) setView(d.view);
  else if (d.go) go(+d.go);
  else if (d.step) go(index + +d.step);
  else if ('more' in d) about.scrollTo({ top: about.clientHeight * 0.85, behavior: reduced ? 'auto' : 'smooth' });
  else if ('open' in d) openPanel();
  else if ('close' in d) panel.close();
  else if ('copy' in d) {
    const n = $('[data-copied]');
    try { await navigator.clipboard.writeText(site.email); n.textContent = 'Copied'; } catch { location.href = `mailto:${site.email}`; }
    setTimeout(() => (n.textContent = 'Click to copy'), 1800);
  }
});

about.addEventListener('scroll', () => { document.body.classList.toggle('has-read', about.scrollTop > 24); document.body.style.setProperty('--read', Math.min(1, about.scrollTop / (innerHeight * 0.6)).toFixed(2)); }, { passive: true });

let wheelLock = 0, wheelSum = 0;
addEventListener('wheel', (e) => {
  if (!entered || view !== 'work' || panel.open) return;
  const now = performance.now(); if (now < wheelLock) return;
  wheelSum += e.deltaY; if (Math.abs(wheelSum) < 60) return;
  go(index + Math.sign(wheelSum)); wheelSum = 0; wheelLock = now + 1100;
}, { passive: true });
addEventListener('keydown', (e) => {
  if (!entered || panel.open) return;
  if (e.key === 'Escape') return setView('work');
  if (view !== 'work') return;
  if (['ArrowDown', 'ArrowRight'].includes(e.key)) go(index + 1);
  if (['ArrowUp', 'ArrowLeft'].includes(e.key)) go(index - 1);
});
let touch = null;
addEventListener('touchstart', (e) => { touch = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
addEventListener('touchend', (e) => {
  if (!touch || !entered || view !== 'work' || panel.open) return;
  const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1]; touch = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(index - Math.sign(dx));
});

const xy = $('[data-xy]');
addEventListener('pointermove', (e) => {
  scene?.setPointer(e.clientX, e.clientY, e.pointerType === 'mouse');
  xy.textContent = `X ${(e.clientX / innerWidth).toFixed(3)} · Y ${(e.clientY / innerHeight).toFixed(3)}`;
});
document.documentElement.addEventListener('pointerleave', () => scene?.setPointer(innerWidth / 2, innerHeight / 2, false));
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: site.timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' });
const tick = () => ($('time').textContent = fmt.format(new Date())); tick(); setInterval(tick, 1000);

const path = $('.leader path'), dot = $('.leader rect');
function drawLeader() {
  if (!entered || view !== 'work' || innerWidth < 768) return;
  const a = scene.anchor(), r = label.getBoundingClientRect(), y = r.top + r.height * 0.5, x = r.left - 14;
  const bend = Math.min(x - 24, a.x + Math.abs(a.y - y) * 0.9 + 20);
  path.setAttribute('d', `M${a.x} ${a.y}L${bend} ${y}L${x} ${y}`);
  dot.setAttribute('x', a.x - 3); dot.setAttribute('y', a.y - 3);
}

const pct = $('.pct');
let held = false, prog = 0, lastT = performance.now();
const sizeGate = () => gate.style.setProperty('--face', `${faceHeight(innerWidth, innerHeight)}px`);
addEventListener('resize', sizeGate); sizeGate();
function enter() {
  if (entered) return; entered = true; held = false;
  scene?.enter(); gate.classList.add('gone'); hud.inert = false; document.body.classList.add('is-in');
  setTimeout(() => gate.remove(), 1200);
  markNav(); paint(); $('.work').inert = false;
  if (location.hash === '#about') setView('about');
}
function gateLoop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  prog = Math.max(0, Math.min(1, prog + (held ? dt / 2.4 : -dt / 0.9)));
  pct.textContent = String(Math.round(prog * 100)).padStart(2, '0'); scene?.setHold(prog);
  if (prog >= 1) enter();
  if (!entered) requestAnimationFrame(gateLoop);
}
requestAnimationFrame(gateLoop);
const press = () => { if (entered) return; reduced ? enter() : (held = true); };
gate.addEventListener('pointerdown', press);
addEventListener('pointerup', () => (held = false)); addEventListener('pointercancel', () => (held = false)); addEventListener('blur', () => (held = false));
gate.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (!entered && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); press(); } });
addEventListener('keyup', () => (held = false));
$('.hold').addEventListener('click', (e) => { if (e.detail === 0) { e.stopPropagation(); enter(); } });

if (scene) { scene.onFrame = drawLeader; scene.start(); }
