// POST /api/cancel – the "Verträge hier kündigen" button (§ 312k BGB).
// Ends every active Premium subscription of that email at the end of the paid period and
// confirms receipt by email. Mail goes only to addresses Stripe knows as customers, so the
// form cannot be used to send mail to strangers.
import {configured, stripe, json, fail} from './_lib.js';
import {mailConfigured, sendMail, escapeHtml, OWNER} from './_mail.js';

const TZ = {timeZone: 'Europe/Berlin'};

export async function POST(request) {
  if (!configured()) return json({error: 'Es gibt noch keine Premium-Verträge.'}, 503);
  let body = {};
  try { body = await request.json(); } catch {}
  const typed = String(body.email || '').trim();
  const name = String(body.name || '').trim().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed)) return json({error: 'Bitte gib die E-Mail-Adresse an, mit der du Premium gebucht hast.'}, 400);
  const received = new Date();
  try {
    // Stripe matches emails exactly, so look up both the typed and the lower-case form.
    const seen = new Set(), customers = [];
    for (const email of new Set([typed, typed.toLowerCase()])) {
      const list = await stripe('GET', '/customers', {email, limit: 10});
      for (const c of list.data) if (!seen.has(c.id)) { seen.add(c.id); customers.push(c); }
    }
    let ends = null;
    const refunds = [];
    for (const c of customers) {
      const subs = await stripe('GET', '/subscriptions', {customer: c.id, status: 'active', limit: 10});
      for (const s of subs.data) {
        const early = yearlyRenewalEnd(s, received);
        const updated = early
          ? await stripe('POST', '/subscriptions/' + s.id, {cancel_at: early.at, proration_behavior: 'none'})
          : await stripe('POST', '/subscriptions/' + s.id, {cancel_at_period_end: true});
        const end = updated.cancel_at || updated.current_period_end || updated.items?.data?.[0]?.current_period_end;
        if (end && (!ends || end > ends)) ends = end;
        if (early) refunds.push({customer: c.id, email: c.email || typed, subscription: s.id, ends: early.at, share: early.share, invoice: s.latest_invoice});
      }
    }
    // Yearly plan after its first year: the rest of the paid year goes back to the customer.
    // Refunds move money, so the owner gets the amount by mail and refunds it in Stripe.
    if (refunds.length && mailConfigured()) {
      try {
        await sendMail({to: OWNER, ...refundNote(refunds)});
      } catch (err) {
        console.error('refund note failed', err);
      }
    }

    // Premium from Google Play cannot be ended here; the mail and the page say so.
    const play = customers.some(c => c.metadata?.gp_order);
    let mailed = false;
    if (customers.length && mailConfigured()) {
      try {
        await sendMail({to: customers[0].email || typed, bcc: OWNER, ...confirmation({email: typed, name, received, ends, refund: refunds.length > 0, play})});
        mailed = true;
      } catch (err) {
        console.error('cancellation mail failed', err);
      }
    }
    console.log('cancellation', {email: typed, received: received.toISOString(), found: customers.length, active: Boolean(ends), mailed});
    return json({received: received.toISOString(), ends: ends ? new Date(ends * 1000).toISOString() : null, mailed, play});
  } catch (err) {
    return fail(err);
  }
}

// § 309 Nr. 9 BGB: a contract that renews by itself may run at most a month after notice
// once its first term is over. The yearly plan's first year is binding; every later year
// ends one month after the cancellation (or at the end of the paid year, if sooner),
// and the unused part is refunded pro rata.
const DAY = 86400;
function yearlyRenewalEnd(s, received) {
  const item = s.items?.data?.[0] || {};
  if (item.price?.recurring?.interval !== 'year') return null;
  const start = item.current_period_start || s.current_period_start;
  const end = item.current_period_end || s.current_period_end;
  if (!start || !end || !s.start_date || start - s.start_date < 300 * DAY) return null; // still the first year
  const notice = new Date(received);
  notice.setUTCMonth(notice.getUTCMonth() + 1);
  const at = Math.floor(notice.getTime() / 1000);
  if (at >= end) return null;
  return {at, share: (end - at) / (end - start)};
}

function refundNote(refunds) {
  const lines = ['Kündigung eines Jahresabos nach dem ersten Jahr: bitte den nicht genutzten Teil in Stripe erstatten (Rechnung öffnen → Zahlung → Erstatten).', ''];
  for (const r of refunds) {
    lines.push(`Kunde: ${r.email} (${r.customer})`, `Abo: ${r.subscription}`, `Letzte Rechnung: ${r.invoice || '–'}`,
      `Abo endet: ${new Date(r.ends * 1000).toLocaleDateString('de-DE', {...TZ, dateStyle: 'long'})}`,
      `Zu erstatten: ${Math.round(r.share * 1000) / 10} % des zuletzt gezahlten Jahresbetrags`, '');
  }
  return {subject: 'Erstattung nötig: Jahresabo gekündigt', text: lines.join('\n'), html: lines.map(l => l ? `<p style="margin:0 0 6px">${escapeHtml(l)}</p>` : '<br>').join('')};
}

function confirmation({email, name, received, ends, refund, play}) {
  const at = received.toLocaleString('de-DE', {...TZ, dateStyle: 'long', timeStyle: 'short'}) + ' Uhr';
  const atEn = received.toLocaleString('en-GB', {...TZ, dateStyle: 'long', timeStyle: 'short'});
  const end = ends ? new Date(ends * 1000).toLocaleDateString('de-DE', {...TZ, dateStyle: 'long'}) : null;
  const endEn = ends ? new Date(ends * 1000).toLocaleDateString('en-GB', {...TZ, dateStyle: 'long'}) : null;
  const de = [
    `Hallo${name ? ' ' + name : ''},`,
    '',
    'wir haben deine Kündigung von Buckswood Premium erhalten.',
    '',
    `Eingang: ${at}`,
    `E-Mail-Adresse: ${email}`,
    'Kündigung zum: nächstmöglichen Zeitpunkt',
    end
      ? `Dein Abo endet am ${end}. Bis dahin bleibt Premium aktiv, danach wird nichts mehr abgebucht.`
      : 'Zu dieser E-Mail-Adresse war kein laufendes Premium-Abo mehr aktiv. Es wird nichts mehr abgebucht.',
    ...(refund ? ['Den bereits bezahlten Betrag für die Zeit nach dem Vertragsende erstatten wir dir anteilig auf dein Zahlungsmittel.'] : []),
    ...(play ? ['Hast du Premium in der Android-App über Google Play abgeschlossen, kündigst du dieses Abo in Google Play unter „Zahlungen & Abos“ → „Abos“. Wir können es nicht für dich beenden.'] : []),
    '',
    'Bitte bewahre diese E-Mail als Bestätigung auf. Bei Fragen antworte einfach auf diese Nachricht.'
  ];
  const en = [
    'We received your cancellation of Buckswood Premium.',
    `Received: ${atEn} (Berlin time)`,
    end ? `Your subscription ends on ${endEn}. Premium stays active until then, and you will not be charged again.` : 'There was no active Premium subscription for this email address. You will not be charged again.',
    ...(refund ? ['We will refund the part you already paid for the time after that date to your payment method.'] : []),
    ...(play ? ['If you subscribed in the Android app through Google Play, cancel that subscription in Google Play under Payments & subscriptions → Subscriptions. We cannot end it for you.'] : [])
  ];
  const footer = ['Buckswood Studios · Ludwig Maximillian Kienle · Zur Börse 12 · 10247 Berlin · https://www.buckswood.art'];
  const text = [...de, '', '—', '', ...en, '', '—', ...footer].join('\n');
  const p = lines => lines.map(l => l ? `<p style="margin:0 0 10px">${escapeHtml(l)}</p>` : '').join('');
  const html = `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:560px">${p(de)}<hr style="border:0;border-top:1px solid #ddd;margin:20px 0">${p(en)}<hr style="border:0;border-top:1px solid #ddd;margin:20px 0"><p style="margin:0;color:#666;font-size:13px">${escapeHtml(footer[0])}</p></div>`;
  return {subject: 'Deine Kündigung von Buckswood Premium ist eingegangen', text, html};
}
