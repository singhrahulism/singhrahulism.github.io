import { defineConfig, loadEnv } from 'vite';
import { site, projects } from './src/me.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const words = { __OPENING__: site.opening, __NAME__: site.name, __HEADLINE__: site.headline, __SUBTITLE__: site.subtitle, __ABOUT__: `${site.name}, ${site.headline.charAt(0).toLowerCase()}${site.headline.slice(1)} ${site.subtitle}` };
const fill = (html) => Object.entries(words).reduce((s, [key, text]) => s.replaceAll(key, () => esc(text)), html);
const plain = `<style>html, body { overflow: auto; } .boot { display: none; } .plain { max-width: 640px; margin: 0 auto; padding: 48px 24px; font: 17px/1.6 system-ui, sans-serif; color: #ebe6dc; text-transform: none; letter-spacing: 0; } .plain h2 { margin: 28px 0 4px; } .plain p { margin: 0 0 10px; overflow-wrap: anywhere; } .plain a { color: #ff7a3c; }</style><main class="plain"><h1>${esc(site.name)}</h1>${projects.map((p) => `<h2>${esc(p.title)}</h2><p>${esc(p.summary)}</p>${p.url ? `<p><a href="${esc(p.url)}">${esc(p.url)}</a></p>` : ''}`).join('')}<p><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p><p>The interactive version needs JavaScript.</p></main>`;

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const raw = env.SITE_URL || env.VERCEL_PROJECT_PRODUCTION_URL || env.URL || env.CF_PAGES_URL || '';
  const base = /^(https?:\/\/)?[\w.-]+(:\d+)?(\/[\w.-]+)*\/?$/.test(raw) ? (raw.startsWith('http') ? raw : `https://${raw}`).replace(/\/$/, '') : '';
  return { build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } } } }, plugins: [{ name: 'site-url', transformIndexHtml: { order: 'pre', handler: (html) => fill(html).replaceAll('__SITE_URL__', base).replace('__PLAIN__', () => plain).replace('</head>', base ? `  <link rel="canonical" href="${base}/" />\n  <meta property="og:url" content="${base}/" />\n</head>` : '</head>') } }] };
});
