const files = import.meta.glob('./tracks/*.{mp3,m4a,ogg}', { eager: true, query: '?url', import: 'default' });
export const tracks = Object.entries(files).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([path, url]) => ({ url, title: path.split('/').pop().replace(/\.\w+$/, '').replace(/^\d+[\s._-]+/, '').replaceAll('_', ' ') }));
