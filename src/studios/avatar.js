import { choices, firstAvatar, shuffleAvatar, avatarCode, seedAvatar, seedCode, installLine, buildAvatar } from '../demos/avatar.js';
import { $, $$ } from '../dom.js';

export const label = 'Make your own';
export const panel = `    <section class="studio" data-demo="avatar" aria-label="Avatar maker" inert>
      <header><h2>Make your own</h2><button class="box" data-studio="close">Done</button></header>
      <label class="named"><span class="dim">Your name</span><input data-name type="text" maxlength="24" placeholder="Type any name" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"><small data-said aria-live="polite">The same name always gets the same face.</small></label>
      <div class="rows">${choices.map((c) => `<div class="row" data-row="${c.key}" role="group" aria-label="${c.label}"><span class="dim">${c.label}</span><div>${c.swatches
        ? c.swatches.map((v, i) => `<button class="swatch" style="--c:${v}" data-opt="${c.key}" data-val="${v}" aria-label="${c.label} color ${i + 1}"></button>`).join('')
        : c.values.map(([v, t]) => `<button class="chip" data-opt="${c.key}" data-val="${v}">${t}</button>`).join('')}</div></div>`).join('')}
        <pre tabindex="0" aria-label="React Native code"></pre>
        <p class="note dim">3D preview. The package draws a flat SVG in its own style. Names stay in your browser.<br>${installLine}</p>
      </div>
      <footer><button class="box" data-studio="shuffle">Shuffle</button><button class="box" data-studio="copy">Copy code</button></footer>
    </section>
`;

export function create({ scene, sound, turn, active }) {
  let avatar = { ...firstAvatar }, named = '';
  const avatarText = () => (named ? seedCode(named) : avatarCode(avatar));
  function unname() { named = ''; $('[data-name]').value = ''; $('[data-said]').textContent = 'The same name always gets the same face.'; }
  function paintAvatar(animate = true) {
    $$('.studio [data-opt]').forEach((b) => b.setAttribute('aria-pressed', avatar[b.dataset.opt] === b.dataset.val));
    $('[data-row="hairColor"]').hidden = avatar.hatStyle !== 'none'; $('[data-row="hatColor"]').hidden = avatar.hatStyle === 'none';
    $('.studio pre').textContent = avatarText();
    if (animate) scene?.setCustom('avatar', (n) => buildAvatar(n, avatar), animate === 'soft');
  }
  async function copyAvatar(b) {
    const pre = $('.studio pre');
    try { await navigator.clipboard.writeText(avatarText()); b.textContent = 'Copied'; }
    catch { const r = document.createRange(); r.selectNodeContents(pre); getSelection().removeAllRanges(); getSelection().addRange(r); pre.scrollIntoView({ block: 'nearest' }); b.textContent = 'Selected below'; }
    setTimeout(() => (b.textContent = 'Copy code'), 1800);
  }
  let typing = 0;
  $('[data-name]').addEventListener('input', (e) => {
    clearTimeout(typing);
    typing = setTimeout(() => {
      const text = e.target.value.trim();
      if (text === named) return;
      if (!active()) { e.target.value = named; return; }
      if (!text) { unname(); return paintAvatar(false); }
      named = text; avatar = seedAvatar(text); $('[data-said]').textContent = `${text} always gets this face.`; sound.tick(text.length); paintAvatar('soft');
    }, 350);
  });
  $('[data-name]').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  return {
    open() { paintAvatar(); },
    click(d, b) {
      if (d.studio === 'copy') { copyAvatar(b); return true; }
      if (d.studio === 'shuffle') { unname(); avatar = shuffleAvatar(); sound.gather(turn()); paintAvatar(); return true; }
      if (!d.opt) return false;
      if (avatar[d.opt] === d.val && !(d.opt.startsWith('hair') && avatar.hatStyle !== 'none')) return true;
      unname(); avatar = { ...avatar, [d.opt]: d.val }; if (d.opt === 'hairStyle') avatar.hatStyle = 'none';
      sound.tick([...b.parentNode.children].indexOf(b)); paintAvatar();
      return true;
    },
  };
}
