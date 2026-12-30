import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8');
const json = src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1);
const data = JSON.parse(json);
const ids = data.identities;
console.log('total', ids.length, 'meta.total', data.meta.total, 'rarityCounts', JSON.stringify(data.meta.rarityCounts));

// dims via webp VP8/VP8L/VP8X parser
function webpDims(file) {
  const b = fs.readFileSync(file);
  const riff = b.toString('ascii', 0, 4), webp = b.toString('ascii', 8, 12), chunk = b.toString('ascii', 12, 16);
  if (riff !== 'RIFF' || webp !== 'WEBP') return null;
  if (chunk === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (chunk === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  return { chunk };
}
for (const kind of ['thumbs', 'cg']) {
  const f = path.join(ROOT, 'assets', kind, ids[0].id + '.webp');
  console.log(kind, ids[0].id, webpDims(f), fs.statSync(f).size);
}
let dimSets = { thumbs: {}, cg: {} };
for (const id of ids) {
  for (const kind of ['thumbs', 'cg']) {
    const f = path.join(ROOT, 'assets', kind, id.id + '.webp');
    if (!fs.existsSync(f)) { console.log('MISSING', kind, id.id); continue; }
    const d = webpDims(f); const k = d ? d.w + 'x' + d.h : 'bad';
    dimSets[kind][k] = (dimSets[kind][k] || 0) + 1;
  }
}
console.log('thumb dims', JSON.stringify(dimSets.thumbs));
console.log('cg dims', JSON.stringify(dimSets.cg));

// checks
const issues = [];
const allSins = new Set();
const kwCounts = {};
const noEffects = { count: 0, names: [] };
let multiDef = 0;
let noVoice = 0;
const emptyDates = [];
for (const it of ids) {
  if (!it.releaseDate) emptyDates.push(it.id);
  if (it.defenses.length > 1) multiDef++;
  if (!it.voice || !it.voice.length) noVoice++;
  (it.keywords || []).forEach(k => { kwCounts[k.label] = (kwCounts[k.label] || 0) + 1; });
  for (const s of [...it.skills, ...it.defenses]) {
    allSins.add(s.sinKey);
    if (!s.icon) issues.push('no icon ' + it.id + ' ' + s.name);
    else if (!fs.existsSync(path.join(ROOT, 'assets/skills', s.icon))) issues.push('missing skill icon ' + it.id + ' ' + s.icon);
    if (!(s.effects && s.effects.length) && !(s.coinEffects && s.coinEffects.length)) noEffects.count++;
    // coinTypes는 '코인 종류'(중복 제거)이므로 coins(코인 수)와 다를 수 있음 → 종류가 비어 있지 않은지만 확인
    if (s.coins > 0 && !(s.coinTypes || []).length) issues.push('no coin type ' + it.id + ' ' + s.slot);
  }
  const metaKey = it.slug;
  for (const k of (it.keywords || [])) {
    if (k.icon && !fs.existsSync(path.join(ROOT, 'assets/ui/status', k.icon + '.webp'))) issues.push('missing kw icon ' + k.icon);
  }
}
console.log('sinKeys used', [...allSins].join(','));
console.log('kwCounts', JSON.stringify(kwCounts));
console.log('meta.kwCounts', JSON.stringify(data.meta.keywordCounts));
console.log('noEffects', noEffects.count, 'multiDef', multiDef, 'noVoice', noVoice, 'emptyDates', emptyDates.length);
console.log('issues', issues.length, issues.slice(0, 20));
const sample = ids.find(i => i.slug.includes('faust')) || ids[0];
console.log('sample keys', Object.keys(sample).join(','));
console.log('sample releaseType/date', JSON.stringify(ids.slice(0, 3).map(i => [i.title, i.sinner, i.rarityLabel, i.releaseType, i.releaseDate, i.skillSins, i.keywords.map(k=>k.label)])));
// weird tag strings / HTML entities in text?
let ent = 0;
for (const it of ids) {
  const blob = JSON.stringify(it);
  if (/&(amp|lt|gt|quot|#\d+);/.test(blob)) ent++;
}
console.log('identities with html entities', ent);
// any missing image keys
console.log('all ids unique', new Set(ids.map(i => i.id)).size, 'slugs unique', new Set(ids.map(i => i.slug)).size);
console.log('sinners in meta', data.meta.sinners.map(s => s.id + ':' + s.name + ':' + s.count).join(' | '));
