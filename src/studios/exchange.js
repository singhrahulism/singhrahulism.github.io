import { asks, firstAsk, broken, clauses, CHUNKS, buildExchange } from '../demos/exchange.js';
import { $, $$ } from '../dom.js';

export const label = 'Ask for data', lean = 0.14, calm = true;
export const panel = `    <section class="studio trade" data-demo="exchange" aria-label="Data request" inert>
      <header><h2>Ask for data</h2><button class="box" data-studio="close">Done</button></header>
      <p class="sum">Analytics wants staff data from HR. The exchange checks every request against what they agreed.</p>
      <p class="deal"><span class="dim">[ Agreement ]</span> Analytics may use ${clauses.map(([k, t]) => `<b data-clause="${k}">${t}</b>`).join(', ')}.</p>
      <div class="rows">${asks.map((a) => `<div class="row" role="group" aria-label="${a.label}"><span class="dim">${a.label}</span><div>${a.values.map((v, i) => `<button class="chip" data-ask="${a.key}" data-val="${i}">${v}</button>`).join('')}</div></div>`).join('')}
        <p class="verdict" aria-live="polite"><b></b><span></span></p>
        <p class="note dim">A simplified illustration. The exchange only checks requests: the data itself goes straight from HR to Analytics.</p>
      </div>
      <footer><button class="box go" data-studio="ask">Send request</button></footer>
    </section>
`;
export const overlay = `    <div class="spots" aria-hidden="true"><span>HR</span><span>Exchange</span><span>Analytics</span></div>
`;

export function create({ scene, sound, turn, active, say }) {
  let ask = { ...firstAsk };
  function paintAsk(clear) {
    $$('[data-ask]').forEach((b) => b.setAttribute('aria-pressed', ask[b.dataset.ask] === +b.dataset.val));
    if (clear) { $$('[data-clause]').forEach((c) => (c.className = '')); say('', ''); }
  }
  let sent = [];
  function onFlow(phase, ok) {
    if (!active()) return;
    if (phase === 0) { say('Sending', 'The request goes to the exchange first.'); sound.tick(0); }
    else if (phase === 1) { say('Checking', 'Comparing it with the agreement.'); sound.tick(1); }
    else if (phase === 2) {
      $$('[data-clause]').forEach((c) => (c.className = sent.some((b) => b.key === c.dataset.clause) ? 'bad' : 'good'));
      if (ok) { say('Allowed', 'It matches every clause. The exchange signs a token.', 'yes'); sound.tick(3); }
      else { say('Denied', `${sent.map((b) => b.why).join('. ')}.`, 'no'); sound.no(); }
    }
    else if (phase === 3) { say('Allowed', 'Analytics shows the token to HR.', 'yes'); sound.tick(2); }
    else if (phase <= 3 + CHUNKS) { say('Sending data', `Part ${phase - 3} of ${CHUNKS}. Each part needs a signed receipt before the next.`, 'yes'); sound.tick(phase % 5); }
    else { say('Delivered', `${CHUNKS} parts, ${CHUNKS} signed receipts. HR can prove what was shared.`, 'yes'); sound.gather(turn()); }
  }
  function drawSpots() {
    if (!active()) return;
    const s = scene.spots(); $$('.spots span').forEach((el, i) => (el.style.transform = `translate(${s[i].x}px, ${s[i].y}px) translate(-50%, -50%)`));
  }
  if (scene) scene.onFlow = onFlow;
  return {
    open() { scene.resetFlow(); paintAsk(true); scene.setCustom('exchange', buildExchange); },
    close() { scene.resetFlow(); },
    draw: drawSpots,
    click(d) {
      if (d.studio === 'ask') { sent = broken(ask); paintAsk(true); $('.studio.open .verdict').scrollIntoView({ block: 'nearest' }); scene.request(!sent.length); return true; }
      if (!d.ask) return false;
      if (ask[d.ask] !== +d.val) { ask = { ...ask, [d.ask]: +d.val }; sound.tick(+d.val); paintAsk(false); }
      return true;
    },
  };
}
