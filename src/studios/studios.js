// The panels that let a visitor play with a project's sculpture. Each file here is one panel; its data and shape live in ../demos.
import { $, $$ } from '../dom.js';
import * as avatar from './avatar.js';
import * as fog from './fog.js';
import * as clicks from './clicks.js';
import * as exchange from './exchange.js';
import * as nearby from './nearby.js';

const all = { avatar, fog, clicks, exchange, nearby };
export const studiosHtml = [avatar, fog, clicks, exchange, nearby].map((s) => s.panel).join('') + [nearby, exchange, fog].map((s) => s.overlay).join('');
export const studioLabel = (demo) => all[demo].label;

function say(head, text, kind = '') { const v = $('.studio.open .verdict'); v.className = `verdict ${kind}`; v.firstChild.textContent = head; v.lastChild.textContent = text; }

// project() is the one on screen and turn() its place in the list
export function createStudios({ scene, sound, project, turn }) {
  let name = null;
  const parts = Object.fromEntries(Object.entries(all).map(([k, s]) => [k, s.create({ scene, sound, turn, say, active: () => name === k })]));
  return {
    get name() { return name; },
    set(on, leaving = false) {
      const was = name; name = on ? project().demo : null;
      const body = document.body.classList;
      body.toggle('in-studio', on);
      for (const [k, c] of [['fog', 'in-fog'], ['nearby', 'in-near'], ['exchange', 'in-trade']]) body.toggle(c, name === k);
      $$('.studio').forEach((s) => { const open = s.dataset.demo === name; s.classList.toggle('open', open); s.inert = !open; });
      $('.label').inert = on; scene?.setStudio(on, all[name]?.lean || 0, !!all[name]?.calm);
      parts[was]?.close?.();
      if (was && was !== 'avatar' && !leaving) scene.setProject(project().shape);
      if (on) { parts[name].open(); sound.move(turn()); $('.studio.open [data-studio="close"]').focus({ preventScroll: true }); }
      else if (!leaving) $('.make').focus({ preventScroll: true });
    },
    click: (b) => Object.values(parts).some((s) => s.click(b.dataset, b)),
    draw() { for (const s of Object.values(parts)) s.draw?.(); },
  };
}
