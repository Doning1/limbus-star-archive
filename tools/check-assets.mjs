import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8');
const data = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));
const ids = data.identities;
const need = new Set();
const add = p => { if (p) need.add(p.replace(/\\/g, '/')); };

for (const it of ids) {
  add(it.image.thumb); add(it.image.cg);
  for (const k of it.keywords || []) if (k.icon) add('assets/ui/status/' + k.icon + '.webp');
  for (const k of it.skillSins || []) add('assets/ui/sin/' + k + '.webp');
  for (const s of [...it.skills, ...it.defenses]) {
    add('assets/skills/' + s.icon);
    if (s.sinKey) add('assets/ui/sin/' + s.sinKey + '.webp');
    if (s.typeKey) add('assets/ui/' + (['guard', 'evade', 'counter'].includes(s.typeKey) ? 'def' : 'atk') + '/' + s.typeKey + '.webp');
    for (const c of s.coinTypes || []) add('assets/ui/coin/' + c + '.webp');
    for (const c of s.coinEffects || []) if (c.coin) add('assets/ui/coin/' + c.coin + '.webp');
  }
  for (const p of it.passives || []) for (const s of p.sins || []) add('assets/ui/sin/' + s.key + '.webp');
  add('assets/ui/sinner/' + it.sinnerId + '.webp');
  for (const r of it.resistances || []) add('assets/ui/atk/' + r.key + '.webp');
}
for (const s of data.meta.sinners) add('assets/ui/sinner/' + s.id + '.webp');
for (const k of Object.keys(data.meta.sinColors || {})) add('assets/ui/sin/' + k + '.webp');
need.add('assets/fonts/cinzel-latin.woff2');

let missing = [];
for (const p of need) if (!fs.existsSync(path.join(ROOT, p))) missing.push(p);
console.log('asset refs:', need.size, 'missing:', missing.length, missing.slice(0, 20));

// scan app.js for static asset path literals
const app = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
const lits = [...app.matchAll(/assets\/[A-Za-z0-9_\-./]+/g)].map(m => m[0]);
console.log('app.js asset literals:', [...new Set(lits)].join(', '));

// any absolute URLs loaded as resources in html/css/js?
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
for (const [name, txt] of [['index.html', html], ['style.css', css], ['app.js', app]]) {
  const hits = [...txt.matchAll(/(?:src|href|url\()\s*=?\s*["']?(https?:)?\/\/[^"'\s)]+/g)].map(m => m[0]);
  console.log(name, 'external resource-like refs:', hits.length, hits.slice(0, 5));
}
const counts = { skills: 0, thumbs: 0, cg: 0 };
for (const it of ids) { counts.skills += it.skills.length + it.defenses.length; counts.thumbs += 1; counts.cg += 1; }
console.log('expected counts', counts);
const skillFiles = [];
function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else skillFiles.push(path.relative(path.join(ROOT, 'assets/skills'), p).replace(/\\/g, '/')); } }
walk(path.join(ROOT, 'assets/skills'));
console.log('skill files:', skillFiles.length, 'thumb files:', fs.readdirSync(path.join(ROOT, 'assets/thumbs')).length, 'cg files:', fs.readdirSync(path.join(ROOT, 'assets/cg')).length);
console.log('unused skill files:', skillFiles.filter(f => !need.has('assets/skills/' + f)).slice(0, 10));
