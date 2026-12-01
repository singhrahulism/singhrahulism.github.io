import { moods, people, walls, wallUrl, buildNearby } from '../demos/nearby.js';
import { $, $$ } from '../dom.js';

export const label = 'Look around', lean = 0.46, calm = true;
export const panel = `    <section class="studio trade near" data-demo="nearby" aria-label="Look around" inert>
      <header><h2>Look around</h2><button class="box" data-studio="close">Done</button></header>
      <div class="rows">
        <div class="row" role="group" aria-label="Your mood"><span class="dim">Mood</span><div>${moods.map((m, i) => `<button class="chip" data-mood="${i}">${m}</button>`).join('')}</div></div>
        <p class="verdict" aria-live="polite"><b></b><span></span></p>
        <ol class="found folks" aria-label="People nearby"><li class="group dim" hidden>Same mood</li><li class="group dim" hidden>Also nearby</li>${people.map((p, i) => `<li hidden><button data-wave="${i}"><i></i><span>${p.name}</span><small></small></button></li>`).join('')}</ol>
        <p class="note dim">Sample people, not real users. This never asks for your location.</p>
      </div>
      <footer><button class="box go" data-studio="look">Look around</button><button class="box" data-studio="private" aria-pressed="false" disabled>What is shared</button></footer>
    </section>
`;
export const overlay = `    <div class="folk" aria-hidden="true">${people.map((p, i) => `<button tabindex="-1" data-wave="${i}"></button>`).join('')}</div>
    <div class="walls">${walls.map((w) => `<a href="${wallUrl}" target="_blank" rel="noopener" aria-label="About ${w.meters} meters, Wall ${w.name}. Opens Attack on Titan on MyAnimeList"><b>~${w.meters} m</b><i>Wall ${w.name}</i></a>`).join('')}</div>
`;

export function create({ scene, sound, turn, active, say }) {
  const near = { mood: 0, found: new Set(), state: {}, looked: false, hidden: false };
  const others = () => people.map((p, i) => i).filter((i) => people[i].mood === near.mood);
  function paintNear() {
    $$('[data-mood]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.mood === near.mood));
    const ol = $('.folks'), items = $$('.folks [data-wave]'), heads = $$('.folks .group');
    if (ol.dataset.mood !== `${near.mood}`) {
      ol.dataset.mood = near.mood;
      const rows = [...items].sort((a, b) => a.dataset.wave - b.dataset.wave).map((b) => b.parentNode), same = others();
      ol.append(heads[0], ...same.map((i) => rows[i]), heads[1], ...rows.filter((r, i) => !same.includes(i)));
    }
    [true, false].forEach((same, k) => { heads[k].hidden = ![...near.found].some((i) => (people[i].mood === near.mood) === same); });
    items.forEach((b) => {
      const i = +b.dataset.wave, p = people[i], s = near.state[i]; b.parentNode.hidden = !near.found.has(i);
      b.classList.toggle('on', p.mood === near.mood); b.classList.toggle('yes', s === 'Connected'); b.classList.toggle('wait', s === 'Pending');
      b.lastChild.textContent = s || `${moods[p.mood]} · ~${p.meters} m`;
      b.setAttribute('aria-label', s === 'Connected' ? `Disconnect from ${p.name}` : s ? `${p.name}, ${s}` : `Wave at ${p.name}, ${moods[p.mood]}, about ${p.meters} meters away`);
    });
    $$('.folk button').forEach((b, i) => {
      const p = people[i]; b.textContent = p.name;
      b.classList.toggle('yes', !near.hidden && near.state[i] === 'Connected'); b.classList.toggle('wait', !near.hidden && near.state[i] === 'Pending');
      b.hidden = near.hidden || !near.found.has(i) || (p.mood !== near.mood && !near.state[i]);
    });
    document.body.classList.toggle('in-walls', near.hidden);
    const b = $('[data-studio="private"]'); b.disabled = !near.looked; b.setAttribute('aria-pressed', near.hidden); b.textContent = near.hidden ? 'Back to people' : 'What is shared';
    $('[data-studio="look"]').textContent = near.looked ? 'Look again' : 'Look around';
  }
  function clearNear() { near.next = -1; clearTimeout(near.wait); near.found.clear(); near.state = {}; near.looked = near.hidden = false; }
  function openNear() { clearNear(); scene.setMood(near.mood); scene.setNear(true, buildNearby); say('Set your mood', 'Then look around for people who share it.'); paintNear(); }
  function waveNext(delay) {
    if (near.next < 0) return;
    clearTimeout(near.wait);
    near.wait = setTimeout(() => { const n = near.next; near.next = -1; delete near.state[n]; waveAt(n); }, delay);
  }
  function partWith(i) {
    if (near.hidden) toggleNear();
    delete near.state[i]; scene.part(i); sound.no();
    say('Disconnected', `${people[i].name} is not told. You can wave again any time.`); paintNear();
    if (!scene.waving()) waveNext(1400);
  }
  function waveAt(i) {
    if (near.state[i] === 'Connected') return partWith(i);
    if (near.state[i] === 'Next') { near.next = -1; clearTimeout(near.wait); delete near.state[i]; return paintNear(); }
    if (near.state[i] || !near.looked) return;
    if (near.hidden) toggleNear();
    if (!scene.wave(i)) {
      if (near.next >= 0) delete near.state[near.next];
      near.next = i; near.state[i] = 'Next'; sound.tick(i); return paintNear();
    }
    near.state[i] = 'Waving'; say(`Waving at ${people[i].name}`, 'A small hello. They can answer, or not.'); sound.wave(); paintNear();
    if (innerWidth < 768) $('.studio.open .rows').scrollTop = 0;
  }
  function onNear(what, i) {
    if (!active()) return;
    const p = people[i];
    if (what === 'found') { near.found.add(i); sound.tick(i); }
    else if (what === 'done') { near.looked = true; const o = others().map((k) => people[k].name); say(`${people.length} people nearby`, `${o.join(' and ')} ${o.length > 1 ? 'share' : 'shares'} your mood. Choose someone to wave at.`); }
    else if (what === 'seen') { near.state[i] = 'Waiting'; if (!near.hidden) say(`Waved at ${p.name}`, 'Waiting to see if they wave back.'); }
    else if (what === 'pending') { near.state[i] = 'Pending'; if (!near.hidden) say('Request pending', `${p.name} has not answered yet. Nobody has to.`); sound.tick(0); }
    else if (what === 'bond') { near.state[i] = 'Connected'; if (!near.hidden) say(`${p.name} waved back`, 'You are now connected.', 'yes'); sound.wave(); }
    else if (what === 'met') { if (!near.hidden) say('Say hello', `You and ${p.name} met in real life. That is the whole point.`, 'yes'); sound.meet(); }
    if (what === 'pending' || what === 'met') waveNext(1400);
    paintNear();
  }
  function toggleNear() {
    near.hidden = !near.hidden; scene.setPrivate(near.hidden); sound.gather(turn());
    if (near.hidden) say('Roughly how far', 'Never exactly where. Your location is only ever shown as a rough distance.');
    else say('Back to people', 'Choose someone to wave at.');
    paintNear();
  }
  function drawFolk() {
    if (!active()) return;
    scene.walls().forEach((w, i) => ($('.walls').children[i].style.transform = `translate(${w.x}px, ${w.y}px) translate(${['-12%, -50%', '-72%, -20%', '-50%, -95%'][i]})`));
    const s = scene.folk(); $$('.folk button').forEach((el, i) => (el.style.transform = `translate(${s[i].x}px, ${s[i].y}px) translate(-50%, -100%)`));
  }
  if (scene) scene.onNear = onNear;
  return {
    open: openNear,
    close() { scene.setNear(false); document.body.classList.remove('in-walls'); },
    draw: drawFolk,
    click(d) {
      if (d.studio === 'look') { clearNear(); scene.lookAround(); say('Looking around', 'Finding people near you.'); sound.gather(turn()); paintNear(); return true; }
      if (d.studio === 'private') { toggleNear(); return true; }
      if (d.wave) { waveAt(+d.wave); return true; }
      if (d.mood) { near.mood = +d.mood; scene.setMood(near.mood); sound.tick(near.mood); paintNear(); return true; }
      return false;
    },
  };
}
