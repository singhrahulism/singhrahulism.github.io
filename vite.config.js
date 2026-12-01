import { defineConfig, loadEnv } from 'vite';
import { site, projects } from './src/me.js';
import { esc, slug } from './src/shared.js';
import { personData, plain, projectPage, robots, sitemap } from './build/pages.js';

const words = { __OPENING__: site.opening, __NAME__: site.name, __HEADLINE__: site.headline, __SUBTITLE__: site.subtitle, __ABOUT__: `${site.name}, ${site.headline.charAt(0).toLowerCase()}${site.headline.slice(1)} ${site.subtitle}` };
const fill = (html) => Object.entries(words).reduce((s, [key, text]) => s.replaceAll(key, () => esc(text)), html);

const siteFiles = (base) => ({
  name: 'site-files',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const p = projects.find((x) => new URL(req.url, 'http://x').pathname.replace(/\/?$/, '/') === `/${slug(x)}/`);
      if (!p) return next();
      res.setHeader('Content-Type', 'text/html'); res.end(projectPage(p, { base }));
    });
  },
  generateBundle(_, bundle) {
    const font = Object.keys(bundle).find((name) => /saira-latin-wdth-normal/.test(name));
    const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
    for (const p of projects) emit(`${slug(p)}/index.html`, projectPage(p, { base, font }));
    emit('robots.txt', robots(base));
    if (base) emit('sitemap.xml', sitemap(base));
  },
});

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const raw = env.SITE_URL || env.VERCEL_PROJECT_PRODUCTION_URL || env.URL || env.CF_PAGES_URL || '';
  const base = /^(https?:\/\/)?[\w.-]+(:\d+)?(\/[\w.-]+)*\/?$/.test(raw) ? (raw.startsWith('http') ? raw : `https://${raw}`).replace(/\/$/, '') : '';
  return { build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } } } }, plugins: [siteFiles(base), { name: 'site-url', transformIndexHtml: { order: 'pre', handler: (html) => fill(html).replaceAll('__SITE_URL__', base).replace('__PLAIN__', () => plain).replace('</head>', () => `  ${personData(base)}\n</head>`).replace('</head>', base ? `  <link rel="canonical" href="${base}/" />\n  <meta property="og:url" content="${base}/" />\n</head>` : '</head>') } }] };
});
