export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const slug = (p) => p.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

function awardHtml([title, text, file, w, h], base) {
  const words = `<span><b>${esc(title)}</b><span>${esc(text)}</span>${file ? '<small>View certificate ↗</small>' : ''}</span>`;
  return file ? `<a class="award" href="${esc(base + file)}" target="_blank" rel="noopener"><img src="${esc(base + file)}" width="${w}" height="${h}" alt="Certificate: ${esc(text)}">${words}</a>` : `<p class="award">${words}</p>`;
}

export function storyHtml({ numbers, problem, did, result, chart, example, award, credit }, base) {
  const top = chart && Math.max(...chart.rows.map((r) => r[1]));
  return `${award ? awardHtml(award, base) : ''}<ul class="nums">${numbers.map(([v, t]) => `<li><b>${esc(v)}</b><span>${esc(t)}</span></li>`).join('')}</ul>
    <h3>The problem</h3><p>${esc(problem)}</p>
    <h3>What I did</h3><ol>${did.map(([t, x]) => `<li><b>${esc(t)}</b>${esc(x)}</li>`).join('')}</ol>
    ${example ? `<h3>${esc(example.title)}</h3><ul class="asks">${example.rows.map(([q, v, t]) => `<li><code>${esc(q)}</code><em class="${{ ALLOW: 'yes', SAME: 'yes', BEST: 'yes', DENY: 'no' }[v] || ''}">${esc(v)}</em><span>${esc(t)}</span></li>`).join('')}</ul><small>${esc(example.note)}</small>` : ''}
    ${chart ? `<h3>${esc(chart.title)}</h3><table class="bars"><tbody>${chart.rows.map(([k, n, t], i) => `<tr style="--w:${((n / top) * 100).toFixed(1)}%;--d:${i * 70}ms"><th scope="row">${esc(k)}</th><td>${esc(t)}<i aria-hidden="true"></i></td><td>${n}</td></tr>`).join('')}</tbody></table>` : ''}
    <h3>The result</h3><p>${esc(result)}</p>${credit ? `<small>${esc(credit)}</small>` : ''}`;
}
