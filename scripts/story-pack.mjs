// Encrypts a Story Chat script for the public repo (see api/_story.js).
//   STORY_KEY=<base64 32 bytes> node scripts/story-pack.mjs path/to/<series>.json
// writes api/_stories/<series>.enc. Without STORY_KEY it prints a fresh key and stops.
// Checks the script first: chapter numbers, senders, choices and conditions.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {encrypt} from '../api/_story.js';

const file = process.argv[2];
const b64 = process.env.STORY_KEY || '';
if (!b64) {
  console.log('No STORY_KEY. A new key (put it into Vercel env STORY_KEY, production):\n' + crypto.randomBytes(32).toString('base64'));
  process.exit(1);
}
const key = Buffer.from(b64, 'base64');
if (key.length !== 32) throw new Error('STORY_KEY must be 32 bytes, base64');
if (!file) throw new Error('Usage: node scripts/story-pack.mjs <series>.json');

const story = JSON.parse(fs.readFileSync(file, 'utf8'));
const problems = [];
const cast = new Set(Object.keys(story.cast || {}));
const COND = /^!?[a-z_]+(?:(?:>=|<=|==|>|<)-?\d+)?$/;
function checkMsgs(list, where) {
  (list || []).forEach((m, i) => {
    const at = where + ' #' + (i + 1);
    if (m.sys) return;
    if (m.f !== 'you' && !cast.has(m.f)) problems.push(at + ': unknown sender ' + m.f);
    if (!m.t && !m.img && !m.audio) problems.push(at + ': empty message');
    if (m.if) String(m.if).split('&&').forEach(c => {if (!COND.test(c.trim())) problems.push(at + ': bad condition ' + c)});
    if (m.audio && !/^https:\/\//.test(m.audio) && m.audio !== 'TODO') problems.push(at + ': audio must be https');
    if (m.img && !/^https:\/\//.test(m.img) && m.img !== 'TODO') problems.push(at + ': img must be https');
  });
}
let last = 6;
for (const c of story.chapters || []) {
  if (c.n !== last + 1) problems.push('chapter ' + c.n + ' follows ' + last);
  last = c.n;
  checkMsgs(c.msgs, 'ch' + c.n);
  if (c.choice) c.choice.opts.forEach((o, j) => checkMsgs(o.msgs, 'ch' + c.n + ' option ' + (j + 1)));
  checkMsgs(c.after, 'ch' + c.n + ' after');
}
const todo = JSON.stringify(story).split('"TODO"').length - 1;
if (problems.length) {console.error(problems.join('\n')); process.exit(1)}
fs.writeFileSync(new URL('../api/_stories/' + story.id + '.enc', import.meta.url), encrypt(story, key) + '\n');
console.log('Packed ' + story.id + ': ' + story.chapters.length + ' chapters' + (todo ? ', ' + todo + ' media still TODO' : ''));
