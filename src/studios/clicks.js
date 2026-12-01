import { features, firstAd, bestAd, shuffleAd, weight, effect, rate, buildCrowd } from '../demos/clicks.js';
import { $, $$, reduced } from '../dom.js';

export const label = 'Will they click?', lean = 0.36, calm = true;
export const panel = `    <section class="studio ads" data-demo="clicks" aria-label="Click predictor" inert>
      <header><h2>Will they click?</h2><button class="box" data-studio="close">Done</button></header>
      <p class="sum">100 people see your ad. Choose how it is shown, and the ones who would click light up.</p>
      <div class="guess"><b data-rate>0</b><small data-people aria-live="polite"></small></div>
      <div class="rows">${features.map((f) => `<div class="row ad" role="group" aria-label="${f.label}"><span class="dim">${f.label}</span><div>${f.values.map(([t], i) => `<button class="chip" data-ad="${f.key}" data-val="${i}">${t}</button>`).join('')}</div><em data-weight="${f.key}"></em></div>`).join('')}
        <p class="note dim">The numbers are made up to show the idea, not taken from the trained model.</p>
      </div>
      <footer><button class="box" data-studio="mix">Shuffle</button><button class="box" data-studio="best">Best spot</button></footer>
    </section>
`;

export function create({ scene, sound, turn }) {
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
  return {
    open() { shown = 0; paintAd(true); },
    click(d) {
      if (d.studio === 'mix' || d.studio === 'best') { ad = d.studio === 'mix' ? shuffleAd() : { ...bestAd }; sound.gather(turn()); paintAd(); return true; }
      if (!d.ad) return false;
      if (ad[d.ad] !== +d.val) { ad = { ...ad, [d.ad]: +d.val }; sound.tick(+d.val); paintAd(); }
      return true;
    },
  };
}
