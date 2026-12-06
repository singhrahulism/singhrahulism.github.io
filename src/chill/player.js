import { $, $$ } from '../dom.js';
import { musicVolume, saveMine, sceneVolume } from './saved.js';
import { youtubeId } from './tube.js';

const BARS = 12, DOTS = 6, STEP = 5, MOST = 50;
const clock = (s) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = String(Math.floor(s % 60)).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`; };
const slider = (name, label, text) => `<label><span class="dim">${text}</span><input type="range" data-${name} min="0" max="100" aria-label="${label}"></label>`;

export const playerHtml = () => `<section class="player" aria-label="Music player">
      <div class="tube" inert aria-hidden="true"></div>
      <canvas class="meter" width="${BARS * STEP * 2}" height="${DOTS * STEP * 2}" aria-hidden="true"></canvas>
      <p class="song"><b data-song></b><span class="dim" data-count></span></p>
      <div class="keys"><button data-skip="-1" aria-label="Previous track">‹‹</button><button data-play aria-label="Play">▶︎</button><button data-skip="1" aria-label="Next track">››</button></div>
      <div class="seek"><input type="range" data-seek min="0" max="1000" value="0" aria-label="Position" disabled><span data-time>0:00</span></div>
      <div class="mix">${slider('volume', 'Music volume', 'Music')}${slider('scene', 'Scene volume', 'Scene')}</div>
      <p class="credit dim" data-credit hidden></p>
      <button class="chip yours" data-yours aria-expanded="false">+ Your music</button>
      <div class="shelf" hidden>
        <form class="paste"><input type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="Paste a YouTube link" aria-label="YouTube link"><button class="chip">Add</button></form>
        <p class="paste-note dim" aria-live="polite"></p>
        <ol class="tunes"></ol>
      </div>
    </section>`;

export function createPlayer(nook, sound, tracks) {
  const box = $('.player', nook), seek = $('[data-seek]', box), loud = $('[data-volume]', box), scene = $('[data-scene]', box), time = $('[data-time]', box), song = $('[data-song]', box), play = $('[data-play]', box), g = $('.meter', box).getContext('2d');
  const shelf = $('.shelf', box), form = $('.paste', box), link = $('input', form), note = $('.paste-note', box), list = $('.tunes', box);
  let deck = null, music = null, sliding = false, wasPaused = true, pending = null, listed = '', level = new Array(BARS).fill(0);
  loud.value = musicVolume.load() * 100; scene.value = sceneVolume.load() * 100;
  const fill = (el) => el.style.setProperty('--fill', `${((el.value - el.min) / (el.max - el.min)) * 100}%`);
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const name = (t) => t?.title || 'YouTube video';
  const here = () => deck?.at ?? pending ?? 0;
  let credited = null;
  function showCredit(t) {
    const credit = $('[data-credit]', box), [by, from] = t?.credit ?? []; if (credited === t) return; credited = t;
    credit.hidden = !by; if (!by) return;
    const a = ([text, href]) => Object.assign(document.createElement('a'), { textContent: text, href, target: '_blank', rel: 'noopener' });
    credit.replaceChildren('Music by ', a(by), ...(from ? [' from ', a(from)] : []));
  }

  function showList() {
    const key = JSON.stringify([here(), tracks.map((t) => [t.id, t.title, t.bad])]); if (key === listed) return; listed = key;
    list.replaceChildren(...tracks.map((t, i) => {
      const row = document.createElement('li'), pick = document.createElement('button');
      pick.dataset.tunePick = i; pick.textContent = name(t) + (t.bad ? ' (can’t play here)' : ''); pick.toggleAttribute('aria-current', i === here()); row.append(pick);
      if (t.mine) { const off = document.createElement('button'); off.dataset.tuneDrop = i; off.textContent = '×'; off.setAttribute('aria-label', `Remove ${name(t)}`); row.append(off); }
      return row;
    }));
    for (const b of $$('[data-skip]', box)) b.hidden = tracks.length < 2;
  }
  function show() {
    const paused = !deck || deck.paused, now = deck?.time ?? 0, length = deck?.length ?? 0, t = tracks[here()];
    if (deck && t?.mine && !t.title && deck.title) { t.title = deck.title; saveMine(tracks); }
    showCredit(t);
    put(song, !t ? 'No music yet' : deck?.failed ? 'This track could not load' : name(t));
    put($('[data-count]', box), [tracks.length > 1 ? `${here() + 1} / ${tracks.length}` : '', t && paused && now < 1 && !deck?.failed ? 'Press play' : ''].filter(Boolean).join(' · '));
    put(play, paused ? '▶︎' : '❚❚'); play.setAttribute('aria-label', paused ? 'Play' : 'Pause'); play.disabled = !t;
    seek.disabled = !length;
    if (!sliding) { seek.value = length ? (now / length) * 1000 : 0; put(time, length ? `${clock(now)} / ${clock(length)}` : clock(now)); seek.setAttribute('aria-valuetext', `${clock(now)} of ${clock(length)}`); }
    for (const el of [seek, loud, scene]) fill(el);
    showList();
    if ('mediaSession' in navigator && deck) navigator.mediaSession.playbackState = paused ? 'paused' : 'playing';
  }
  const hear = () => { if (!sound.on) $('[data-sound]', nook).click(); };
  function toggle(paused) { if (!paused) return deck?.pause(); hear(); deck?.play(); }
  function go(i) { hear(); if (deck) deck.go(i); else pending = i; show(); }
  function add(text) {
    const id = youtubeId(text.trim());
    if (!id) { put(note, 'That is not a YouTube video link.'); return false; }
    let i = tracks.findIndex((t) => t.id === id);
    if (i < 0) {
      if (tracks.filter((t) => t.mine).length >= MOST) { put(note, `You can keep up to ${MOST} songs.`); return false; }
      i = tracks.push({ id, title: '', mine: true }) - 1; saveMine(tracks);
    }
    delete tracks[i].bad; put(note, 'Added. Saved on this device.'); go(i); return true;
  }
  function drop(i) {
    if (deck) deck.remove(i); else { tracks.splice(i, 1); pending = null; }
    saveMine(tracks); put(note, 'Removed.'); show(); link.focus();
  }
  function openShelf(on) { shelf.hidden = !on; $('[data-yours]', box).setAttribute('aria-expanded', on); if (on) link.focus(); }

  seek.addEventListener('input', () => { sliding = true; put(time, `${clock((seek.value / 1000) * deck.length)} / ${clock(deck.length)}`); fill(seek); });
  seek.addEventListener('change', () => { deck?.seek((seek.value / 1000) * deck.length); sliding = false; show(); });
  loud.addEventListener('input', () => { musicVolume.save(loud.value / 100); deck?.setVolume(loud.value / 100); fill(loud); });
  scene.addEventListener('input', () => { sceneVolume.save(scene.value / 100); music?.setScene(scene.value / 100); fill(scene); });
  form.addEventListener('submit', (e) => { e.preventDefault(); if (add(link.value)) link.value = ''; });
  nook.addEventListener('paste', (e) => { const text = e.clipboardData?.getData('text') ?? ''; if (!e.target.closest?.('input') && youtubeId(text)) { e.preventDefault(); openShelf(true); add(text); } });
  for (const t of ['pointerdown', 'keydown']) nook.addEventListener(t, (e) => { if (!e.repeat) wasPaused = !deck || deck.paused; }, { capture: true });
  nook.addEventListener('keydown', (e) => { if (e.code === 'Space' && tracks.length && !e.repeat && !e.target.closest('button, input, a')) { e.preventDefault(); toggle(wasPaused); } });
  show();
  return {
    show,
    get busy() { return !shelf.hidden; },
    use(m) {
      music = m; deck = m.deck; if (pending !== null) deck.go(pending); pending = null; show();
      const media = navigator.mediaSession; if (!media) return;
      for (const [action, run] of [['play', () => toggle(true)], ['pause', () => toggle(false)], ['previoustrack', () => deck.skip(-1)], ['nexttrack', () => deck.skip(1)]]) try { media.setActionHandler(action, run); } catch { continue; }
    },
    click(d) {
      if ('play' in d) toggle(wasPaused);
      else if (d.skip) { hear(); deck?.skip(+d.skip); }
      else if ('yours' in d) openShelf(shelf.hidden);
      else if (d.tunePick) go(+d.tunePick);
      else if (d.tuneDrop) drop(+d.tuneDrop);
      else return false;
      return true;
    },
    draw(still) {
      const now = deck && !deck.paused && !still ? deck.bars(BARS) : level.map(() => 0);
      level = level.map((v, i) => Math.max(now[i], v - 0.06));
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      for (let i = 0; i < BARS; i++) for (let j = 0; j < DOTS; j++) { const on = level[i] * 1.05 > (j + 0.5) / DOTS; g.fillStyle = on ? '#ff7a3c' : 'rgba(235,230,220,.16)'; g.beginPath(); g.arc((i + 0.5) * STEP * 2, (DOTS - j - 0.5) * STEP * 2, on ? 3.8 : 2.4, 0, 7); g.fill(); }
    },
  };
}
