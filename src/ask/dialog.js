import { answer, askAi, isFixed, quote, replyHtml, saidHtml } from './ask.js';
import { $ } from '../dom.js';
import './ask.css';

export function createTalk(talk, sound) {
  let asking = null, before = [];
  async function askPigeon(question, typed) {
    const own = answer(question); if (!own) return;
    asking?.abort(); asking = null; sound.tick(question.length);
    const earlier = before; before = [...before, question].slice(-2);
    if (!typed || isFixed(question)) return showReply(question, own);
    const mine = asking = new AbortController(), late = setTimeout(() => mine.abort(), 4000);
    hush();
    showReply(question, { text: 'Thinking…' });
    const a = await askAi(question, earlier, mine.signal).catch(() => own);
    clearTimeout(late);
    if (asking === mine) { asking = null; showReply(question, a); }
  }
  function showReply(question, a) {
    const out = $('.reply', talk); out.innerHTML = replyHtml(question, a); out.scrollTop = out.parentElement.scrollTop = 0;
    nod();
  }
  let thinking = 0;
  const hush = () => { clearTimeout(thinking); $('.thought', talk).classList.remove('on'); };
  function nudge() {
    const x = quote(), bubble = $('.thought', talk); nod();
    if (!x) return;
    bubble.innerHTML = saidHtml(x); bubble.classList.remove('on'); void bubble.offsetWidth; bubble.classList.add('on');
    clearTimeout(thinking); thinking = setTimeout(hush, 6000);
  }
  function nod() { const bird = $('.bird img', talk); bird.classList.remove('nod'); void bird.offsetWidth; bird.classList.add('nod'); }
  function openTalk() { hush(); $('.reply', talk).replaceChildren(); $('form', talk).reset(); talk.showModal(); $('.chat', talk).scrollTop = 0; (matchMedia('(hover: hover)').matches ? $('input', talk) : talk).focus(); }
  $('form', talk)?.addEventListener('submit', (e) => { e.preventDefault(); const box = $('input', talk); askPigeon(box.value.trim(), true); box.value = ''; if (!matchMedia('(hover: hover)').matches) box.blur(); });
  talk.addEventListener('click', (e) => { if (!e.target.closest('.nudge')) hush(); if (e.target === talk) talk.close(); });
  talk.addEventListener('close', () => { asking?.abort(); asking = null; before = []; });
  return {
    open: openTalk,
    click(d, b) {
      if ('hush' in d) talk.close();
      else if ('nudge' in d) nudge();
      else if ('tip' in d) askPigeon(b.textContent);
      else return false;
      return true;
    },
  };
}
