import './quick.css';
import { site, projects } from '../me.js';
import { esc, slug } from '../shared.js';

export const quickHash = '#quick.html';

const bare = (url) => url.replace(/^https?:\/\/(www\.)?/, '').split('&')[0];

export function quickHtml() {
  const out = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
  const isWork = (l) => l.label === 'Experience';
  return `<div class="page">
  <nav class="bar" aria-label="Quick view"><button data-leave>← Full portfolio</button><div>${site.resume ? out(import.meta.env.BASE_URL + site.resume, 'Resume ↗') : ''}<button data-print>Print</button></div></nav>
  <header><h1>${esc(site.name)}</h1><p class="headline">${esc(site.headline)}</p>${site.status ? `<p>${esc(site.status)}</p>` : ''}
    <p class="contact"><a href="mailto:${esc(site.email)}">${esc(site.email)}</a>${site.socials.map((x) => out(x.url, bare(x.url))).join('')}</p></header>
  <div class="intro">${site.bio.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
  ${site.lists.filter(isWork).map((l) => `<section><h2>${esc(l.label)}</h2><ul>${l.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')}
  <section><h2>Projects</h2>${projects.map((p) => `<article><h3>${esc(p.title)}</h3><p class="meta">${[p.type, p.year, p.role].filter(Boolean).map(esc).join(' · ')}</p><p>${esc(p.summary)}</p><p class="stack">${p.stack.map(esc).join(', ')}</p><p class="links"><a class="see" href="#${slug(p)}">See it in 3D →</a>${p.url ? out(p.url, bare(p.url)) : ''}</p></article>`).join('')}</section>
  <section><h2>Background</h2><dl>${site.lists.filter((l) => !isWork(l)).map((l) => `<dt>${esc(l.label)}</dt><dd>${l.items.map((x) => `<div>${esc(x)}</div>`).join('')}</dd>`).join('')}</dl></section>
</div>`;
}
