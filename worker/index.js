import { system, slugs } from './prompt.js';

const MAX = 140;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!env.ORIGINS.split(',').includes(origin)) return new Response('Not allowed', { status: 403 });
    const cors = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
    const reply = (status, data) => Response.json(data, { status, headers: { ...cors, 'Cache-Control': 'no-store' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } });
    if (request.method !== 'POST') return reply(405, { error: 'method' });
    if (!(Number(request.headers.get('Content-Length')) <= 2000)) return reply(413, { error: 'size' });

    const body = await request.json().catch(() => null);
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    if (!question || question.length > MAX) return reply(400, { error: 'question' });

    // only the visitor's own earlier questions, so nobody can put words in the bot's mouth
    const before = (Array.isArray(body.before) ? body.before : []).filter((x) => typeof x === 'string' && x.trim() && x.length <= MAX).slice(-2);

    const { success } = await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
    if (!success) return reply(429, { error: 'limit' });

    try {
      const out = await env.AI.run(env.MODEL, {
        messages: [{ role: 'system', content: system }, { role: 'user', content: `${before.length ? `Earlier questions, only to understand what the new one refers to: ${JSON.stringify(before)}\n` : ''}Visitor's question: ${JSON.stringify(question)}` }],
        max_tokens: 200, temperature: 0.2, chat_template_kwargs: { enable_thinking: false },
      });
      const choice = out.choices?.[0], text = String(choice?.message?.content ?? out.response ?? '').trim();
      // a cut-off answer is worse than the site's own one
      if (choice?.finish_reason === 'length') return reply(502, { error: 'long' });
      const project = text.match(/PROJECT:\s*([a-z0-9-]+)/i)?.[1].toLowerCase();
      const answer = text.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\s*PROJECT:.*$/is, '').trim();
      if (!answer) return reply(502, { error: 'empty' });
      return reply(200, { answer, project: slugs.includes(project) ? project : null });
    } catch (e) {
      console.error(e.message);
      return reply(503, { error: 'model' });
    }
  },
};
