import { site, projects } from '../src/me.js';
import { esc, slug, storyHtml } from '../src/shared.js';

const link = (url, text) => `<a href="${esc(url)}">${esc(text)}</a>`;
const json = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const list = (label) => site.lists.find((l) => l.label === label)?.items ?? [];
const words = (...labels) => labels.flatMap(list).flatMap((x) => x.split(', '));

function person(base) {
  const [company, role] = list('Experience').find((x) => x.endsWith('Present'))?.split(', ') ?? [];
  return {
    '@type': 'Person', name: site.name, description: site.subtitle, ...(base && { '@id': `${base}/#person`, url: `${base}/` }),
    ...(role && { jobTitle: role, worksFor: { '@type': 'Organization', name: company } }),
    alumniOf: list('Education').map((x) => ({ '@type': 'CollegeOrUniversity', name: x.split(', ')[0] })),
    award: list('Award'), knowsAbout: words('Languages', 'Frameworks', 'Backend', 'AI tools'), sameAs: site.socials.map((x) => x.url),
  };
}
export const personData = (base) => json({ '@context': 'https://schema.org', '@type': 'ProfilePage', ...(base && { url: `${base}/` }), mainEntity: person(base) });

export const plain = `<style>html, body { overflow: auto; } .boot { display: none; } .plain { max-width: 640px; margin: 0 auto; padding: 48px 24px; font: 17px/1.6 system-ui, sans-serif; color: #ebe6dc; text-transform: none; letter-spacing: 0; } .plain h2 { margin: 32px 0 4px; } .plain h3 { margin: 18px 0 2px; } .plain p, .plain ul { margin: 0 0 10px; overflow-wrap: anywhere; } .plain ul { padding-left: 20px; } .plain a { color: #ff7a3c; }</style><main class="plain"><h1>${esc(site.name)}</h1><p>${esc(site.headline)} ${esc(site.subtitle)}</p>${site.bio.map((p) => `<p>${esc(p)}</p>`).join('')}<h2>Projects</h2>${projects.map((p) => `<h3>${link(`./${slug(p)}/`, p.title)}</h3><p>${esc(p.summary)}</p>${p.url ? `<p>${link(p.url, p.url)}</p>` : ''}`).join('')}${site.lists.map((l) => `<h2>${esc(l.label)}</h2><ul>${l.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}<h2>Contact</h2><p>${link(`mailto:${site.email}`, site.email)}</p>${site.socials.map((x) => `<p>${link(x.url, x.label)}</p>`).join('')}${site.resume ? `<p>${link(`./${site.resume}`, 'Resume (PDF)')}</p>` : ''}<p>The interactive version needs JavaScript.</p></main>`;

const css = `
:root { --void: #05090b; --ink: #ebe6dc; --ink-2: #b3afa6; --ink-3: #8b8982; --line: rgba(235, 230, 220, .28); --display: 'Saira Variable', system-ui, sans-serif; --mono: ui-monospace, monospace; }
* { box-sizing: border-box; margin: 0; } html { background: var(--void); color: var(--ink); color-scheme: dark; }
body { max-width: 760px; margin: 0 auto; padding: 32px 20px 72px; font: 400 17px/1.6 var(--display); overflow-wrap: anywhere; }
a { color: inherit; text-decoration-color: var(--accent); text-underline-offset: 3px; } a:hover { color: var(--accent); } :focus-visible { outline: 1px solid var(--accent); outline-offset: 4px; }
nav { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 24px; margin-bottom: 36px; } img { display: block; width: 100%; height: auto; margin-bottom: 32px; }
h1 { font-size: 48px; font-weight: 300; line-height: 1.1; } .meta { color: var(--ink-3); } .lead { margin-top: 14px; font-size: 21px; line-height: 1.45; } .ends { display: flex; flex-wrap: wrap; gap: 10px 28px; margin: 22px 0 32px; } .ends a:first-child { color: var(--accent); }
ul, ol { list-style: none; padding: 0; } h2, .story h3 { margin: 36px 0 12px; font-size: 20px; font-weight: 500; color: var(--accent); } .story { color: var(--ink-2); } .story ol { display: grid; gap: 16px; } .story li b { display: block; font-weight: 500; color: var(--ink); } .story small { font-size: 15px; color: var(--ink-3); }
.nums { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; padding: 18px 0; border: solid var(--line); border-width: 1px 0; } .story .nums b { font-size: 34px; font-weight: 300; line-height: 1.1; } .nums span { font-size: 15px; }
.award { display: flex; align-items: center; gap: 18px; margin-bottom: 24px; padding: 14px 16px; border: 1px solid var(--accent); text-decoration: none; } .award img { flex: none; width: 92px; margin: 0; } .award b, .award span span, .award small { display: block; } .award b { color: var(--ink); } .award:hover small { color: var(--accent); }
.asks { display: grid; gap: 8px; margin-bottom: 8px; } .asks li { display: grid; grid-template-columns: 1fr auto; gap: 2px 12px; padding: 10px 12px; border: 1px solid var(--line); } .asks code, .asks em { font: 400 13px/1.7 var(--mono); color: var(--ink); } .asks span { grid-column: 1 / -1; font-size: 15px; } .asks .yes { color: #6fe08a; } .asks .no { color: #ff6b6b; }
.bars { width: 100%; border-collapse: collapse; font-size: 15px; } .bars th { width: 56px; text-align: left; font-weight: 400; vertical-align: top; } .bars td { padding-bottom: 11px; } .bars td:last-child { width: 48px; text-align: right; vertical-align: top; } .bars i { display: block; height: 3px; width: var(--w); min-width: 3px; margin-top: 5px; background: var(--accent); }
@media (max-width: 520px) { h1 { font-size: 38px; } .story .nums b { font-size: 26px; } .nums { gap: 10px; } }`;

export function projectPage(p, { base, font }) {
  const at = base && `${base}/${slug(p)}/`, text = p.story?.lead || p.summary, alt = `${p.title} by ${site.name}, shown as a sculpture made of particles`;
  const data = { '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.title, description: p.summary, genre: p.type, keywords: p.stack.join(', '), author: person(base), ...(at && { url: at, image: `${base}/og/${slug(p)}.jpg` }), ...(p.url && { sameAs: p.url }) };
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#05090b" />
  <title>${esc(p.title)} - ${esc(site.name)}</title>
  <meta name="description" content="${esc(p.summary)}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${esc(p.title)} - ${esc(site.name)}" />
  <meta property="og:description" content="${esc(text)}" />
  <meta property="og:image" content="${base}/og/${slug(p)}.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${esc(alt)}" />
  <meta name="twitter:card" content="summary_large_image" />
  ${at ? `<link rel="canonical" href="${at}" />\n  <meta property="og:url" content="${at}" />` : ''}
  <link rel="icon" type="image/svg+xml" href="../favicon.svg" />
  <link rel="apple-touch-icon" href="../apple-touch-icon.png" />
  <style>${font ? `@font-face { font-family: 'Saira Variable'; src: url('../${font}') format('woff2'); font-weight: 100 900; font-stretch: 50% 125%; font-display: swap; }` : ''}:root { --accent: ${esc(p.color)}; }${css}</style>
  ${json(data)}
</head>
<body>
  <nav aria-label="Main">${link('../', `← ${site.name}`)}${link(`mailto:${site.email}`, 'Email me')}</nav>
  <main>
    <img src="../og/${slug(p)}.jpg" width="1200" height="630" alt="${esc(alt)}" />
    <h1>${esc(p.title)}</h1>
    <p class="meta">${[p.type, p.year, p.role].filter(Boolean).map(esc).join(' · ')}</p>
    <p class="lead">${esc(text)}</p>
    <p class="ends"><a href="../#${slug(p)}">See it in 3D →</a>${p.url ? link(p.url, 'Visit project ↗') : ''}</p>
    ${p.story ? `<div class="story">${storyHtml(p.story, '../')}</div>` : ''}
    <h2>Stack</h2><p>${p.stack.map(esc).join(', ')}</p>
  </main>
  <footer><h2>More projects</h2><ul>${projects.filter((x) => x !== p).map((x) => `<li>${link(`../${slug(x)}/`, x.title)}</li>`).join('')}</ul></footer>
</body>
</html>
`;
}

export const sitemap = (base) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...projects.map((p) => `${slug(p)}/`)].map((path) => `  <url><loc>${esc(`${base}/${path}`)}</loc></url>`).join('\n')}\n</urlset>\n`;
export const robots = (base) => `User-agent: *\nAllow: /\n${base ? `\nSitemap: ${base}/sitemap.xml\n` : ''}`;
