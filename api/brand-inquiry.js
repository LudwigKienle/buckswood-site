// POST /api/brand-inquiry – the form on /brands (brand deals and affiliate requests).
// Sends one email to us (BRANDS_TO, default: the owner); "Reply" goes straight to the brand.
// Nothing is stored here, and no mail goes to the address typed into the form, so the
// form cannot be used to send mail to strangers.
import {json, SITE} from './_lib.js';
import {mailConfigured, sendMail, escapeHtml, OWNER} from './_mail.js';

const EMAIL = /^[^\s@<>",;]{1,64}@[^\s@<>",;]{1,190}\.[^\s@<>",;]{2,}$/;
// Same values as the form in brands.html.
const TYPES = {
  product: 'Product in a story', series: 'Branded series', reel: 'Instagram Reel',
  affiliate: 'Affiliate', other: 'Something else / not sure'
};
const BUDGETS = {
  lt5: 'Under $5,000', '5-15': '$5,000 – $15,000', '15-50': '$15,000 – $50,000',
  gt50: 'Over $50,000', commission: 'Commission only', open: 'Not decided yet'
};
const RETRY = `Please try again, or email us at ${OWNER}.`;

// At most five requests an hour per visitor. Kept in memory, so it is only a brake.
const HOUR = 3600000, LIMIT = 5, seen = new Map();
function tooMany(ip) {
  const now = Date.now();
  for (const [k, times] of seen) if (now - times[times.length - 1] > HOUR) seen.delete(k);
  const times = (seen.get(ip) || []).filter(t => now - t < HOUR);
  if (times.length >= LIMIT) return true;
  seen.set(ip, [...times, now]);
  return false;
}

const line = (v, max) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return json({error: 'Something was missing. ' + RETRY}, 400);
  // "fax" is hidden from people. Bots fill it in; they get a friendly answer and no mail is sent.
  if (body.fax) return json({ok: true});

  const company = line(body.company, 120), name = line(body.name, 120), email = line(body.email, 260);
  const website = line(body.website, 200);
  const message = String(body.message ?? '').trim().slice(0, 4000);
  const types = (Array.isArray(body.types) ? body.types : []).filter(t => Object.hasOwn(TYPES, t)).map(t => TYPES[t]);
  const budget = Object.hasOwn(BUDGETS, body.budget) ? BUDGETS[body.budget] : 'Not given';
  if (!company) return json({error: 'Please enter your company or brand.', field: 'company'}, 400);
  if (!name) return json({error: 'Please enter your name.', field: 'name'}, 400);
  if (!EMAIL.test(email)) return json({error: 'Please enter a valid email address.', field: 'email'}, 400);
  if (!types.length) return json({error: 'Please choose at least one type of partnership.', field: 'types'}, 400);
  if (tooMany(request.headers.get('x-real-ip') || 'unknown')) return json({error: `That was a lot of requests in a short time. Please email us at ${OWNER}.`}, 429);
  if (!mailConfigured()) return json({error: 'The form is not available right now. ' + RETRY}, 503);

  const rows = [['Firma', company], ['Name', name], ['E-Mail', email], ['Website', website || '–'],
    ['Art der Zusammenarbeit', [...new Set(types)].join(', ')], ['Budget', budget], ['Nachricht', message || '–']];
  const note = `Gesendet über ${SITE}/brands. Mit „Antworten“ schreibst du direkt an ${email}. Die Angaben sind ungeprüft.`;
  try {
    await sendMail({
      to: process.env.BRANDS_TO || OWNER,
      replyTo: email,
      subject: `Brand-Anfrage: ${company}`,
      text: [...rows.map(([k, v]) => `${k}: ${v}`), '', note].join('\n'),
      html: `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:600px">${rows.map(([k, v]) => `<p style="margin:0 0 10px"><b>${k}</b><br><span style="white-space:pre-wrap">${escapeHtml(v)}</span></p>`).join('')}<p style="color:#666;font-size:13px">${escapeHtml(note)}</p></div>`
    });
    return json({ok: true});
  } catch (err) {
    console.error('brand inquiry mail failed', err);
    return json({error: 'Your request could not be sent. ' + RETRY}, 502);
  }
}
