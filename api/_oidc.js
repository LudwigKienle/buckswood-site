// Checks the OIDC token Vercel gives to a deployment (https://vercel.com/docs/oidc/api). Files starting
// with "_" are not routes. Allowed is exactly one caller: the ELAT intranet in production.
import crypto from 'node:crypto';

const TEAM = 'ludwig-kienles-projects';
const ISSUER = 'https://oidc.vercel.com/' + TEAM;
const CALLER = {
  sub: `owner:${TEAM}:project:elat-intranet:environment:production`,
  project_id: 'prj_TOmshfXrTEkm8GFdvAFTx8NUnQFt' // a renamed or new project cannot take the name over
};
const LEEWAY = 60; // seconds
let keys = null, keysAt = 0;

async function publicKey(kid) {
  // Fetch again after an hour, or once a minute at most when Vercel signs with a key not seen yet.
  const age = Date.now() - keysAt;
  if (!keys || age > 3600e3 || (!keys.some(k => k.kid === kid) && age > 60e3)) {
    const res = await fetch(ISSUER + '/.well-known/jwks', {signal: AbortSignal.timeout(5000)});
    if (!res.ok) throw new Error('JWKS ' + res.status);
    keys = (await res.json()).keys || [];
    keysAt = Date.now();
  }
  return keys.find(k => k.kid === kid && k.kty === 'RSA');
}

const part = s => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));

export async function verifyVercelToken(token) {
  const [h, p, sig] = token.split('.');
  let head, claims;
  try { head = part(h); claims = part(p); } catch { return false; }
  if (!head || !claims || head.alg !== 'RS256' || typeof head.kid !== 'string') return false;
  const now = Date.now() / 1000;
  if (claims.iss !== ISSUER || claims.aud !== 'https://vercel.com/' + TEAM) return false;
  if (claims.sub !== CALLER.sub || claims.project_id !== CALLER.project_id) return false;
  if (!(claims.exp > now - LEEWAY) || claims.nbf > now + LEEWAY) return false;
  const jwk = await publicKey(head.kid);
  if (!jwk) return false;
  return crypto.verify('RSA-SHA256', Buffer.from(h + '.' + p), crypto.createPublicKey({key: jwk, format: 'jwk'}), Buffer.from(sig, 'base64url'));
}
