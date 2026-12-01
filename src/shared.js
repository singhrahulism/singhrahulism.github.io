export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const slug = (p) => p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export function storyHtml({ numbers, problem, did, result, chart, example, award }) {
  const top = chart && Math.max(...chart.rows.map((r) => r[1]));
  return `${award ? `<p class="award"><b>${esc(award[0])}</b><span>${esc(award[1])}</span></p>` : ''}<ul class="nums">${numbers.map(([v, t]) => `<li><b>${esc(v)}</b><span>${esc(t)}</span></li>`).join('')}</ul>
    <h3>The problem</h3><p>${esc(problem)}</p>
    <h3>What I did</h3><ol>${did.map(([t, x]) => `<li><b>${esc(t)}</b>${esc(x)}</li>`).join('')}</ol>
    ${example ? `<h3>${esc(example.title)}</h3><ul class="asks">${example.rows.map(([q, v, t]) => `<li><code>${esc(q)}</code><em class="${{ ALLOW: 'yes', SAME: 'yes', BEST: 'yes', DENY: 'no' }[v] || ''}">${esc(v)}</em><span>${esc(t)}</span></li>`).join('')}</ul><small>${esc(example.note)}</small>` : ''}
    ${chart ? `<h3>${esc(chart.title)}</h3><table class="bars"><tbody>${chart.rows.map(([k, n, t], i) => `<tr style="--w:${((n / top) * 100).toFixed(1)}%;--d:${i * 70}ms"><th scope="row">${esc(k)}</th><td>${esc(t)}<i aria-hidden="true"></i></td><td>${n}</td></tr>`).join('')}</tbody></table>` : ''}
    <h3>The result</h3><p>${esc(result)}</p>`;
}
