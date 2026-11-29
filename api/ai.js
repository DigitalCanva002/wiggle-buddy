// Wiggle Buddy vision helper: sends a picture sheet + instructions to a vision AI through Vercel AI Gateway.
// Auth: the deployment's own OIDC token (no secret key in the code). Free tier: $5 of credits every 30 days.
const MODELS = ['anthropic/claude-haiku-5.5', 'google/gemini-3.5-flash-lite', 'alibaba/qwen3.7-flash'];
const MAX_BYTES = 3_500_000;

function okOrigin(req) {
  const o = req.headers.origin || req.headers.referer || '';
  return !o || /^https:\/\/wiggle-buddy[a-z0-9-]*\.vercel\.app/.test(o) || /^http:\/\/localhost(:\d+)?/.test(o);
}
function pickJson(text) {
  if (!text) return null;
  const t = text.replace(/```json|```/g, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ ok: true, models: MODELS });
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!okOrigin(req)) return res.status(403).json({ error: 'not allowed' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const prompt = String(body.prompt || '').slice(0, 8000);
  const images = Array.isArray(body.images) ? body.images.slice(0, 3) : [];
  if (!prompt) return res.status(400).json({ error: 'no prompt' });
  if (images.some(u => typeof u !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(u))) return res.status(400).json({ error: 'bad image' });
  if (images.reduce((s, u) => s + u.length, 0) > MAX_BYTES) return res.status(413).json({ error: 'pictures too big' });
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!token) return res.status(503).json({ error: 'AI is not connected on this site yet', code: 'no_token' });
  const content = [{ type: 'text', text: prompt }, ...images.map(u => ({ type: 'image_url', image_url: { url: u } }))];
  let last = null;
  for (const model of MODELS) {
    try {
      const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ model, max_tokens: 4000, temperature: 0, messages: [{ role: 'user', content }] }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { last = { status: r.status, model, error: (j.error && (j.error.message || j.error.type)) || 'error' }; if (r.status === 401 || r.status === 403) break; continue; }
      const text = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      const data = pickJson(typeof text === 'string' ? text : Array.isArray(text) ? text.map(p => p.text || '').join('') : '');
      if (data) return res.status(200).json({ model, data });
      last = { status: 502, model, error: 'answer was not JSON' };
    } catch (e) { last = { status: 502, model, error: String(e && e.message || e) }; }
  }
  const code = last && /credit card on file|add a card/i.test(last.error) ? 'needs_card' : last && (last.status === 402 || /credit|balance|payment/i.test(last.error)) ? 'no_credits' : last && last.status === 429 ? 'rate_limited' : 'failed';
  return res.status(last && last.status >= 400 ? last.status : 502).json({ error: last ? last.error : 'failed', code, model: last && last.model });
};
