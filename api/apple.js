// POST /api/apple {jws} – Premium bought in the iOS app through Apple (StoreKit 2).
// The app sends the signed transaction (jwsRepresentation). We check it ourselves, no
// Apple account key needed: the JWS carries its certificate chain (x5c), which must end in
// Apple Root CA - G3, and its signature must verify with the leaf key. Then we check that it
// is our app, our Premium product, not revoked and not expired, and answer with the same
// kind of signed session token that /api/app-login gives (Authorization: Bearer …).
// The token remembers when the subscription ends (ax); the app sends a fresh transaction
// on every start, so renewals and cancellations follow.
import crypto from 'node:crypto';
import {json, sessionToken} from './_lib.js';

export const BUNDLE_ID = 'art.buckswood.app';
export const PREMIUM_PRODUCTS = ['art.buckswood.premium.monthly'];
// SHA-256 of Apple Root CA - G3 (support.apple.com/en-us/121672).
const APPLE_ROOT_G3 = '63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:17:B3:A8:C4:88:C3:65:3E:91:79';
// Marker OIDs Apple puts in the StoreKit signing certificates (DER-encoded).
const OID_LEAF = Buffer.from('060a2a864886f76364060b01', 'hex');         // 1.2.840.113635.100.6.11.1
const OID_INTERMEDIATE = Buffer.from('060a2a864886f76364060201', 'hex'); // 1.2.840.113635.100.6.2.1

const b64url = s => Buffer.from(s, 'base64url');

export function verifyAppleJws(jws, now = Date.now()) {
  const parts = String(jws || '').split('.');
  if (parts.length !== 3) throw new Error('not a JWS');
  const header = JSON.parse(b64url(parts[0]).toString());
  if (header.alg !== 'ES256' || !Array.isArray(header.x5c) || header.x5c.length !== 3) throw new Error('unexpected header');
  const [leaf, mid, root] = header.x5c.map(c => new crypto.X509Certificate(Buffer.from(c, 'base64')));
  if (root.fingerprint256 !== APPLE_ROOT_G3) throw new Error('not signed by Apple');
  if (!mid.verify(root.publicKey) || !leaf.verify(mid.publicKey)) throw new Error('broken certificate chain');
  if (!leaf.checkIssued(mid) || !mid.checkIssued(root)) throw new Error('broken certificate chain');
  if (!leaf.raw.includes(OID_LEAF) || !mid.raw.includes(OID_INTERMEDIATE)) throw new Error('not a StoreKit certificate');
  for (const c of [leaf, mid]) if (now < Date.parse(c.validFrom) || now > Date.parse(c.validTo)) throw new Error('certificate expired');
  const ok = crypto.verify('sha256', Buffer.from(parts[0] + '.' + parts[1]), {key: leaf.publicKey, dsaEncoding: 'ieee-p1363'}, b64url(parts[2]));
  if (!ok) throw new Error('bad signature');
  return JSON.parse(b64url(parts[1]).toString());
}

export async function POST(request) {
  if (!process.env.SESSION_SECRET) return json({error: 'Not available right now.'}, 503);
  const {jws} = await request.json().catch(() => ({}));
  let t;
  try { t = verifyAppleJws(jws); } catch (err) {
    console.error('apple jws', err.message);
    return json({error: 'This purchase could not be verified.'}, 400);
  }
  if (t.bundleId !== BUNDLE_ID || !PREMIUM_PRODUCTS.includes(t.productId)) return json({error: 'Unknown product.'}, 400);
  const expires = Number(t.expiresDate) || 0;
  const active = !t.revocationDate && expires > Date.now();
  const token = sessionToken({c: null, ax: expires, ot: String(t.originalTransactionId || ''), ok: active, at: Date.now()});
  return json({ok: true, premium: active, expires: expires ? new Date(expires).toISOString() : null, token});
}
