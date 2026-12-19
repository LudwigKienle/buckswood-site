// GET /api/mac-download – the Mac app (DMG) is a Premium perk.
// Members with an active subscription are sent to the file (env MAC_DMG_URL overrides
// the notarized build in downloads/, whose path is not linked anywhere else);
// everyone else lands on /apps, which explains how to get Premium.
import {readSession} from './_lib.js';

export function GET(request) {
  const session = readSession(request);
  const url = process.env.MAC_DMG_URL || '/downloads/06cf1ed818f808a6/Buckswood-1.0.dmg';
  if (!session || !session.ok) return Response.redirect(new URL('/apps?locked=mac', request.url), 302);
  if (!url) return Response.redirect(new URL('/apps?soon=mac', request.url), 302);
  return new Response(null, {status: 302, headers: {Location: new URL(url, request.url).href, 'Cache-Control': 'no-store'}});
}
