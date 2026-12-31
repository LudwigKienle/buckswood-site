// POST /api/delete-account – account deletion for the apps and /delete-account.
//   {confirm: true}  with a session (app or browser): deletes that account right away
//   {email}          emails a confirmation link to the address, if it has an account.
//                    Always answers the same way, so nobody can test who is a customer.
//   {token}          from the emailed link: deletes everything stored under that address
// Google Play and Apple require this (see app/README.md).
import {configured, readSession, stripe, json, fail, SITE, signDelete, verifyDelete, clearedCookie} from './_lib.js';
import {deleteAccount} from './_delete.js';
import {mailConfigured, sendMail, escapeHtml} from './_mail.js';

const LINK_MINUTES = 60;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const UNAVAILABLE = 'This is not available right now. Please write to support@buckswood.art and we delete your account.';

export async function POST(request) {
  if (!configured()) return json({error: UNAVAILABLE}, 503);
  const body = await request.json().catch(() => ({}));
  try {
    if (body.token) {
      const t = verifyDelete(body.token);
      if (!t || !t.c || !(Date.now() < t.exp)) return json({error: 'This link has expired. Please request a new one.'}, 401);
      return await gone(await deleteAccount(t.c, true));
    }
    if (body.confirm === true) {
      const session = readSession(request);
      if (!session || !session.c) return json({error: 'You are not signed in.'}, 401);
      const r = await deleteAccount(session.c, false);
      if (r.rest && mailConfigured()) await sendLink(r.other, r.email).catch(err => console.error('delete link failed', err));
      return await gone(r);
    }
    const email = String(body.email || '').trim();
    if (!EMAIL.test(email)) return json({error: 'Please enter a valid email address.'}, 400);
    if (!mailConfigured()) return json({error: UNAVAILABLE}, 503);
    for (const e of new Set([email, email.toLowerCase()])) {
      const list = await stripe('GET', '/customers', {email: e, limit: 1});
      if (list.data[0]) { await sendLink(list.data[0].id, list.data[0].email || email); break; }
    }
    return json({ok: true, message: 'If this email has a Buckswood account, a confirmation link is on its way. Check your inbox.'});
  } catch (err) {
    return fail(err);
  }
}

async function gone(r) {
  if (r.email && mailConfigured()) await sendDone(r).catch(err => console.error('delete mail failed', err));
  return json({ok: true, deleted: true, rest: r.rest, play: r.play}, 200, {'Set-Cookie': clearedCookie()});
}

function sendLink(customer, email) {
  const url = SITE + '/delete-account?t=' + encodeURIComponent(signDelete({c: customer, exp: Date.now() + LINK_MINUTES * 60000}));
  return sendMail({
    to: email,
    subject: 'Confirm: delete your Buckswood account',
    text: `Open this link to delete everything stored under this email address: coins, unlocked episodes and Premium.\n\n${url}\n\nThe link works for ${LINK_MINUTES} minutes. If you did not ask for it, ignore this email and nothing happens.`,
    html: `<p>Open this link to delete everything stored under this email address: coins, unlocked episodes and Premium.</p><p><a href="${escapeHtml(url)}">Delete my Buckswood account</a></p><p>The link works for ${LINK_MINUTES} minutes. If you did not ask for it, ignore this email and nothing happens.</p>`
  });
}

function sendDone({email, play, rest}) {
  const lines = ['Your Buckswood account was deleted. Your coins and unlocked episodes are gone, and a Premium subscription bought on buckswood.art has ended. You will not be charged again.',
    ...(rest ? ['There are more purchases under this email address. We sent you a separate link to delete them too.'] : []),
    ...(play ? ['Your Premium subscription from Google Play is still running. Cancel it in Google Play under Payments & subscriptions, we cannot end it for you.'] : []),
    'We keep records of payments as long as tax law requires. Questions? Just reply to this email.'];
  return sendMail({to: email, subject: 'Your Buckswood account was deleted', text: lines.join('\n\n'), html: lines.map(l => `<p>${escapeHtml(l)}</p>`).join('')});
}
