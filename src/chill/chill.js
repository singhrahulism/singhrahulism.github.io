export const chillHash = '#chill';
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

export const chillHtml = () => `<canvas role="img" aria-label="A lakeside tree made of dots. A pigeon sits on a swing while the seasons change."></canvas>
  <header><div><h2>Chill corner</h2><p data-readout></p></div><button class="box" data-unchill>Leave ×</button></header>
  <p class="nook-hint">Press the swing, the water, the tree or the sky</p>
  <footer>
    <div class="set" role="group" aria-label="Season">${SEASONS.map((s) => `<button class="chip" data-season="${s}" aria-pressed="false">${s}</button>`).join('')}<button class="chip" data-drift aria-pressed="true">Drift</button></div>
    <div class="set" role="group" aria-label="Sky"><button class="chip" data-night aria-pressed="false">Night</button><button class="chip" data-rain aria-pressed="false">Rain</button><button class="chip" data-sound></button></div>
    <div class="set tune" role="group" aria-label="Music" hidden><button class="chip" data-skip="-1" aria-label="Previous song">‹</button><span class="chip" data-song aria-live="polite"></span><button class="chip" data-skip="1" aria-label="Next song">›</button></div>
  </footer>`;

export function createChill(nook, sound) {
  let corner = null, loading = null, wanted = false;
  const title = document.title;
  let before = title;
  return {
    open(fail) {
      wanted = true; before = document.title; document.title = `Chill corner - ${title.split(' - ')[0]}`; nook.showModal(); nook.focus();
      loading ??= import('./corner.js').then((c) => { corner = c.createCorner(nook, sound); });
      loading.then(() => wanted && corner.open(fail)).catch((e) => { console.warn('Chill corner unavailable.', e); loading = null; if (wanted) fail(); });
    },
    close() {
      if (!wanted) return; wanted = false; document.title = before; nook.classList.add('leaving');
      const done = () => { nook.classList.remove('leaving'); if (!wanted) nook.close(); };
      if (corner) corner.close(done); else done();
    },
    get on() { return wanted; },
  };
}
