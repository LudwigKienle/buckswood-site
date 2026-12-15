// Sign-in links and the emails that carry them. Not a route ("_" prefix).
// Used by /api/login (link on request), /api/activate (welcome mail after subscribing,
// and a link when someone with Premium buys coins by mistake).
import {SITE, signLink, stripe, activeSubscription} from './_lib.js';
import {sendMail, escapeHtml} from './_mail.js';

export function loginUrl(customer, minutes) {
  const token = signLink({c: customer, exp: Date.now() + minutes * 60000});
  return SITE + '/api/login?t=' + encodeURIComponent(token);
}

function duration(minutes) {
  return minutes >= 1440 ? `${Math.round(minutes / 1440)} days` : `${minutes} minutes`;
}

export function sendLoginLink({customer, email, minutes = 30}) {
  const url = loginUrl(customer, minutes);
  return sendMail({
    to: email,
    subject: 'Your Buckswood sign-in link',
    text: `Open this link to use your Buckswood membership in this browser:\n\n${url}\n\nThe link works for ${duration(minutes)}. If you did not ask for it, you can ignore this email.`,
    html: `<p>Open this link to use your Buckswood membership in this browser:</p><p><a href="${escapeHtml(url)}">Sign in to Buckswood</a></p><p>The link works for ${duration(minutes)}. If you did not ask for it, you can ignore this email.</p>`
  });
}

// Code for the phone apps (/api/app-login): typed into the app, so no link.
export function sendLoginCode({email, code, minutes = 15}) {
  return sendMail({
    to: email,
    subject: `Your Buckswood code: ${code}`,
    text: `Your code for the Buckswood app:\n\n${code}\n\nType it into the app. It works for ${duration(minutes)}. If you did not ask for it, you can ignore this email.`,
    html: `<p>Your code for the Buckswood app:</p><p style="font-size:28px;font-weight:700;letter-spacing:.2em;font-family:Menlo,monospace">${escapeHtml(code)}</p><p>Type it into the app. It works for ${duration(minutes)}. If you did not ask for it, you can ignore this email.</p>`
  });
}

// Sent once after a new Premium subscription: how to use Premium on a phone, tablet or TV.
export const WELCOME_DAYS = 7;
export function sendWelcome({customer, email}) {
  const url = loginUrl(customer, WELCOME_DAYS * 1440);
  const lines = [
    'Welcome to Buckswood Premium!',
    'Every episode now plays without ads and without coins in the browser you paid in.',
    'Want to watch on another phone, tablet or computer? Open this link there:',
    `It works for ${WELCOME_DAYS} days. After that, go to ${SITE}/premium, enter this email address and we send you a fresh link. Never buy coins for Premium episodes, they are already included.`,
    'Questions? Just reply to this email.'
  ];
  return sendMail({
    to: email,
    subject: 'Welcome to Buckswood Premium: watch on all your devices',
    text: [lines[0], '', lines[1], '', lines[2], url, '', lines[3], '', lines[4]].join('\n'),
    html: `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:560px">`
      + `<p><b>${escapeHtml(lines[0])}</b></p><p>${escapeHtml(lines[1])}</p><p>${escapeHtml(lines[2])}</p>`
      + `<p><a href="${escapeHtml(url)}" style="display:inline-block;padding:10px 18px;background:#111;color:#fff;border-radius:10px;text-decoration:none">Sign in on this device</a></p>`
      + `<p>${escapeHtml(lines[3])}</p><p>${escapeHtml(lines[4])}</p></div>`
  });
}

// Sent after each coin pack: the coins belong to this email, the link brings them to any browser.
export const COIN_LINK_DAYS = 30;
export function sendCoinReceipt({customer, email, added, balance}) {
  const url = loginUrl(customer, COIN_LINK_DAYS * 1440);
  const lines = [
    `${added} coins were added to your Buckswood wallet. Your balance: ${balance} coins.`,
    'Your coins are saved with this email address. If they do not show up, or you want to watch on another phone, tablet or computer, open this link there:',
    `It works for ${COIN_LINK_DAYS} days. After that, go to ${SITE}/account, enter this email address and we send you a fresh link.`,
    'Questions? Just reply to this email.'
  ];
  return sendMail({
    to: email,
    subject: `Your ${added} Buckswood coins`,
    text: [lines[0], '', lines[1], url, '', lines[2], '', lines[3]].join('\n'),
    html: `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:560px">`
      + `<p><b>${escapeHtml(lines[0])}</b></p><p>${escapeHtml(lines[1])}</p>`
      + `<p><a href="${escapeHtml(url)}" style="display:inline-block;padding:10px 18px;background:#111;color:#fff;border-radius:10px;text-decoration:none">Open my coins</a></p>`
      + `<p>${escapeHtml(lines[2])}</p><p>${escapeHtml(lines[3])}</p></div>`
  });
}

// Another Stripe customer with the same email and an active Premium subscription, if any.
export async function premiumCustomerFor(email, except) {
  if (!email) return null;
  const seen = new Set();
  for (const e of new Set([email, email.toLowerCase()])) {
    const list = await stripe('GET', '/customers', {email: e, limit: 10});
    for (const c of list.data) {
      if (c.id === except || seen.has(c.id)) continue;
      seen.add(c.id);
      const sub = await activeSubscription(c.id);
      if (sub && !sub.comp) return c;
    }
  }
  return null;
}
