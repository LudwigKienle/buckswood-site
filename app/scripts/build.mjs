// Copies what the app bundles from the website into www/:
//   catalog.json  fallback catalog (the app loads the live one from buckswood.art on start)
//   fonts, logo   same look as the site
// Run before `cap sync` (npm run sync does both).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const app = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const site = path.dirname(app);
const www = path.join(app, 'www');
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), {recursive: true}); fs.copyFileSync(from, to); };

copy(path.join(site, 'catalog.json'), path.join(www, 'catalog.json'));
copy(path.join(site, 'assets/mark.png'), path.join(www, 'mark.png'));
for (const f of ['inter-latin.woff2', 'cormorant-garamond-latin.woff2']) copy(path.join(site, 'assets/fonts', f), path.join(www, 'fonts', f));
const n = JSON.parse(fs.readFileSync(path.join(www, 'catalog.json'), 'utf8')).series.length;
console.log(`www/ ready: catalog with ${n} series, fonts, logo`);
