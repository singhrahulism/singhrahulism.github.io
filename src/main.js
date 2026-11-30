import '@fontsource-variable/saira/wdth.css';
import '@fontsource-variable/martian-mono';
import './style.css';
import { site, projects } from './content.js';
import { createScene, faceHeight } from './scene.js';
import { createSound } from './sound.js';
import { objects } from './street.js';
import { features, firstAd, bestAd, shuffleAd, weight, rate, buildSlabs } from './clicks.js';
import { asks, firstAsk, broken, clauses, CHUNKS, buildExchange } from './exchange.js';
import { choices, firstAvatar, shuffleAvatar, avatarCode, installLine, buildAvatar } from './avatar.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const slug = (p) => p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
function route() {
  const key = location.hash.slice(1).toLowerCase(), i = projects.findIndex((p) => slug(p) === key);
  return key === 'about' ? { view: 'about', deep: true } : { view: 'work', index: i < 0 ? undefined : i, deep: i >= 0 };
}
const refreshed = performance.getEntriesByType('navigation')[0]?.type === 'reload';
const copyHint = matchMedia('(hover: none)').matches ? 'Tap to copy' : 'Click to copy';
const sound = createSound();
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
      <button class="view make" data-studio="open" hidden>→ Make your own</button>
    </section>
    <section class="studio" data-demo="avatar" aria-label="Avatar maker" inert>
      <header><h2>Make your own</h2><button class="box" data-studio="close">Done</button></header>
      <div class="rows">${choices.map((c) => `<div class="row" data-row="${c.key}" role="group" aria-label="${c.label}"><span class="dim">${c.label}</span><div>${c.swatches
        ? c.swatches.map((v, i) => `<button class="swatch" style="--c:${v}" data-opt="${c.key}" data-val="${v}" aria-label="${c.label} color ${i + 1}"></button>`).join('')
        : c.values.map(([v, t]) => `<button class="chip" data-opt="${c.key}" data-val="${v}">${t}</button>`).join('')}</div></div>`).join('')}
        <pre tabindex="0" aria-label="React Native code"></pre>
        <p class="note dim">3D preview. The package draws a flat SVG in its own style.<br>${installLine}</p>
      </div>
      <footer><button class="box" data-studio="shuffle">Shuffle</button><button class="box" data-studio="copy">Copy code</button></footer>
    </section>
    <section class="studio fog" data-demo="fog" aria-label="Clear the fog" inert>
      <header><h2>Clear the fog</h2><button class="box" data-studio="close">Done</button></header>
      <p class="sum">${matchMedia('(hover: none)').matches ? 'Drag' : 'Move'} across the street to find what is hiding in it.</p>
      <ol class="found">${objects.map((o, i) => `<li><button data-find="${i}"><i></i><span>Hidden</span></button></li>`).join('')}</ol>
      <p class="note dim"><span data-count aria-live="polite"></span><br>An illustration of the task, not live model output.</p>
      <footer><button class="box" data-studio="refog">Fog again</button></footer>
    </section>
    <section class="studio" data-demo="clicks" aria-label="Click predictor" inert>
      <header><h2>Place an ad</h2><button class="box" data-studio="close">Done</button></header>
      <div class="guess"><b data-rate>0.0%</b><span><i data-bar></i></span><small data-people aria-live="polite"></small></div>
      <div class="rows">${features.map((f) => `<div class="row ad" role="group" aria-label="${f.label}"><span class="dim">${f.label}</span><div>${f.values.map(([t], i) => `<button class="chip" data-ad="${f.key}" data-val="${i}">${t}</button>`).join('')}</div><em data-weight="${f.key}"></em></div>`).join('')}
        <p class="note dim">Wider, greener slabs push clicks up. Narrow, orange ones pull them down. The weights are made up to show the idea, not taken from the trained model.</p>
      </div>
      <footer><button class="box" data-studio="mix">Shuffle</button><button class="box" data-studio="best">Best spot</button></footer>
    </section>
    <section class="studio trade" data-demo="exchange" aria-label="Data request" inert>
      <header><h2>Ask for data</h2><button class="box" data-studio="close">Done</button></header>
      <p class="sum">Analytics wants staff data from HR. The exchange checks every request against what they agreed.</p>
      <p class="deal"><span class="dim">[ Agreement ]</span> Analytics may use ${clauses.map(([k, t]) => `<b data-clause="${k}">${t}</b>`).join(', ')}.</p>
      <div class="rows">${asks.map((a) => `<div class="row" role="group" aria-label="${a.label}"><span class="dim">${a.label}</span><div>${a.values.map((v, i) => `<button class="chip" data-ask="${a.key}" data-val="${i}">${v}</button>`).join('')}</div></div>`).join('')}
        <p class="verdict" aria-live="polite"><b></b><span></span></p>
        <p class="note dim">A simplified illustration. The exchange only checks requests: the data itself goes straight from HR to Analytics.</p>
      </div>
      <footer><button class="box go" data-studio="ask">Send request</button></footer>
    </section>
    <div class="spots" aria-hidden="true"><span>HR</span><span>Exchange</span><span>Analytics</span></div>
    <div class="dets" aria-hidden="true">${objects.map((o) => `<div class="det"><i></i><b>${o}</b></div>`).join('')}</div>
  </main>

  <section class="about" aria-label="About" tabindex="-1" inert>
    <div class="screen">
      ${site.status ? `<p class="status"><b></b>${esc(site.status)}</p>` : ''}
      <h2>${esc(site.headline)}</h2>
      ${site.subtitle ? `<p class="lede">${esc(site.subtitle)}</p>` : ''}
      <div class="contacts">
        <div><span class="dim">[ Email ]</span><button class="big" data-copy>${esc(site.email)}</button><small data-copied aria-live="polite">${copyHint}</small></div>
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

  <button class="snd" data-sound></button>
  <p class="play-hint dim" aria-hidden="true">Drag to spin${reduced ? '' : ' · Press to burst'}</p>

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
  <button class="skip">Skip →</button>
  <button class="snd" data-sound></button>
</div>`;

const hud = $('.hud'), gate = $('.gate'), label = $('.label'), about = $('.about'), panel = $('.panel');
const start = route();
let index = start.index ?? 0, view = 'work', entered = false;

let scene = null;
try { scene = createScene($('#stage'), { initialShape: projects[index].shape, reduced }); }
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
  $('.make').hidden = !(p.demo && scene); $('.make').textContent = `→ ${{ fog: 'Clear the fog', clicks: 'Place an ad', exchange: 'Ask for data' }[p.demo] || 'Make your own'}`;
  $$('.rail i').forEach((r, i) => r.classList.toggle('on', i === index));
}
function navigate(v, i, mode) {
  i = (i + projects.length) % projects.length;
  const turned = v !== view, moved = i !== index;
  if (!turned && !moved) return;
  letGo(null, true); document.body.classList.remove('can-grab'); if (studio) setStudio(false, true);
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
let studio = null, avatar = { ...firstAvatar };
function paintAvatar(animate = true) {
  $$('.studio [data-opt]').forEach((b) => b.setAttribute('aria-pressed', avatar[b.dataset.opt] === b.dataset.val));
  $('[data-row="hairColor"]').hidden = avatar.hatStyle !== 'none'; $('[data-row="hatColor"]').hidden = avatar.hatStyle === 'none';
  $('.studio pre').textContent = avatarCode(avatar);
  if (animate) scene?.setCustom('avatar', (n) => buildAvatar(n, avatar));
}
function setStudio(on, leaving = false) {
  const was = studio; studio = on ? projects[index].demo : null;
  document.body.classList.toggle('in-studio', on); document.body.classList.toggle('in-fog', studio === 'fog');
  $$('.studio').forEach((s) => { const open = s.dataset.demo === studio; s.classList.toggle('open', open); s.inert = !open; });
  label.inert = on; scene?.setStudio(on, { clicks: 0.28, exchange: 0.14 }[studio] || 0, studio === 'exchange');
  document.body.classList.toggle('in-trade', studio === 'exchange'); if (was === 'exchange') scene.resetFlow();
  if (was === 'fog') scene.setFog(false);
  if (['fog', 'clicks', 'exchange'].includes(was)) { if (!leaving) scene.setProject(projects[index].shape); }
  if (on) {
    if (studio === 'fog') { scene.setFog(true); paintFog(); } else if (studio === 'clicks') paintAd(); else if (studio === 'exchange') { scene.resetFlow(); paintAsk(true); scene.setCustom('exchange', buildExchange); } else paintAvatar();
    sound.move(index); $('.studio.open [data-studio="close"]').focus({ preventScroll: true });
  } else if (!leaving) $('.make').focus({ preventScroll: true });
}
let ad = { ...firstAd }, shown = rate(ad), counting = 0;
function paintAd() {
  $$('[data-ad]').forEach((b) => b.setAttribute('aria-pressed', ad[b.dataset.ad] === +b.dataset.val));
  features.forEach((f) => { const w = weight(f, ad), el = $(`[data-weight="${f.key}"]`); el.textContent = `${w < 0 ? '−' : '+'}${Math.abs(w).toFixed(2)}`; el.classList.toggle('low', w < 0); });
  const to = rate(ad), from = shown, t0 = performance.now();
  $('[data-people]').textContent = `Made-up example: ${Math.round(to * 100)} in 100 would click`;
  cancelAnimationFrame(counting);
  const run = (now) => {
    const k = reduced ? 1 : Math.min(1, Math.max(0, now - t0) / 700), e = 1 - (1 - k) ** 3; shown = from + (to - from) * e;
    $('[data-rate]').textContent = `${(shown * 100).toFixed(1)}%`; $('[data-bar]').style.width = `${Math.min(100, shown * 180)}%`;
    if (k < 1) counting = requestAnimationFrame(run);
  };
  run(performance.now());
  scene?.setCustom('clicks', (n) => buildSlabs(n, ad));
}
let ask = { ...firstAsk };
function paintAsk(clear) {
  $$('[data-ask]').forEach((b) => b.setAttribute('aria-pressed', ask[b.dataset.ask] === +b.dataset.val));
  if (clear) { $$('[data-clause]').forEach((c) => (c.className = '')); say('', ''); }
}
function say(head, text, kind = '') { const v = $('.verdict'); v.className = `verdict ${kind}`; v.firstChild.textContent = head; v.lastChild.textContent = text; }
let sent = [];
function onFlow(phase, ok) {
  if (studio !== 'exchange') return;
  if (phase === 0) { say('Sending', 'The request goes to the exchange first.'); sound.tick(0); }
  else if (phase === 1) { say('Checking', 'Comparing it with the agreement.'); sound.tick(1); }
  else if (phase === 2) {
    $$('[data-clause]').forEach((c) => (c.className = sent.some((b) => b.key === c.dataset.clause) ? 'bad' : 'good'));
    if (ok) { say('Allowed', 'It matches every clause. The exchange signs a token.', 'yes'); sound.tick(3); }
    else { say('Denied', `${sent.map((b) => b.why).join('. ')}.`, 'no'); sound.no(); }
  }
  else if (phase === 3) { say('Allowed', 'Analytics shows the token to HR.', 'yes'); sound.tick(2); }
  else if (phase <= 3 + CHUNKS) { say('Sending data', `Part ${phase - 3} of ${CHUNKS}. Each part needs a signed receipt before the next.`, 'yes'); sound.tick(phase % 5); }
  else { say('Delivered', `${CHUNKS} parts, ${CHUNKS} signed receipts. HR can prove what was shared.`, 'yes'); sound.gather(index); }
}
function drawSpots() {
  if (studio !== 'exchange') return;
  const s = scene.spots(); $$('.spots span').forEach((el, i) => (el.style.transform = `translate(${s[i].x}px, ${s[i].y}px) translate(-50%, -50%)`));
}
const found = new Set();
function paintFog(reset = true) {
  if (reset) found.clear();
  $$('[data-find]').forEach((b, i) => { b.classList.toggle('on', found.has(i)); b.setAttribute('aria-label', found.has(i) ? `${objects[i]}, found` : `Hidden object ${i + 1}, reveal`); b.lastChild.textContent = found.has(i) ? objects[i] : 'Hidden'; });
  $('[data-count]').textContent = found.size === objects.length ? 'All found. The fog is clear.' : `${found.size} of ${objects.length} found`;
}
function drawBoxes() {
  const on = studio === 'fog';
  if (!on) return;
  const r = scene.boxes();
  $$('.det').forEach((d, i) => {
    const b = r[i], grow = (1 - b.seen) * 14;
    d.classList.toggle('on', b.seen === 1); d.style.opacity = b.seen < 0.04 ? 0 : 0.25 + b.seen * 0.75;
    d.style.transform = `translate(${b.x - grow}px, ${b.y - grow}px)`; d.style.width = `${b.w + grow * 2}px`; d.style.height = `${b.h + grow * 2}px`;
  });
}
async function copyAvatar(b) {
  const pre = $('.studio pre');
  try { await navigator.clipboard.writeText(avatarCode(avatar)); b.textContent = 'Copied'; }
  catch { const r = document.createRange(); r.selectNodeContents(pre); getSelection().removeAllRanges(); getSelection().addRange(r); pre.scrollIntoView({ block: 'nearest' }); b.textContent = 'Selected below'; }
  setTimeout(() => (b.textContent = 'Copy code'), 1800);
}
function markNav() { $$('nav [data-view]').forEach((b) => b.toggleAttribute('aria-current', b.dataset.view === view)); }
addEventListener('popstate', () => {
  const r = route();
  if (entered) { if (panel.open) panel.close(); navigate(r.view, r.view === 'about' ? index : r.index ?? (location.hash ? index : 0), null); }
  else if (r.deep) { if (r.index !== undefined && r.index !== index) { index = r.index; scene?.setProject(projects[index].shape); } enter(true); }
});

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
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if ('sound' in d) { sound.toggle(); markSound(); return; }
  if (!entered) return;
  if (d.studio === 'open' || d.studio === 'close') return setStudio(d.studio === 'open');
  if (d.studio === 'copy') return copyAvatar(b);
  if (d.studio === 'shuffle') { avatar = shuffleAvatar(); sound.gather(index); return paintAvatar(); }
  if (d.studio === 'refog') { scene.refog(); sound.gather(index); return paintFog(); }
  if (d.studio === 'mix' || d.studio === 'best') { ad = d.studio === 'mix' ? shuffleAd() : { ...bestAd }; sound.gather(index); return paintAd(); }
  if (d.studio === 'ask') { sent = broken(ask); paintAsk(true); $('.verdict').scrollIntoView({ block: 'nearest' }); return scene.request(!sent.length); }
  if (d.ask) { if (ask[d.ask] !== +d.val) { ask = { ...ask, [d.ask]: +d.val }; sound.tick(+d.val); paintAsk(false); } return; }
  if (d.ad) { if (ad[d.ad] !== +d.val) { ad = { ...ad, [d.ad]: +d.val }; sound.tick(+d.val); paintAd(); } return; }
  if (d.find) return scene.reveal(+d.find);
  if (d.opt) {
    if (avatar[d.opt] === d.val && !(d.opt.startsWith('hair') && avatar.hatStyle !== 'none')) return;
    avatar = { ...avatar, [d.opt]: d.val }; if (d.opt === 'hairStyle') avatar.hatStyle = 'none';
    sound.tick([...b.parentNode.children].indexOf(b)); return paintAvatar();
  }
  if (d.view) setView(d.view);
  else if (d.go) go(+d.go);
  else if (d.step) go(index + +d.step);
  else if ('more' in d) about.scrollTo({ top: about.clientHeight * 0.85, behavior: reduced ? 'auto' : 'smooth' });
  else if ('open' in d) openPanel();
  else if ('close' in d) panel.close();
  else if ('copy' in d) {
    const n = $('[data-copied]');
    try { await navigator.clipboard.writeText(site.email); n.textContent = 'Copied'; } catch { location.href = `mailto:${site.email}`; }
    setTimeout(() => (n.textContent = copyHint), 1800);
  }
});

about.addEventListener('scroll', () => { document.body.classList.toggle('has-read', about.scrollTop > 24); document.body.style.setProperty('--read', Math.min(1, about.scrollTop / (innerHeight * 0.6)).toFixed(2)); }, { passive: true });

let wheelLock = 0, wheelSum = 0;
addEventListener('wheel', (e) => {
  if (!entered || view !== 'work' || panel.open || studio) return;
  const now = performance.now(); if (now < wheelLock) return;
  wheelSum += e.deltaY; if (Math.abs(wheelSum) < 60) return;
  go(index + Math.sign(wheelSum)); wheelSum = 0; wheelLock = now + 1100;
}, { passive: true });
addEventListener('keydown', (e) => {
  if (!entered || panel.open) return;
  if (e.key === 'Escape') return studio ? setStudio(false) : setView('work');
  if (view !== 'work' || studio) return;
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
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(t, (e) => { if (studio === 'fog' && (e.pointerType !== 'mouse' || t === 'pointerleave')) lens(e, false); });
stage.addEventListener('pointerdown', (e) => {
  wasGrab = false;
  if (studio === 'fog') { if (!e.button) { stage.setPointerCapture?.(e.pointerId); lens(e, true); } return; }
  if (grab || e.button || !entered || view !== 'work' || panel.open || !scene?.touches(e.clientX, e.clientY)) return;
  wasGrab = true;
  const g = grab = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, moved: false, kept: false, timer: 0 };
  try { stage.setPointerCapture(e.pointerId); } catch { g.id = e.pointerId; }
  scene.grab(); document.body.classList.add('grabbing', 'has-played');
  g.timer = setTimeout(() => { if (grab === g && !g.moved && scene.burst(g.x, g.y, true)) { g.kept = true; sound.burst(index); } }, 260);
});
stage.addEventListener('pointermove', (e) => {
  if (studio === 'fog') return lens(e, true);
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
  if (!touch || !entered || view !== 'work' || panel.open || studio) return;
  const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1]; touch = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(index - Math.sign(dx));
});

const xy = $('[data-xy]');
addEventListener('pointermove', (e) => {
  if (studio !== 'fog') scene?.setPointer(e.clientX, e.clientY, e.pointerType === 'mouse');
  xy.textContent = `X ${(e.clientX / innerWidth).toFixed(3)} · Y ${(e.clientY / innerHeight).toFixed(3)}`;
});
document.documentElement.addEventListener('pointerleave', () => scene?.setPointer(innerWidth / 2, innerHeight / 2, false));
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: site.timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' });
const tick = () => ($('time').textContent = fmt.format(new Date())); tick(); setInterval(tick, 1000);

const path = $('.leader path'), dot = $('.leader rect');
function drawLeader() {
  if (!entered || view !== 'work' || innerWidth < 768 || studio) return;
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
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  prog = Math.max(0, Math.min(1, prog + (held ? dt / 2.4 : -dt / 0.9)));
  pct.textContent = String(Math.round(prog * 100)).padStart(2, '0'); scene?.setHold(prog); sound.hold(prog);
  if (prog >= 1) enter();
  if (!entered) requestAnimationFrame(gateLoop);
}
if (start.deep && !refreshed) enter(true); else requestAnimationFrame(gateLoop);
const skip = $('.gate .skip');
for (const b of $$('.gate .skip, .gate .snd')) b.addEventListener('pointerdown', (e) => e.stopPropagation());
skip?.addEventListener('click', () => enter());
const press = () => { if (entered) return; reduced ? enter() : (held = true); };
gate.addEventListener('pointerdown', press);
addEventListener('pointerup', () => (held = false)); addEventListener('pointercancel', () => (held = false)); addEventListener('blur', () => (held = false));
gate.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (!entered && !e.target.closest?.('.skip, .snd') && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); press(); } });
addEventListener('keyup', () => (held = false));
$('.hold')?.addEventListener('click', (e) => { if (e.detail === 0) { e.stopPropagation(); enter(); } });

if (scene) { scene.onFlow = onFlow; scene.onSeen = (i) => { found.add(i); paintFog(false); sound.tick(i); if (found.size === objects.length) sound.gather(index); };
  scene.onFrame = () => { drawLeader(); drawBoxes(); drawSpots(); sound.spin(scene.speed()); }; scene.start(); }
