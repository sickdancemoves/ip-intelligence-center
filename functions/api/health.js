// functions/api/health.js
// Cheap health endpoint — useful for uptime monitoring without touching Anthropic.

export async function onRequest({ env }) {
  return new Response(JSON.stringify({
    ok: true,
    has_anthropic_key: Boolean(env.ANTHROPIC_API_KEY),
    has_ratelimit: Boolean(env.RATELIMIT),
    has_chatlog: Boolean(env.CHATLOG),
    has_ai_gateway: Boolean(env.AI_GATEWAY_URL),
    ts: new Date().toISOString(),
  }), { headers: { 'Content-Type': 'application/json' } });
}
