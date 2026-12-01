import { objects } from '../demos/street.js';
import { $, $$ } from '../dom.js';

export const label = 'Clear the fog';
export const panel = `    <section class="studio fog" data-demo="fog" aria-label="Clear the fog" inert>
      <header><h2>Clear the fog</h2><button class="box" data-studio="close">Done</button></header>
      <p class="sum">${matchMedia('(hover: none)').matches ? 'Drag' : 'Move'} across the street to find what is hiding in it.</p>
      <ol class="found">${objects.map((o, i) => `<li><button data-find="${i}"><i></i><span>Hidden</span></button></li>`).join('')}</ol>
      <p class="note dim"><span data-count aria-live="polite"></span><br>An illustration of the task, not live model output.</p>
      <footer><button class="box" data-studio="refog">Fog again</button></footer>
    </section>
`;
export const overlay = `    <div class="dets" aria-hidden="true">${objects.map((o) => `<div class="det"><i></i><b>${o}</b></div>`).join('')}</div>
`;

export function create({ scene, sound, turn, active }) {
  const found = new Set();
  function paintFog(reset = true) {
    if (reset) found.clear();
    $$('[data-find]').forEach((b, i) => { b.classList.toggle('on', found.has(i)); b.setAttribute('aria-label', found.has(i) ? `${objects[i]}, found` : `Hidden object ${i + 1}, reveal`); b.lastChild.textContent = found.has(i) ? objects[i] : 'Hidden'; });
    $('[data-count]').textContent = found.size === objects.length ? 'All found. The fog is clear.' : `${found.size} of ${objects.length} found`;
  }
  function drawBoxes() {
    if (!active()) return;
    const r = scene.boxes();
    $$('.det').forEach((d, i) => {
      const b = r[i], grow = (1 - b.seen) * 14;
      d.classList.toggle('on', b.seen === 1); d.style.opacity = b.seen < 0.04 ? 0 : 0.25 + b.seen * 0.75;
      d.style.transform = `translate(${b.x - grow}px, ${b.y - grow}px)`; d.style.width = `${b.w + grow * 2}px`; d.style.height = `${b.h + grow * 2}px`;
    });
  }
  if (scene) scene.onSeen = (i) => { found.add(i); paintFog(false); sound.tick(i); if (found.size === objects.length) sound.gather(turn()); };
  return {
    open() { scene.setFog(true); paintFog(); },
    close() { scene.setFog(false); },
    draw: drawBoxes,
    click(d) {
      if (d.studio === 'refog') { scene.refog(); sound.gather(turn()); paintFog(); return true; }
      if (d.find) { scene.reveal(+d.find); return true; }
      return false;
    },
  };
}
