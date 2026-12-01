import { site, projects } from './me.js';
import { esc } from './shared.js';
import { reduced } from './dom.js';
import { quickHash, quickHtml } from './quick/quick.js';
import { chillHash, chillHtml } from './chill/chill.js';
import { askHtml } from './ask/ask.js';
import { studiosHtml } from './studios/studios.js';

export const copyHint = matchMedia('(hover: none)').matches ? 'Tap to copy' : 'Click to copy';

export const pageHtml = () => `
<div class="hud" inert>
  <header class="top">
    <nav aria-label="Main"><span class="dim">[ Nav ]</span>
      <button data-view="work">Work</button><button data-view="about">About</button><a href="${quickHash}">Quick view</a>${site.asks?.length ? `<button data-bird>${esc(site.bot)}</button>` : ''}<a href="${chillHash}">Chill</a></nav>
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
${studiosHtml}  </main>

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

<dialog class="nook" tabindex="-1" aria-label="Chill corner">${chillHtml()}</dialog>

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
