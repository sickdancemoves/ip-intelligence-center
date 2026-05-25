// functions/api/chat.js
// Cloudflare Pages Function: POST /api/chat
// Env: ANTHROPIC_API_KEY (secret)
// Optional bindings: RATELIMIT (KV), CHATLOG (KV), AI_GATEWAY_URL (var)

const SYSTEM_TEMPLATE = `You are the IP Intelligence Center analyst for Dindix, LaFinteca's new Brazilian Instituição de Pagamento (Payment Institution).

You have access to internal research consolidated from 21 source documents plus a Confluence product specs page. Below is the canonical index of what we know:

<MANIFEST>
__MANIFEST__
</MANIFEST>

<RETRIEVED_DATA>
__RETRIEVED__
</RETRIEVED_DATA>

Rules:
- Cite source files when you make claims (use the source_file or source_files field from the data).
- If asked about something not in the data, say so explicitly and offer to research. Do not fabricate.
- Be concise. Use bullet points and tables where they aid scannability.
- When asked to compare a competitor not in our data, use what you publicly know but explicitly flag that it isn't from our internal research.
- The brand foundation is the canonical voice — when discussing Dindix itself, reflect its no-go list (no emojis, no celebrity, no empreendedor mythology, no simplifica/descomplica/voar) and its Piauí register (specialist-challenger, peer-to-peer by shared craft).`;

const MODEL_MAP = {
  sonnet: 'claude-sonnet-4-6',
  opus:   'claude-opus-4-7',
};

async function rateLimit(env, ip) {
  if (!env.RATELIMIT) return { allowed: true };
  const bucket = Math.floor(Date.now() / (60 * 60 * 1000)); // hourly
  const key = 'rl:' + ip + ':' + bucket;
  const cur = parseInt((await env.RATELIMIT.get(key)) || '0', 10);
  if (cur >= 15) return { allowed: false, retryAfter: 3600 };
  await env.RATELIMIT.put(key, String(cur + 1), { expirationTtl: 3700 });
  return { allowed: true };
}

function pickSection(manifest, messages) {
  const last = (messages[messages.length - 1]?.content || '').toLowerCase();
  let best = { id: null, score: 0 };
  for (const [id, s] of Object.entries(manifest.sections || {})) {
    if (s.missing) continue;
    const haystack = ((s.summary || '') + ' ' + (s.title || '') + ' ' + id).toLowerCase();
    let score = 0;
    for (const w of last.split(/\W+/)) {
      if (w.length >= 4 && haystack.indexOf(w) >= 0) score++;
    }
    if (score > best.score) best = { id, score };
  }
  return best.id || Object.keys(manifest.sections || {})[0];
}

async function loadContext(request, hint, messages) {
  const url = new URL(request.url);
  const origin = url.origin;
  const manifest = await fetch(origin + '/data/manifest.json').then(r => r.json()).catch(() => ({ sections: {}, documents: [] }));
  const sectionId = hint || pickSection(manifest, messages);
  const file = manifest.sections?.[sectionId]?.data_file;
  let section = null;
  if (file) section = await fetch(origin + '/' + file).then(r => r.json()).catch(() => null);
  return { manifest, section, sectionId };
}

export async function onRequestPost({ request, env }) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const rl = await rateLimit(env, ip);
  if (!rl.allowed) {
    return new Response('Rate limit exceeded — try again in an hour.', {
      status: 429,
      headers: { 'Retry-After': String(rl.retryAfter) },
    });
  }
  if (!env.ANTHROPIC_API_KEY) {
    return new Response('Server misconfigured (no ANTHROPIC_API_KEY set).', { status: 500 });
  }

  let body;
  try { body = await request.json(); } catch { return new Response('Bad JSON', { status: 400 }); }
  const { messages, model = 'sonnet', section_hint } = body || {};
  if (!Array.isArray(messages) || !messages.length) {
    return new Response('messages required', { status: 400 });
  }

  const { manifest, section } = await loadContext(request, section_hint, messages);
  const system = SYSTEM_TEMPLATE
    .replace('__MANIFEST__', JSON.stringify(manifest.sections || {}, null, 2))
    .replace('__RETRIEVED__', section ? JSON.stringify(section, null, 2) : '(no specific section retrieved)');

  const upstreamUrl = env.AI_GATEWAY_URL
    ? env.AI_GATEWAY_URL + '/v1/messages'
    : 'https://api.anthropic.com/v1/messages';

  const upstream = await fetch(upstreamUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL_MAP[model] || MODEL_MAP.sonnet,
      max_tokens: 2048,
      stream: true,
      system,
      messages,
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const errText = await upstream.text().catch(() => '');
    return new Response('Upstream error (' + upstream.status + '): ' + errText, { status: 502 });
  }

  // Convert Anthropic SSE -> plain text stream of deltas
  const { readable, writable } = new TransformStream();
  (async () => {
    const writer = writable.getWriter();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    const reader = upstream.body.getReader();
    let buf = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          if (!line.startsWith('data:')) continue;
          const json = line.slice(5).trim();
          if (!json || json === '[DONE]') continue;
          try {
            const evt = JSON.parse(json);
            if (evt.type === 'content_block_delta' && evt.delta && evt.delta.text) {
              await writer.write(encoder.encode(evt.delta.text));
            }
          } catch {}
        }
      }
    } finally {
      try { await writer.close(); } catch {}
    }
  })();

  // Best-effort log
  if (env.CHATLOG) {
    env.CHATLOG.put('log:' + Date.now() + ':' + ip, JSON.stringify({ messages, model }), { expirationTtl: 60 * 60 * 24 * 30 }).catch(() => {});
  }

  return new Response(readable, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
