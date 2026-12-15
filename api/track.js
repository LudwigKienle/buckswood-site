// POST /api/track – browser events of the Meta Pixel, mirrored to the Conversions API with the
// same event ID (Meta keeps one of the two). Sent by assets/meta-pixel.js with sendBeacon.
// Purchases are not taken here: they only go out from /api/activate after Stripe confirms them.
import {allowed, sendBrowserEvent, metaConfigured} from './_meta.js';

const NAMES = /^(PageView|ViewContent|EpisodeLocked|UnlockContent|EpisodeCompleted|CompleteRegistration|InitiateCheckout|Lead)$/;

export async function POST(request) {
  let e;
  try { e = JSON.parse(await request.text()); } catch { return new Response(null, {status: 400}); }
  if (!e || typeof e !== 'object' || !NAMES.test(e.name) || typeof e.id !== 'string' || e.id.length > 80) {
    return new Response(null, {status: 400});
  }
  if (!metaConfigured() || !allowed(request, e.mc)) return new Response(null, {status: 204});
  const params = e.params && typeof e.params === 'object' && !Array.isArray(e.params) ? e.params : {};
  const custom = {};
  for (const [k, v] of Object.entries(params).slice(0, 12)) {
    if (/^[a-z_]{1,40}$/.test(k) && (typeof v === 'number' || (typeof v === 'string' && v.length <= 200) ||
      (Array.isArray(v) && v.length <= 10 && v.every(x => typeof x === 'string' && x.length <= 100)))) custom[k] = v;
  }
  const url = typeof e.url === 'string' && /^https:\/\/(www\.)?buckswood\.art\//.test(e.url) ? e.url.slice(0, 500) : undefined;
  await sendBrowserEvent(request, {name: e.name, id: e.id, url, params: custom, fbp: e.fbp, fbc: e.fbc});
  return new Response(null, {status: 204});
}
