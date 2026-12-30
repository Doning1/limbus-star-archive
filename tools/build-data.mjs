import fs from 'node:fs';
import path from 'node:path';

const PROJECT = path.resolve(import.meta.dirname, '..');
const BASE = 'https://limbuscompany.tools';
const data = JSON.parse(fs.readFileSync(path.join(PROJECT, 'data', 'identities.json'), 'utf8'));
const ids = data.identities;

const tasks = [];
const add = (urlPath, outRel) => tasks.push({ urlPath, outRel });

const sinKeys = new Set(Object.keys(data.meta.sinColors));
const coinKeys = new Set();
const kwIcons = new Set();
const skillIcons = new Set();
const atkKeys = new Set(['slash', 'penetrate', 'hit']);
const defKeys = new Set(['guard', 'evade', 'counter']);

for (const id of ids) {
  add(`/img/id/thumb/${id.id}.webp`, `assets/thumbs/${id.id}.webp`);
  add(`/img/id/cg/${id.id}.webp`, `assets/cg/${id.id}.webp`);
  for (const sk of [...id.skills, ...id.defenses]) {
    if (sk.icon) skillIcons.add(sk.icon);
    (sk.coinTypes || []).forEach(c => coinKeys.add(c));
    (sk.coinEffects || []).forEach(c => c.coin && coinKeys.add(c.coin));
    if (sk.sinKey) sinKeys.add(sk.sinKey);
  }
  for (const k of id.keywords) if (k.icon) kwIcons.add(k.icon);
}
for (const k of sinKeys) add(`/img/ui/sin/${k}.webp`, `assets/ui/sin/${k}.webp`);
for (const s of data.meta.sinners) add(`/img/ui/sinner/${s.id}.webp`, `assets/ui/sinner/${s.id}.webp`);
for (const t of atkKeys) add(`/img/ui/atk/${t}.webp`, `assets/ui/atk/${t}.webp`);
for (const t of defKeys) add(`/img/ui/def/${t}.webp`, `assets/ui/def/${t}.webp`);
for (const c of coinKeys) add(`/img/ui/coin/${c}.webp`, `assets/ui/coin/${c}.webp`);
for (const k of kwIcons) add(`/img/status/${k}.webp`, `assets/ui/status/${k}.webp`);
for (const s of skillIcons) add(`/img/skill/${s}`, `assets/skills/${s}`);

console.log('tasks', tasks.length, 'skillIcons', skillIcons.size, 'coins', [...coinKeys], 'kwIcons', [...kwIcons], 'sins', [...sinKeys]);

let done = 0, failed = [], bytes = 0;
const queue = [...tasks];
async function fetchOne(t) {
  const out = path.join(PROJECT, t.outRel);
  if (fs.existsSync(out) && fs.statSync(out).size > 200) { bytes += fs.statSync(out).size; done++; return; }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const r = await fetch(BASE + t.urlPath, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(out, buf);
      bytes += buf.length; done++; return;
    } catch (e) {
      if (attempt === 3) failed.push(t.urlPath + ' :: ' + e.message);
      else await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
    }
  }
}
async function worker() { while (queue.length) { const t = queue.shift(); await fetchOne(t); if (done % 100 === 0 && done) console.log('ok', done, '/', tasks.length, (bytes/1048576).toFixed(1) + 'MB'); } }
await Promise.all(Array.from({ length: 8 }, worker));
console.log('DONE', done, 'failed', failed.length, (bytes / 1048576).toFixed(1) + 'MB');
if (failed.length) console.log(failed.slice(0, 30).join('\n'));

// write data.js (embeddable, works from file://)
fs.mkdirSync(path.join(PROJECT, 'js'), { recursive: true });
fs.writeFileSync(path.join(PROJECT, 'js', 'data.js'), '/* 림버스 컴퍼니 별 인격사전 – 자동 생성 데이터 (원본: limbuscompany.tools 한국어 인격 도감) */\nwindow.LIMBUS_DATA = ' + JSON.stringify(data) + ';\n', 'utf8');
console.log('data.js written', (fs.statSync(path.join(PROJECT, 'js', 'data.js')).size / 1024).toFixed(0) + 'KB');
