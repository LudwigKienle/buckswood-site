// GET /api/geo – does this viewer need consent before the Meta Pixel runs (EEA, UK, Switzerland)?
// assets/meta-pixel.js asks this, because Google's consent message does not run on every page or in every browser.
import {needsConsent} from './_meta.js';

export function GET(request) {
  return new Response(JSON.stringify({consent: needsConsent(request)}), {
    headers: {'Content-Type': 'application/json', 'Cache-Control': 'private, no-store'}
  });
}
