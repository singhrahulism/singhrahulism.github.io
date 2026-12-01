import { site, projects, notes } from '../me.js';
import { esc, slug } from '../shared.js';

const STOP = new Set('a about an and any are as at be been can could did do does for from had has have he her him his how i in is it its know like made make me most much my of on or other people rahul she singh tell than that the their them there they thing this to use used using want was way were what when where which who why will with work worked would you your'.split(' '));
const ALIAS = { js: 'javascript', ts: 'typescript', cpp: 'c++', node: 'node js', nodejs: 'node js', reactjs: 'react', sklearn: 'scikit learn', py: 'python', github: 'github', cv: 'resume', mail: 'email' };
const norm = (s) => ` ${s.toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim()} `;
const plainQuestion = (s) => ` ${norm(s).replace(/ node js /g, ' nodejs ').trim().split(' ').map((w) => ALIAS[w] ?? w).join(' ')} `;
const stem = (w) => w.replace(/(ing|ed|es|s)$/, '');
const tokens = (s) => [...new Set(norm(s).trim().split(' ').filter((w) => w.length > 2 && !STOP.has(w)).map(stem))];
const list = (label) => site.lists.find((l) => l.label === label)?.items ?? [];
const and = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

const SKILLS = ['Languages', 'Frameworks', 'Backend', 'AI tools'];
const skills = new Map();
const addSkill = (name, where) => { for (const n of name === 'C/C++' ? ['C', 'C++'] : [name]) { const key = norm(n); skills.set(key, { name: skills.get(key)?.name ?? n, projects: [...(skills.get(key)?.projects ?? []), ...(where ? [where] : [])] }); } };
for (const label of SKILLS) for (const x of list(label).flatMap((i) => i.split(', '))) addSkill(x);
for (const p of projects) for (const x of p.stack.flatMap((i) => i.split(', '))) addSkill(x, p);
const skillKeys = [...skills.keys()].sort((a, b) => b.length - a.length);

const facts = projects.flatMap((p) => (p.story ? [p.story.problem, p.story.result, p.story.lead, ...p.story.did.map(([t, x]) => `${t}. ${x}`), `${p.title} in numbers: ${p.story.numbers.map((n) => n.join(' ')).join(', ')}.`] : [p.summary]).map((text) => ({ p, text, words: tokens(`${p.type} ${text}`) })));
const rarity = (w) => facts.filter((f) => f.words.includes(w)).length;
const owners = (w) => new Set(facts.filter((f) => f.words.includes(w)).map((f) => f.p)).size;

const see = (p) => ({ text: `See ${p.title} in 3D →`, href: `#${slug(p)}` });
const contactLinks = () => [{ text: site.email, href: `mailto:${site.email}` }, ...site.socials.map((x) => ({ text: x.label, href: x.url }))];
const resumeLink = () => (site.resume ? [{ text: 'Resume ↗', href: `${import.meta.env?.BASE_URL ?? '/'}${site.resume}` }] : []);
const mailLink = () => [{ text: site.email, href: `mailto:${site.email}` }];

function aboutProject(p, q) {
  const s = p.story, reply = (text) => ({ text, links: [see(p), ...(p.url ? [{ text: 'Visit project ↗', href: p.url }] : [])] });
  if (/ (stack|tech|technolog\w*|tools?|languages?|frameworks?|built with) /.test(q)) return reply(`${p.title} uses ${and(p.stack.flatMap((x) => x.split(', ')))}.`);
  if (/ (when|year) /.test(q)) return reply(p.year ? `${p.title}: ${p.year}.` : `I have not listed a year for ${p.title}.`);
  if (/ (role|part|contribut\w*) /.test(q) && p.role) return reply(`My role on ${p.title}: ${p.role}.`);
  if (s && / (results?|outcome|impact|numbers|achieve\w*|successful) /.test(q)) return reply(s.result);
  if (s && / (problem|why|challenge\w*|hard|difficult) /.test(q)) return reply(s.problem);
  const own = facts.filter((f) => f.p === p), words = tokens(q).filter((w) => !tokens(p.title).includes(w) && !['build', 'built'].includes(w));
  const uses = (w) => own.filter((f) => f.words.includes(w)).length, rare = words.filter((w) => uses(w) === 1 || uses(w) === 2);
  if (rare.length) return reply(own.map((f) => ({ f, n: rare.reduce((sum, w) => sum + (f.words.includes(w) ? 1 / uses(w) : 0), 0) })).sort((a, b) => b.n - a.n)[0].f.text);
  if (s && / (build|built|do|did|made|make|how|work\w*) /.test(q)) return reply([s.lead, ...s.did.map(([t, x]) => `${t}: ${x}`)].join('\n'));
  return reply(p.summary);
}

let lastQuote = null;
export function quote() {
  const list = (site.quotes ?? []).filter((x) => x !== lastQuote);
  lastQuote = list[Math.floor(Math.random() * list.length)] ?? lastQuote;
  return lastQuote && { text: `“${lastQuote[0]}”`, from: `Reze, Chainsaw Man (${lastQuote[1]})` };
}
export const saidHtml = (x) => (x ? `<q>${esc(x.text)}</q> <cite>${esc(x.from)}</cite>` : '');
const FAN = / (boom|bomb|denji|chainsaw|chainsawman|makima|pochita|fujimoto|quote|quotes) /;

// every answer is text from me.js, or a short sentence around it
export function answer(question) {
  const q = plainQuestion(question), has = (re) => re.test(q);
  if (!q.trim()) return null;
  if (has(FAN)) { const x = quote(); if (x) return { text: `${x.text}\n${x.from}`, links: [] }; }
  const project = projects.find((p) => q.includes(norm(p.title))) ?? projects.find((p) => q.includes(norm(p.type))) ?? projects.find((p) => tokens(p.title).some((w) => w.length > 2 && projects.filter((x) => tokens(x.title).includes(w)).length === 1 && tokens(q).includes(w)));
  if (has(/ (award\w*|prize\w*) /) && list('Award').length) return { text: list('Award').join(' '), links: projects.filter((p) => p.story?.award).map(see) };
  if (has(/ (resume|curriculum) /) && site.resume) return { text: 'Here is my resume.', links: resumeLink() };
  if (project) return aboutProject(project, q);

  const found = []; let rest = q;
  for (const key of skillKeys) if (rest.includes(key)) { found.push(skills.get(key)); rest = rest.replaceAll(key, ' '); }
  if (found.length) {
    const lines = found.map(({ name, projects: where }) => (where.length ? `I used ${name} in ${and(where.map((p) => p.title))}.` : `${name} is one of the skills I list.`));
    return { text: lines.join(' '), links: [...new Set(found.flatMap((f) => f.projects))].slice(0, 3).map(see) };
  }
  const place = [...list('Experience'), ...list('Education')].filter((x) => { const [name] = x.split(', '); return tokens(name).some((w) => tokens(q).includes(w)); });
  const more = place.length === 1 && notes.find((n) => place[0].startsWith(n.about));
  if (more) return { text: `${place[0]}. ${more.text}`, links: resumeLink() };
  if (place.length) return { text: `${place.join('. ')}.`, links: resumeLink() };
  if (has(/ (teach|teaching|taught|mentor|mentored|mentoring|ta) /)) return { text: notes.find((n) => n.about === 'Teaching assistant')?.text ?? site.bio.at(-1), links: resumeLink() };
  if (has(/ (experience|experienced|familiar|skilled|good) (with|in|at) /)) return { text: 'I have not listed that here. Email me and I will reply myself.', links: mailLink() };

  if (has(/ (contact|email|reach|message|linkedin|github|talk|connect) /)) return { text: 'The quickest way to reach me is email.', links: contactLinks() };
  if (has(/ (hire|hiring|available|availability|freelance|job|salary|open to) /)) return { text: site.status ? `${site.status}. Email me and we can talk.` : 'Email me about that and we can talk.', links: [...mailLink(), ...resumeLink()] };
  if (has(/ (study|studied|education|college|university|degree|school|m tech|b tech|mtech|btech) /)) return { text: `${list('Education').join('. ')}.`, links: [] };
  if (has(/ (experience|jobs|company|companies|career|worked|intern\w*|employ\w*) /)) return { text: `${list('Experience').join('. ')}.`, links: resumeLink() };
  if (has(/ (skills?|stack|tech|technolog\w*|languages?|frameworks?|tools?) /)) return { text: `${SKILLS.filter((l) => list(l).length).map((l) => `${l}: ${list(l).join(', ')}`).join('. ')}.`, links: [] };
  if (has(/ (projects?|portfolio|built|build|apps?) /)) return { text: `I have ${projects.length} projects here: ${and(projects.map((p) => p.title))}.`, links: projects.map((p) => ({ text: p.title, href: `#${slug(p)}` })) };
  if (has(/ (pigeon|bird|coo|reze|rez) /)) return { text: `Coo. I am ${site.bot}. I carry messages, and everything I know comes from this portfolio.`, links: [] };
  if (has(/ (hi|hello|hey|namaste) /)) return { text: `Hello! Ask me about ${projects[0].title}, my skills or how to reach me.`, links: [] };
  if (has(/ (who are you|about you|about yourself|about rahul|who is rahul|introduce|what do you do|do now|yourself|currently|right now) /)) return { text: site.bio[0], links: [] };

  const all = tokens(q), asked = all.filter((w) => owners(w) === 1);
  const best = facts.map((f) => ({ f, score: asked.reduce((sum, w) => sum + (f.words.includes(w) ? 1 / rarity(w) : 0), 0) })).sort((a, b) => b.score - a.score)[0];
  if (best?.score > 0 && asked.length * 2 >= all.length) return { text: `${asked.length < all.length ? 'The closest thing I have: ' : ''}${best.f.text}`, links: [see(best.f.p)] };
  return { text: 'I do not have an answer to that here. Email me and I will reply myself.', links: mailLink() };
}

// these always get the site's own answer, never an AI one
const FIXED = / (contact|email|linkedin|resume|salary|ctc|compensation|freelance|available|availability|notice period|open to) /;
export const isFixed = (question) => { const q = plainQuestion(question); return !site.askUrl || FAN.test(q) || (FIXED.test(q) && !projects.some((p) => q.includes(norm(p.title)))); };

export async function askAi(question, before, signal) {
  const r = await fetch(site.askUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, before }), signal });
  if (!r.ok) throw new Error(r.status);
  const { answer: text, project } = await r.json(), p = projects.find((x) => slug(x) === project);
  if (!text) throw new Error('empty');
  return { text, ai: true, links: [...(p ? [see(p)] : []), ...(text.includes(site.email) ? mailLink() : [])] };
}

export const askHtml = () => `<button class="box" data-hush>Close ×</button>
  <div class="bird"><button class="nudge" data-nudge aria-label="Nudge ${esc(site.bot)}"><img src="${esc(import.meta.env.BASE_URL)}favicon.svg" width="44" height="44" alt=""></button><p class="thought" role="status"></p><div><h2>${esc(site.bot)}</h2><p>Answers come from this portfolio.${site.askUrl ? '' : ' Questions stay in your browser.'}</p></div></div>
  <div class="chat"><div class="tips">${site.asks.map((g) => `<div role="group" aria-label="${esc(g.label)} questions"><span class="dim">${esc(g.label)}</span><p>${g.items.map((x) => `<button class="chip" data-tip>${esc(x)}</button>`).join('')}</p></div>`).join('')}</div>
  <div class="reply" aria-live="polite"></div></div>
  <form><input type="text" maxlength="140" placeholder="Ask about my work" aria-label="Your question" autocomplete="off" enterkeyhint="send"><button class="box">Ask</button></form>
  ${site.askUrl ? `<p class="fine">Typed questions go to Cloudflare's AI, which can be wrong.</p>` : ''}`;

export const replyHtml = (question, { text, links = [], ai, said }) => `<p class="asked">${esc(question)}${ai ? ' <span class="ai">AI answer</span>' : ''}</p><p>${esc(text)}</p>${said ? `<p class="said" aria-hidden="true">${saidHtml(said)}</p>` : ''}${links.length ? `<p class="to">${links.map((l) => `<a href="${esc(l.href)}"${/^(https?:|.*\.pdf$)/.test(l.href) ? ' target="_blank" rel="noopener"' : ''}>${esc(l.text)}</a>`).join('')}</p>` : ''}`;
