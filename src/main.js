import '@fontsource-variable/saira/wdth.css';
import '@fontsource-variable/martian-mono';
import './style.css';
import { site, projects } from './me.js';
import { esc, slug, storyHtml } from './shared.js';
import { createScene, faceHeight } from './scene/scene.js';
import { createDust } from './quick/dust.js';
import { createSound } from './sound.js';
import { quickHash, quickHtml } from './quick/quick.js';
import { answer, askAi, askHtml, isFixed, quote, replyHtml, saidHtml } from './ask/ask.js';
import './ask/ask.css';
import { objects } from './demos/street.js';
import { features, firstAd, bestAd, shuffleAd, weight, effect, rate, buildCrowd } from './demos/clicks.js';
import { asks, firstAsk, broken, clauses, CHUNKS, buildExchange } from './demos/exchange.js';
import { moods, people, walls, wallUrl, buildNearby } from './demos/nearby.js';
import { choices, firstAvatar, shuffleAvatar, avatarCode, seedAvatar, seedCode, installLine, buildAvatar } from './demos/avatar.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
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
      <button data-view="work">Work</button><button data-view="about">About</button><a href="${quickHash}">Quick view</a>${site.asks?.length ? `<button data-bird>${esc(site.bot)}</button>` : ''}</nav>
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
      <label class="named"><span class="dim">Your name</span><input data-name type="text" maxlength="24" placeholder="Type any name" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"><small data-said aria-live="polite">The same name always gets the same face.</small></label>
      <div class="rows">${choices.map((c) => `<div class="row" data-row="${c.key}" role="group" aria-label="${c.label}"><span class="dim">${c.label}</span><div>${c.swatches
        ? c.swatches.map((v, i) => `<button class="swatch" style="--c:${v}" data-opt="${c.key}" data-val="${v}" aria-label="${c.label} color ${i + 1}"></button>`).join('')
        : c.values.map(([v, t]) => `<button class="chip" data-opt="${c.key}" data-val="${v}">${t}</button>`).join('')}</div></div>`).join('')}
        <pre tabindex="0" aria-label="React Native code"></pre>
        <p class="note dim">3D preview. The package draws a flat SVG in its own style. Names stay in your browser.<br>${installLine}</p>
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
    <section class="studio ads" data-demo="clicks" aria-label="Click predictor" inert>
      <header><h2>Will they click?</h2><button class="box" data-studio="close">Done</button></header>
      <p class="sum">100 people see your ad. Choose how it is shown, and the ones who would click light up.</p>
      <div class="guess"><b data-rate>0</b><small data-people aria-live="polite"></small></div>
      <div class="rows">${features.map((f) => `<div class="row ad" role="group" aria-label="${f.label}"><span class="dim">${f.label}</span><div>${f.values.map(([t], i) => `<button class="chip" data-ad="${f.key}" data-val="${i}">${t}</button>`).join('')}</div><em data-weight="${f.key}"></em></div>`).join('')}
        <p class="note dim">The numbers are made up to show the idea, not taken from the trained model.</p>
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
    <section class="studio trade near" data-demo="nearby" aria-label="Look around" inert>
      <header><h2>Look around</h2><button class="box" data-studio="close">Done</button></header>
      <div class="rows">
        <div class="row" role="group" aria-label="Your mood"><span class="dim">Mood</span><div>${moods.map((m, i) => `<button class="chip" data-mood="${i}">${m}</button>`).join('')}</div></div>
        <p class="verdict" aria-live="polite"><b></b><span></span></p>
        <ol class="found folks" aria-label="People nearby"><li class="group dim" hidden>Same mood</li><li class="group dim" hidden>Also nearby</li>${people.map((p, i) => `<li hidden><button data-wave="${i}"><i></i><span>${p.name}</span><small></small></button></li>`).join('')}</ol>
        <p class="note dim">Sample people, not real users. This never asks for your location.</p>
      </div>
      <footer><button class="box go" data-studio="look">Look around</button><button class="box" data-studio="private" aria-pressed="false" disabled>What is shared</button></footer>
    </section>
    <div class="folk" aria-hidden="true">${people.map((p, i) => `<button tabindex="-1" data-wave="${i}"></button>`).join('')}</div>
    <div class="walls">${walls.map((w) => `<a href="${wallUrl}" target="_blank" rel="noopener" aria-label="About ${w.meters} meters, Wall ${w.name}. Opens Attack on Titan on MyAnimeList"><b>~${w.meters} m</b><i>Wall ${w.name}</i></a>`).join('')}</div>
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
        ${site.resume ? `<div><span class="dim">[ Resume ]</span><a class="big" href="${esc(import.meta.env.BASE_URL + site.resume)}" target="_blank" rel="noopener">${esc(site.resume)}</a><small>Open PDF ↗</small></div>` : ''}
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
  <div class="story" data-p="story"></div>
  <dl data-p="facts"></dl>
  <div class="ends"><button class="box go" data-try></button><button class="box" data-bird data-talk>Ask ${esc(site.bot)}</button><a class="box" data-p="url" target="_blank" rel="noopener">Visit project ↗</a><button class="box" data-share>Copy link</button></div>
</dialog>

<dialog class="talk" tabindex="-1" aria-label="${esc(site.bot)}">${site.asks?.length ? askHtml() : ''}</dialog>

<dialog class="sheet" aria-label="Quick view">${quickHtml()}</dialog>

<div class="gate">
  <i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>
  <span class="who">${esc(site.name)}</span>
  <button class="hold" aria-label="${esc(site.gate)}">
    <span class="prompt">${esc(reduced ? 'Press to open' : site.gate)}</span><span class="dim">or ${reduced ? 'press' : 'hold'} space</span></button>
  <span class="pct">00</span>
  <button class="skip">Skip →</button>
  <a class="quick" href="${quickHash}">Quick view →</a>
  <button class="snd" data-sound></button>
</div>`;

const hud = $('.hud'), gate = $('.gate'), label = $('.label'), about = $('.about'), panel = $('.panel'), sheet = $('.sheet'), talk = $('.talk');
const start = route();
let index = start.index ?? 0, view = 'work', entered = false;

let scene = null;
try { scene = createScene($('#stage'), { initialShape: projects[index].shape, reduced, opening: site.opening }); }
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
  const talks = p.talk && site.asks?.length; $('.make').hidden = !talks && !(p.demo && scene); $('.make').textContent = `→ ${talks ? `Ask ${site.bot}` : { nearby: 'Look around', fog: 'Clear the fog', clicks: 'Will they click?', exchange: 'Ask for data' }[p.demo] || 'Make your own'}`;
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
let studio = null, avatar = { ...firstAvatar }, named = '';
const avatarText = () => (named ? seedCode(named) : avatarCode(avatar));
function unname() { named = ''; $('[data-name]').value = ''; $('[data-said]').textContent = 'The same name always gets the same face.'; }
function paintAvatar(animate = true) {
  $$('.studio [data-opt]').forEach((b) => b.setAttribute('aria-pressed', avatar[b.dataset.opt] === b.dataset.val));
  $('[data-row="hairColor"]').hidden = avatar.hatStyle !== 'none'; $('[data-row="hatColor"]').hidden = avatar.hatStyle === 'none';
  $('.studio pre').textContent = avatarText();
  if (animate) scene?.setCustom('avatar', (n) => buildAvatar(n, avatar), animate === 'soft');
}
function setStudio(on, leaving = false) {
  const was = studio; studio = on ? projects[index].demo : null;
  document.body.classList.toggle('in-studio', on); document.body.classList.toggle('in-fog', studio === 'fog');
  $$('.studio').forEach((s) => { const open = s.dataset.demo === studio; s.classList.toggle('open', open); s.inert = !open; });
  label.inert = on; scene?.setStudio(on, { clicks: 0.36, exchange: 0.14, nearby: 0.46 }[studio] || 0, ['exchange', 'nearby', 'clicks'].includes(studio));
  document.body.classList.toggle('in-near', studio === 'nearby'); if (was === 'nearby') { scene.setNear(false); document.body.classList.remove('in-walls'); }
  document.body.classList.toggle('in-trade', studio === 'exchange'); if (was === 'exchange') scene.resetFlow();
  if (was === 'fog') scene.setFog(false);
  if (['fog', 'clicks', 'exchange', 'nearby'].includes(was)) { if (!leaving) scene.setProject(projects[index].shape); }
  if (on) {
    if (studio === 'nearby') openNear(); else if (studio === 'fog') { scene.setFog(true); paintFog(); } else if (studio === 'clicks') { shown = 0; paintAd(true); } else if (studio === 'exchange') { scene.resetFlow(); paintAsk(true); scene.setCustom('exchange', buildExchange); } else paintAvatar();
    sound.move(index); $('.studio.open [data-studio="close"]').focus({ preventScroll: true });
  } else if (!leaving) $('.make').focus({ preventScroll: true });
}
let ad = { ...firstAd }, shown = rate(ad), counting = 0;
function paintAd(fresh) {
  $$('[data-ad]').forEach((b) => b.setAttribute('aria-pressed', ad[b.dataset.ad] === +b.dataset.val));
  features.forEach((f) => { const w = weight(f, ad), el = $(`[data-weight="${f.key}"]`); el.textContent = effect(w); el.classList.toggle('low', w < 0); });
  const to = rate(ad), from = shown, t0 = performance.now();
  $('[data-people]').textContent = `of 100 would click (made-up example)`;
  cancelAnimationFrame(counting);
  const run = (now) => {
    const k = reduced ? 1 : Math.min(1, Math.max(0, now - t0) / 700), e = 1 - (1 - k) ** 3; shown = from + (to - from) * e;
    $('[data-rate]').textContent = Math.round(shown * 100);
    if (k < 1) counting = requestAnimationFrame(run);
  };
  run(performance.now());
  scene?.setClicks(Math.round(to * 100), fresh ? 0 : undefined);
  scene?.setCustom('clicks', (n) => buildCrowd(n, ad), !fresh);
}
let ask = { ...firstAsk };
function paintAsk(clear) {
  $$('[data-ask]').forEach((b) => b.setAttribute('aria-pressed', ask[b.dataset.ask] === +b.dataset.val));
  if (clear) { $$('[data-clause]').forEach((c) => (c.className = '')); say('', ''); }
}
function say(head, text, kind = '') { const v = $('.studio.open .verdict'); v.className = `verdict ${kind}`; v.firstChild.textContent = head; v.lastChild.textContent = text; }
const near = { mood: 0, found: new Set(), state: {}, looked: false, hidden: false };
const others = () => people.map((p, i) => i).filter((i) => people[i].mood === near.mood);
function paintNear() {
  $$('[data-mood]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.mood === near.mood));
  const ol = $('.folks'), items = $$('.folks [data-wave]'), heads = $$('.folks .group');
  if (ol.dataset.mood !== `${near.mood}`) {
    ol.dataset.mood = near.mood;
    const rows = [...items].sort((a, b) => a.dataset.wave - b.dataset.wave).map((b) => b.parentNode), same = others();
    ol.append(heads[0], ...same.map((i) => rows[i]), heads[1], ...rows.filter((r, i) => !same.includes(i)));
  }
  [true, false].forEach((same, k) => { heads[k].hidden = ![...near.found].some((i) => (people[i].mood === near.mood) === same); });
  items.forEach((b) => {
    const i = +b.dataset.wave, p = people[i], s = near.state[i]; b.parentNode.hidden = !near.found.has(i);
    b.classList.toggle('on', p.mood === near.mood); b.classList.toggle('yes', s === 'Connected'); b.classList.toggle('wait', s === 'Pending');
    b.lastChild.textContent = s || `${moods[p.mood]} · ~${p.meters} m`;
    b.setAttribute('aria-label', s === 'Connected' ? `Disconnect from ${p.name}` : s ? `${p.name}, ${s}` : `Wave at ${p.name}, ${moods[p.mood]}, about ${p.meters} meters away`);
  });
  $$('.folk button').forEach((b, i) => {
    const p = people[i]; b.textContent = p.name;
    b.classList.toggle('yes', !near.hidden && near.state[i] === 'Connected'); b.classList.toggle('wait', !near.hidden && near.state[i] === 'Pending');
    b.hidden = near.hidden || !near.found.has(i) || (p.mood !== near.mood && !near.state[i]);
  });
  document.body.classList.toggle('in-walls', near.hidden);
  const b = $('[data-studio="private"]'); b.disabled = !near.looked; b.setAttribute('aria-pressed', near.hidden); b.textContent = near.hidden ? 'Back to people' : 'What is shared';
  $('[data-studio="look"]').textContent = near.looked ? 'Look again' : 'Look around';
}
function clearNear() { near.next = -1; clearTimeout(near.wait); near.found.clear(); near.state = {}; near.looked = near.hidden = false; }
function openNear() { clearNear(); scene.setMood(near.mood); scene.setNear(true, buildNearby); say('Set your mood', 'Then look around for people who share it.'); paintNear(); }
function waveNext(delay) {
  if (near.next < 0) return;
  clearTimeout(near.wait);
  near.wait = setTimeout(() => { const n = near.next; near.next = -1; delete near.state[n]; waveAt(n); }, delay);
}
function partWith(i) {
  if (near.hidden) toggleNear();
  delete near.state[i]; scene.part(i); sound.no();
  say('Disconnected', `${people[i].name} is not told. You can wave again any time.`); paintNear();
  if (!scene.waving()) waveNext(1400);
}
function waveAt(i) {
  if (near.state[i] === 'Connected') return partWith(i);
  if (near.state[i] === 'Next') { near.next = -1; clearTimeout(near.wait); delete near.state[i]; return paintNear(); }
  if (near.state[i] || !near.looked) return;
  if (near.hidden) toggleNear();
  if (!scene.wave(i)) {
    if (near.next >= 0) delete near.state[near.next];
    near.next = i; near.state[i] = 'Next'; sound.tick(i); return paintNear();
  }
  near.state[i] = 'Waving'; say(`Waving at ${people[i].name}`, 'A small hello. They can answer, or not.'); sound.wave(); paintNear();
  if (innerWidth < 768) $('.studio.open .rows').scrollTop = 0;
}
function onNear(what, i) {
  if (studio !== 'nearby') return;
  const p = people[i];
  if (what === 'found') { near.found.add(i); sound.tick(i); }
  else if (what === 'done') { near.looked = true; const o = others().map((k) => people[k].name); say(`${people.length} people nearby`, `${o.join(' and ')} ${o.length > 1 ? 'share' : 'shares'} your mood. Choose someone to wave at.`); }
  else if (what === 'seen') { near.state[i] = 'Waiting'; if (!near.hidden) say(`Waved at ${p.name}`, 'Waiting to see if they wave back.'); }
  else if (what === 'pending') { near.state[i] = 'Pending'; if (!near.hidden) say('Request pending', `${p.name} has not answered yet. Nobody has to.`); sound.tick(0); }
  else if (what === 'bond') { near.state[i] = 'Connected'; if (!near.hidden) say(`${p.name} waved back`, 'You are now connected.', 'yes'); sound.wave(); }
  else if (what === 'met') { if (!near.hidden) say('Say hello', `You and ${p.name} met in real life. That is the whole point.`, 'yes'); sound.meet(); }
  if (what === 'pending' || what === 'met') waveNext(1400);
  paintNear();
}
function toggleNear() {
  near.hidden = !near.hidden; scene.setPrivate(near.hidden); sound.gather(index);
  if (near.hidden) say('Roughly how far', 'Never exactly where. Your location is only ever shown as a rough distance.');
  else say('Back to people', 'Choose someone to wave at.');
  paintNear();
}
function drawFolk() {
  if (studio !== 'nearby') return;
  scene.walls().forEach((w, i) => ($('.walls').children[i].style.transform = `translate(${w.x}px, ${w.y}px) translate(${['-12%, -50%', '-72%, -20%', '-50%, -95%'][i]})`));
  const s = scene.folk(); $$('.folk button').forEach((el, i) => (el.style.transform = `translate(${s[i].x}px, ${s[i].y}px) translate(-50%, -100%)`));
}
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
  try { await navigator.clipboard.writeText(avatarText()); b.textContent = 'Copied'; }
  catch { const r = document.createRange(); r.selectNodeContents(pre); getSelection().removeAllRanges(); getSelection().addRange(r); pre.scrollIntoView({ block: 'nearest' }); b.textContent = 'Selected below'; }
  setTimeout(() => (b.textContent = 'Copy code'), 1800);
}
function markNav() { $$('nav [data-view]').forEach((b) => b.toggleAttribute('aria-current', b.dataset.view === view)); }
let dust = null, toSculpture = false;
if (!reduced) (window.requestIdleCallback ?? setTimeout)(() => { try { dust = createDust(); } catch { dust = null; } });
const quickLink = () => $(entered ? `nav a[href="${quickHash}"]` : '.gate .quick');
function syncQuick(animate = true) {
  const on = location.hash.toLowerCase() === quickHash, page = $('.page', sheet);
  if (on && !sheet.open) { held = false; if (panel.open) panel.close(); if (talk.open) talk.close(); sheet.showModal(); sheet.scrollTop = 0; if (animate) dust?.open(sheet, page, quickLink()); }
  else if (!on && sheet.open) { dust?.close(page, toSculpture ? null : quickLink(), document.body); toSculpture = false; sheet.close(); }
  scene?.setPaused(on);
  return on;
}
function leaveQuick() {
  history.pushState(null, '', entered ? `#${view === 'about' ? 'about' : slug(projects[index])}` : location.pathname + location.search);
  syncQuick();
}
$('[data-leave]').addEventListener('click', leaveQuick);
$('[data-print]').addEventListener('click', () => print());
for (const a of $$('.see', sheet)) a.addEventListener('click', () => { toSculpture = true; });
sheet.addEventListener('scroll', () => { if (sheet.scrollTop) dust?.stop(); });
addEventListener('resize', () => dust?.stop());
sheet.addEventListener('cancel', (e) => { e.preventDefault(); leaveQuick(); });
for (const t of ['keydown', 'keyup', 'wheel', 'pointerdown', 'pointermove', 'touchstart', 'touchend']) addEventListener(t, (e) => { if (sheet.open || talk.open) e.stopImmediatePropagation(); }, { capture: true, passive: true });
addEventListener('popstate', () => {
  if (talk.open) talk.close();
  if (syncQuick()) return;
  const r = route();
  if (entered) { if (panel.open) panel.close(); navigate(r.view, r.view === 'about' ? index : r.index ?? (location.hash ? index : 0), null); }
  else if (r.deep) { if (r.index !== undefined && r.index !== index) { index = r.index; scene?.setProject(projects[index].shape); } enter(true); }
});

let asking = null, before = [];
async function askPigeon(question, typed) {
  const own = answer(question); if (!own) return;
  asking?.abort(); asking = null; sound.tick(question.length);
  const earlier = before; before = [...before, question].slice(-2);
  if (!typed || isFixed(question)) return showReply(question, own);
  const mine = asking = new AbortController(), late = setTimeout(() => mine.abort(), 4000);
  hush();
  showReply(question, { text: 'Thinking…' });
  const a = await askAi(question, earlier, mine.signal).catch(() => own);
  clearTimeout(late);
  if (asking === mine) { asking = null; showReply(question, a); }
}
function showReply(question, a) {
  const out = $('.reply', talk); out.innerHTML = replyHtml(question, a); out.scrollTop = out.parentElement.scrollTop = 0;
  nod();
}
let thinking = 0;
const hush = () => { clearTimeout(thinking); $('.thought', talk).classList.remove('on'); };
function nudge() {
  const x = quote(), bubble = $('.thought', talk); nod();
  if (!x) return;
  bubble.innerHTML = saidHtml(x); bubble.classList.remove('on'); void bubble.offsetWidth; bubble.classList.add('on');
  clearTimeout(thinking); thinking = setTimeout(hush, 6000);
}
function nod() { const bird = $('.bird img', talk); bird.classList.remove('nod'); void bird.offsetWidth; bird.classList.add('nod'); }
function openTalk() { hush(); $('.reply', talk).replaceChildren(); $('form', talk).reset(); talk.showModal(); $('.chat', talk).scrollTop = 0; (matchMedia('(hover: hover)').matches ? $('input', talk) : talk).focus(); }
$('form', talk)?.addEventListener('submit', (e) => { e.preventDefault(); const box = $('input', talk); askPigeon(box.value.trim(), true); box.value = ''; if (!matchMedia('(hover: hover)').matches) box.blur(); });
talk.addEventListener('click', (e) => { if (!e.target.closest('.nudge')) hush(); if (e.target === talk) talk.close(); });
talk.addEventListener('close', () => { asking?.abort(); asking = null; before = []; });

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
  if (d.studio === 'open' && projects[index].talk) return openTalk();
  if (d.studio === 'open' || d.studio === 'close') return setStudio(d.studio === 'open');
  if (d.studio === 'copy') return copyAvatar(b);
  if (d.studio === 'shuffle') { unname(); avatar = shuffleAvatar(); sound.gather(index); return paintAvatar(); }
  if (d.studio === 'refog') { scene.refog(); sound.gather(index); return paintFog(); }
  if (d.studio === 'mix' || d.studio === 'best') { ad = d.studio === 'mix' ? shuffleAd() : { ...bestAd }; sound.gather(index); return paintAd(); }
  if (d.studio === 'ask') { sent = broken(ask); paintAsk(true); $('.studio.open .verdict').scrollIntoView({ block: 'nearest' }); return scene.request(!sent.length); }
  if (d.ask) { if (ask[d.ask] !== +d.val) { ask = { ...ask, [d.ask]: +d.val }; sound.tick(+d.val); paintAsk(false); } return; }
  if (d.studio === 'look') { clearNear(); scene.lookAround(); say('Looking around', 'Finding people near you.'); sound.gather(index); return paintNear(); }
  if (d.studio === 'private') return toggleNear();
  if (d.wave) return waveAt(+d.wave);
  if (d.mood) { near.mood = +d.mood; scene.setMood(near.mood); sound.tick(near.mood); return paintNear(); }
  if (d.ad) { if (ad[d.ad] !== +d.val) { ad = { ...ad, [d.ad]: +d.val }; sound.tick(+d.val); paintAd(); } return; }
  if (d.find) return scene.reveal(+d.find);
  if (d.opt) {
    if (avatar[d.opt] === d.val && !(d.opt.startsWith('hair') && avatar.hatStyle !== 'none')) return;
    unname(); avatar = { ...avatar, [d.opt]: d.val }; if (d.opt === 'hairStyle') avatar.hatStyle = 'none';
    sound.tick([...b.parentNode.children].indexOf(b)); return paintAvatar();
  }
  if ('bird' in d) { if (panel.open) panel.close(); return openTalk(); }
  if ('hush' in d) return talk.close();
  if ('nudge' in d) return nudge();
  if ('tip' in d) return askPigeon(b.textContent);
  if (d.view) setView(d.view);
  else if (d.go) go(+d.go);
  else if (d.step) go(index + +d.step);
  else if ('more' in d) about.scrollTo({ top: about.clientHeight * 0.85, behavior: reduced ? 'auto' : 'smooth' });
  else if ('open' in d) openPanel();
  else if ('close' in d) panel.close();
  else if ('try' in d) { panel.close(); setStudio(true); }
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

let typing = 0;
$('[data-name]').addEventListener('input', (e) => {
  clearTimeout(typing);
  typing = setTimeout(() => {
    const text = e.target.value.trim();
    if (text === named) return;
    if (studio !== 'avatar') { e.target.value = named; return; }
    if (!text) { unname(); return paintAvatar(false); }
    named = text; avatar = seedAvatar(text); $('[data-said]').textContent = `${text} always gets this face.`; sound.tick(text.length); paintAvatar('soft');
  }, 350);
});
$('[data-name]').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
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
  const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000)); lastT = now;
  prog = Math.max(0, Math.min(1, prog + (held ? dt / 2.4 : -dt / 0.9)));
  pct.textContent = String(Math.round(prog * 100)).padStart(2, '0'); scene?.setHold(prog); sound.hold(prog);
  if (prog >= 1) enter();
  if (!entered) requestAnimationFrame(gateLoop);
}
if (start.deep && !refreshed) enter(true); else requestAnimationFrame(gateLoop);
syncQuick(false);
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

if (scene) { scene.onFlow = onFlow; scene.onNear = onNear; scene.onSeen = (i) => { found.add(i); paintFog(false); sound.tick(i); if (found.size === objects.length) sound.gather(index); };
  scene.onFrame = () => { drawLeader(); drawBoxes(); drawSpots(); drawFolk(); sound.spin(scene.speed()); }; scene.start(); }
