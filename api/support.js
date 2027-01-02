// POST /api/support – the "Help & contact" form in the phone apps.
// Sends one email to us (SUPPORT_TO, default: the owner); "Reply" goes to the viewer.
// Nothing is stored here, and no mail goes to the address typed into the form, so the
// form cannot be used to send mail to strangers.
// The facts about the account and the purchase come from our own session and from Google,
// never from the form. The address in the form is unverified: the mail says so, because it
// must not be enough to get money back or someone else's account.
import {json, SITE, readSession} from './_lib.js';
import {readWallet} from './_wallet.js';
import {verifyPlay} from './_play.js';
import {mailConfigured, sendMail, escapeHtml, OWNER} from './_mail.js';

const EMAIL = /^[^\s@<>",;]{1,64}@[^\s@<>",;]{1,190}\.[^\s@<>",;]{2,}$/;
// Same ids as TOPICS in app/www/app.js.
const TOPICS = {purchase: 'Premium oder Coins', video: 'Video läuft nicht', account: 'Anmeldung oder Konto', other: 'Etwas anderes'};
const PLATFORMS = {android: 'Android', ios: 'iPhone/iPad', web: 'Browser'};
const ADDRESS = 'support@buckswood.art';

// At most five messages an hour per visitor. Kept in memory, so it is only a brake.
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

// What helps to answer. A failure here must never stop the message itself.
async function facts(request, body) {
  const rows = [];
  const session = readSession(request);
  if (session && session.c) {
    const w = await readWallet(session.c).catch(() => null);
    if (w && !w.deleted) rows.push(['Konto in der App', `${w.email || 'ohne E-Mail'}, ${w.coins} Coins, Stripe-Kunde ${session.c}`]);
  }
  if (body.purchaseToken) {
    const v = await verifyPlay(body.purchaseToken).catch(() => null);
    if (v && !v.error) rows.push(['Abo bei Google Play', `${v.order}, ${v.active ? 'aktiv' : 'nicht aktiv'}${v.expires ? ', bezahlt bis ' + new Date(v.expires).toISOString().slice(0, 10) : ''}`]);
  }
  return rows;
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return json({error: `Something was missing. Please try again, or email ${ADDRESS}.`}, 400);
  const email = line(body.email, 260), message = String(body.message ?? '').trim().slice(0, 4000);
  if (!Object.hasOwn(TOPICS, String(body.topic))) return json({error: 'Please choose a topic.'}, 400);
  if (!message) return json({error: 'Please write a short message.'}, 400);
  if (!EMAIL.test(email)) return json({error: 'Please enter a valid email address.'}, 400);
  if (tooMany(request.headers.get('x-real-ip') || 'unknown')) return json({error: `That was a lot of messages in a short time. Please email ${ADDRESS}.`}, 429);
  if (!mailConfigured()) return json({error: `This is not available right now. Please email ${ADDRESS}.`}, 503);

  const topic = TOPICS[body.topic];
  const platform = Object.hasOwn(PLATFORMS, String(body.platform)) ? PLATFORMS[body.platform] : 'unbekannt';
  const rows = [['Thema', topic], ['Nachricht', message], ['E-Mail für die Antwort', email],
    ['App', `${platform} ${line(body.version, 20)}`.trim()], ...await facts(request, body)];
  const note = `Gesendet aus der Buckswood-App (${SITE}). Mit „Antworten“ schreibst du direkt an ${email}. Diese Adresse ist ungeprüft: vor einer Erstattung oder Kontoauskunft mit Stripe oder Google Play abgleichen.`;
  try {
    await sendMail({
      to: process.env.SUPPORT_TO || OWNER,
      replyTo: email,
      subject: `App-Support: ${topic}`,
      text: [...rows.map(([k, v]) => `${k}: ${v}`), '', note].join('\n'),
      html: `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:600px">${rows.map(([k, v]) => `<p style="margin:0 0 10px"><b>${k}</b><br><span style="white-space:pre-wrap">${escapeHtml(v)}</span></p>`).join('')}<p style="color:#666;font-size:13px">${escapeHtml(note)}</p></div>`
    });
    return json({ok: true});
  } catch (err) {
    console.error('support mail failed', err);
    return json({error: `Your message could not be sent. Please try again, or email ${ADDRESS}.`}, 502);
  }
}
