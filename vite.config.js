import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const raw = env.SITE_URL || env.VERCEL_PROJECT_PRODUCTION_URL || env.URL || env.CF_PAGES_URL || '';
  const base = /^(https?:\/\/)?[\w.-]+(:\d+)?\/?$/.test(raw) ? (raw.startsWith('http') ? raw : `https://${raw}`).replace(/\/$/, '') : '';
  return { plugins: [{ name: 'site-url', transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('__SITE_URL__', base) } }] };
});
