import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const CACHE = path.join(import.meta.dirname, 'cache');
const PROJECT = path.resolve(import.meta.dirname, '..');

const cleanInline = (s) => s.replace(/[\u00a0]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, ' ').trim();
const cleanLines = (s) => s.replace(/[\u00a0]/g, ' ').replace(/\r/g, '').split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean).join('\n');
const splitBrackets = (t) => t.replace(/(?!^)\[(?=[^\]]+\])/g, '\n[').replace(/\n+/g, '\n').trim();

const warnings = [];
const warn = (slug, msg) => warnings.push(`${slug}: ${msg}`);

function imgKey(src) {
  const m = /\/img\/ui\/sin\/([a-z]+)\.webp/.exec(src || '');
  return m ? m[1] : null;
}

function parseSkill($, art, slug) {
  const $art = $(art);
  const label = cleanInline($art.find('.min-w-0.flex-1 > div').first().find('span.label').first().text());
  const metaSpans = $art.find('.min-w-0.flex-1 > div').first().children('span');
  let coins = null;
  if (metaSpans.length > 1) {
    const t = cleanInline($(metaSpans[metaSpans.length - 1]).text()).replace(/^x/i, '');
    const n = parseInt(t, 10);
    if (!Number.isNaN(n)) coins = n;
  }
  const h3 = $art.find('h3').first();
  const name = cleanInline(h3.text());
  const color = h3.attr('style')?.match(/color:\s*([^;]+)/)?.[1] || null;
  const icon = $art.find('img').first().attr('src') || '';
  const iconFile = icon.replace('/img/skill/', '');

  // power strip: the div.mt-2 containing the big numbers
  const powerStrip = $art.find('.min-w-0.flex-1 > div.mt-2').first();
  const nums = powerStrip.find('span.font-num');
  let base = null, coinPower = null;
  if (nums.length >= 2) {
    base = cleanInline($(nums[0]).text());
    coinPower = cleanInline($(nums[1]).text());
  } else if (nums.length === 1) {
    base = cleanInline($(nums[0]).text());
  }
  const coinTypes = [];
  powerStrip.find('span.ml-1 img').each((i, el) => {
    const f = ($(el).attr('src') || '').split('/').pop().replace('.webp', '');
    if (!coinTypes.includes(f)) coinTypes.push(f);
  });
  // unbreakable or other coin imgs might be shown elsewhere -> collect all coin icons except the effect list ones (which are per-coin)
  let sin = null, type = null, typeKey = null;
  powerStrip.find('span.inline-flex.items-center img').each((i, el) => {
    const src = $(el).attr('src') || '';
    if (src.includes('/img/ui/sin/')) sin = { key: imgKey(src), label: cleanInline($(el).attr('alt') || $(el).parent().text()) };
    if (src.includes('/img/ui/atk/') || src.includes('/img/ui/def/')) type = { key: (src.split('/').pop() || '').replace('.webp', ''), label: cleanInline($(el).attr('alt') || $(el).parent().text()) };
  });

  const stats = [];
  $art.find('dl').first().children('div').each((i, row) => {
    if ($(row).find('a').length) return; // skip "피해 계산기" link row
    const dt = $(row).find('dt').first().text();
    const ddEl = $(row).find('dd').first();
    const extraEl = ddEl.children('span').first();
    const extra = cleanInline(extraEl.text());
    let value;
    if (extra) {
      const clone = ddEl.clone();
      clone.children('span').remove();
      value = cleanInline(clone.text());
    } else {
      value = cleanInline(ddEl.text());
    }
    if (cleanInline(dt) === '동레벨 상대 피해' && !extra) {
      // value like "7-15 평균 11.0"
      const m = value.match(/^(\S+)\s*(.*)$/);
      stats.push({ label: cleanInline(dt), value: m ? m[1] : value, extra: m ? m[2] : '' });
    } else {
      stats.push({ label: cleanInline(dt), value, extra });
    }
  });

  // effects
  const fxBox = $art.find('.border-t.border-line').last();
  const effects = []; // generic lines
  const coinEffects = [];
  if (fxBox.length) {
    fxBox.children('p').each((i, p) => {
      const t = cleanLines($(p).text());
      if (t) effects.push(splitBrackets(t));
    });
    fxBox.find('ol > li').each((i, li) => {
      const $li = $(li);
      const numEl = $li.find('span.font-num').first();
      const n = numEl.length ? cleanInline(numEl.text()) : null;
      const coinIcon = $li.find('img').first().attr('src') || '';
      const ct = coinIcon ? coinIcon.split('/').pop().replace('.webp', '') : null;
      let txt = cleanLines($li.find('span.min-w-0').length ? $li.find('span.min-w-0').text() : $li.text());
      txt = splitBrackets(txt);
      if (txt) coinEffects.push({ n, coin: ct, text: txt });
      else if (n) coinEffects.push({ n, coin: ct, text: '' });
    });
    // any stray text directly under fxBox (not in p/ol)
    // (rare) – check for span.gt children outside p/ol
  }
  // other dl values for clash etc handled in stats

  return {
    slot: label, name, color, icon: iconFile, coins,
    base, coin: coinPower, coinTypes,
    sinKey: sin?.key || null, sin: sin?.label || null,
    typeKey: type?.key || null, type: type?.label || null,
    stats, effects, coinEffects,
  };
}

function parsePassive($, art, slug) {
  const $a = $(art);
  const kind = cleanInline($a.find('span.label').first().text());
  const name = cleanInline($a.find('h3').first().text());
  const head = $a.find('h3').first().parent();
  const sins = [];
  head.find('span.inline-flex.items-center.gap-1').each((i, sp) => {
    const img = $(sp).find('img').first();
    const cnt = cleanInline($(sp).find('span.font-num').text()).replace(/^x/i, '');
    sins.push({ key: imgKey(img.attr('src') || ''), label: cleanInline(img.attr('alt') || ''), count: parseInt(cnt, 10) || 1 });
  });
  let trigger = '';
  head.children('span').last().children('span').each((i, sp) => {
    if (!$(sp).find('img').length) trigger = cleanInline($(sp).text());
  });
  const desc = cleanLines($a.find('p').first().text());
  return { kind, name, sins, trigger, desc };
}

function parseDetail(slug, card) {
  const html = fs.readFileSync(path.join(CACHE, `id_${slug}.html`), 'utf8');
  const $ = cheerio.load(html);
  const sections = $('main section');

  // ---- header ----
  const top = sections.eq(0);
  const cg = top.find('img[src*="/img/id/cg/"]').first().attr('src') || '';
  const idMatch = cg.match(/\/img\/id\/cg\/(\d+)\.webp/);
  const id = idMatch ? idMatch[1] : null;
  const sinnerImg = top.find('img[src*="/img/ui/sinner/"]').first().attr('src') || '';
  const sinnerId = parseInt((sinnerImg.match(/sinner\/(\d+)\.webp/) || [])[1] || '0', 10);
  const rarityLabel = top.find('span[role="img"]').first().attr('aria-label') || '';
  const rarity = rarityLabel.length; // 0 -> base? "0" length 1 => base; "00" => 2; "000" => 3
  const rarityRank = rarityLabel === '000' ? 3 : rarityLabel === '00' ? 2 : 0;
  const releaseRaw = cleanInline(top.find('span[role="img"]').first().parent().find('div').first().text());
  const [releaseType, releaseDate] = releaseRaw.split(/\s*·\s*/);
  const h1 = top.find('h1').first().clone();
  const sinnerName = cleanInline(h1.children('span').text());
  h1.children('span').remove();
  const title = cleanInline(h1.text());
  const tags = [];
  top.find('h1').first().next('p').children('span').each((i, sp) => {
    const t = cleanInline($(sp).text()).replace(/^·\s*/, '').trim();
    if (t && t !== '·') tags.push(t);
  });

  // stats dl
  const dl = top.find('dl').first();
  const topStats = [];
  dl.children('div').each((i, row) => {
    const dtClone = $(row).find('dt').first().clone();
    const sub = cleanInline(dtClone.children('span').text());
    dtClone.children('span').remove();
    const label = cleanInline(dtClone.text());
    const dd = $(row).find('dd').first();
    topStats.push({ label, sub, dd });
  });
  const statMap = {};
  for (const s of topStats) {
    if (s.label.includes('체력')) {
      statMap.hp = { label: s.label, value: cleanInline(s.dd.text()), formula: s.sub };
    } else if (s.label === '속도') {
      const tiers = {};
      s.dd.find('span.uv').each((i, sp) => {
        const cls = ($(sp).attr('class') || '').match(/\bu(\d)\b/);
        if (cls) tiers['u' + cls[1]] = cleanInline($(sp).text());
      });
      statMap.speed = { label: s.label, note: s.sub, tiers, value: tiers.u4 || tiers.u3 || tiers.u2 || tiers.u1 || cleanInline(s.dd.text()) };
    } else if (s.label === '방어 레벨') {
      const v = cleanInline(s.dd.text());
      const m = v.match(/^(\S+)\s*(.*)$/);
      statMap.defense = { label: s.label, note: s.sub, value: m ? m[1] : v, mod: m ? m[2] : '' };
    } else if (s.label === '흐트러짐 구간') {
      statMap.stagger = { label: s.label, note: s.sub, value: cleanInline(s.dd.text()) };
    } else {
      (statMap.other ||= []).push({ label: s.label, note: s.sub, value: cleanInline(s.dd.text()) });
    }
  }

  // resistances
  const resistances = [];
  const resBox = top.find('div.mt-5').filter((i, el) => $(el).find('.label').first().text().trim() === '내성').first();
  resBox.find('.border-t.border-line > div').each((i, row) => {
    const $r = $(row);
    const img = $r.find('img').first();
    const key = (img.attr('src') || '').split('/').pop().replace('.webp', '');
    const spans = $r.children('span').last().children('span');
    const level = cleanInline($(spans[0]).text());
    const mult = cleanInline($(spans[1]).text());
    const lvColor = $(spans[0]).attr('style')?.match(/color:\s*([^;]+)/)?.[1] || null;
    const typeLabel = cleanInline(img.attr('alt') || '');
    resistances.push({ key, type: key, label: typeLabel, level, mult, color: lvColor });
  });

  // sanity
  const sanity = [];
  top.find('.label').filter((i, el) => cleanInline($(el).text()) === '정신력').each((i, lab) => {
    $(lab).next('dl').children('div').each((j, row) => {
      const dtClone = $(row).find('dt').first().clone();
      const note = cleanInline(dtClone.children('span').text());
      dtClone.children('span').remove();
      const label = cleanInline(dtClone.text());
      const dd = $(row).find('dd').first();
      sanity.push({ label, note, value: cleanInline(dd.text()), color: dd.attr('style')?.match(/color:\s*([^;]+)/)?.[1] || null });
    });
  });

  // keywords
  const keywords = [];
  top.find('.label').filter((i, el) => cleanInline($(el).text()) === '키워드').each((i, lab) => {
    $(lab).next('p').find('span.gt').each((j, sp) => {
      const a = $(sp).find('a.kw').first();
      if (a.length) {
        const icon = (a.find('img').attr('src') || '').split('/').pop().replace('.webp', '');
        keywords.push({ key: a.attr('data-kw') || '', label: cleanInline(a.text()), color: a.attr('style')?.match(/color:\s*([^;]+)/)?.[1] || null, icon });
      } else {
        const t = cleanInline($(sp).text());
        if (t) keywords.push({ key: '', label: t, color: null, icon: null });
      }
    });
  });

  // ---- skills ----
  const skillSec = sections.filter((i, s) => cleanInline($(s).find('h2').first().text()) === '스킬').first();
  const defenseSec = sections.filter((i, s) => cleanInline($(s).find('h2').first().text()) === '수비').first();
  const passiveSec = sections.filter((i, s) => cleanInline($(s).find('h2').first().text()) === '패시브').first();
  const voiceSec = sections.filter((i, s) => cleanInline($(s).find('h2').first().text()) === '대사').first();

  const skills = [];
  skillSec.find('article.uv').filter((i, el) => $(el).hasClass('u4')).each((i, el) => skills.push(parseSkill($, el, slug)));
  if (skills.length !== 3) warn(slug, `skills(u4) length=${skills.length}`);
  const defenses = [];
  defenseSec.find('article.uv').filter((i, el) => $(el).hasClass('u4')).each((i, el) => defenses.push(parseSkill($, el, slug)));
  if (defenses.length < 1) warn(slug, `defense(u4) length=${defenses.length}`);

  // ---- passives ----
  const passives = [];
  const p4 = passiveSec.find('div.uv.u4').first();
  p4.find('article').each((i, el) => passives.push(parsePassive($, el, slug)));
  if (!passives.length) warn(slug, 'no passives u4');

  // ---- voice ----
  const voice = [];
  voiceSec.find('> div.border-t > div').each((i, row) => {
    const kids = $(row).children('div');
    if (kids.length >= 2) {
      const label = cleanInline($(kids[0]).text());
      const text = cleanLines($(kids[1]).text());
      if (label) voice.push({ label, text });
    }
  });
  if (!voice.length) warn(slug, 'no voice lines');

  // sanity check against card
  if (card) {
    if (card.id !== id) warn(slug, `card id ${card.id} vs detail ${id}`);
    if (card.title !== title) warn(slug, `title "${card.title}" vs "${title}"`);
    if (card.sinner !== sinnerName) warn(slug, `sinner "${card.sinner}" vs "${sinnerName}"`);
    if (card.rarity !== rarityRank) warn(slug, `rarity ${card.rarity} vs ${rarityRank}`);
  }

  return {
    id, slug, title, sinner: sinnerName, sinnerId, rarity: rarityRank, rarityLabel,
    releaseType: releaseType || '', releaseDate: releaseDate || '', releaseCodename: '',
    tags, keywords,
    skillSins: (card?.skillSins || []),
    hp: statMap.hp, speed: statMap.speed, defense: statMap.defense, stagger: statMap.stagger, otherStats: statMap.other || [],
    resistances, sanity,
    skills, defenses, passives, voice,
    image: { thumb: `assets/thumbs/${id}.webp`, cg: `assets/cg/${id}.webp` },
  };
}

// ---------- index parsing ----------
const indexHtml = fs.readFileSync(path.join(CACHE, '_index.html'), 'utf8');
const $i = cheerio.load(indexHtml);
const cards = [];
$i('a.cv-card').each((i, el) => {
  const $a = $i(el);
  const slug = ($a.attr('href') || '').replace('/kr/identities/', '');
  const thumb = ($a.find('img[src*="/img/id/thumb/"]').attr('src') || '').split('/').pop().replace('.webp', '');
  const badge = $a.find('span[role="img"]').first().attr('aria-label') || '';
  const rarity = badge === '000' ? 3 : badge === '00' ? 2 : 0;
  const skillSins = [];
  $a.find('img[src*="/img/ui/sin/"]').each((j, im) => skillSins.push(imgKey($i(im).attr('src') || '')));
  const spans = $a.find('> span.block, > span.mt-1\\.5');
  const title = cleanInline($a.find('span.text-text').first().text());
  const sinner = cleanInline($a.find('span.text-muted').first().text());
  cards.push({ slug, id: thumb, rarity, rarityLabel: badge, title, sinner, skillSins });
});
console.log('cards parsed', cards.length);

// 목록 페이지에 내장된 JSON에서 200종 전체의 실제 출시일(YYYYMMDD)을 추출합니다.
// (상세 페이지는 시즌 인격의 출시일 자리에 시즌 부제(예: REMINISCENCE)를 표시하므로 목록의 date를 사용)
const listDates = new Map();
{
  const unescapedIndex = indexHtml.replace(/\\"/g, '"');
  const reList = /"slug":"([a-z0-9-]+)","name":"((?:[^"\\]|\\.)*)","sinner":(\d+),"sinnerName":"((?:[^"\\]|\\.)*)","rank":(\d+),"season":(\d+|null),"date":(\d+),/g;
  let m;
  while ((m = reList.exec(unescapedIndex))) {
    const d = m[7];
    listDates.set(m[1], `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`);
  }
}
console.log('list dates', listDates.size);

const seen = new Set();
const identities = [];
for (const c of cards) {
  if (seen.has(c.slug)) { console.log('dup card', c.slug); continue; }
  seen.add(c.slug);
  try {
    const it = parseDetail(c.slug, c);
    const iso = listDates.get(c.slug);
    if (iso) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(it.releaseDate) && it.releaseDate !== iso) warn(c.slug, `releaseDate ${it.releaseDate} vs list ${iso}`);
      it.releaseCodename = /^\d{4}-\d{2}-\d{2}$/.test(it.releaseDate) ? '' : it.releaseDate;
      it.releaseDate = iso;
    } else warn(c.slug, 'no list date');
    identities.push(it);
  } catch (e) {
    warn(c.slug, 'PARSE ERROR ' + (e && e.stack || e));
  }
}

// ---------- derived metadata ----------
const sinColors = {};
for (const id of identities) {
  for (const sk of [...id.skills, ...id.defenses]) {
    if (sk.sinKey && sk.color) {
      if (!sinColors[sk.sinKey]) sinColors[sk.sinKey] = sk.color;
      else if (sinColors[sk.sinKey] !== sk.color) warn(id.slug, `sin color mismatch ${sk.sinKey}: ${sinColors[sk.sinKey]} vs ${sk.color}`);
    }
  }
}
const sinners = [];
for (const id of identities) {
  let s = sinners.find(x => x.id === id.sinnerId);
  if (!s) { s = { id: id.sinnerId, name: id.sinner, count: 0, r: { 0: 0, 2: 0, 3: 0 } }; sinners.push(s); }
  s.count++; s.r[id.rarity]++;
}
sinners.sort((a, b) => a.id - b.id);
const keywordCounts = {};
for (const id of identities) for (const k of id.keywords) keywordCounts[k.label] = (keywordCounts[k.label] || 0) + 1;
const releaseTypes = {};
for (const id of identities) releaseTypes[id.releaseType] = (releaseTypes[id.releaseType] || 0) + 1;

const meta = {
  generatedAt: new Date().toISOString(),
  total: identities.length,
  rarityCounts: { 0: identities.filter(x => x.rarity === 0).length, 2: identities.filter(x => x.rarity === 2).length, 3: identities.filter(x => x.rarity === 3).length },
  sinners, sinColors, keywordCounts, releaseTypes,
  source: 'limbuscompany.tools (한국어)',
};
const data = { meta, identities };

const outDir = path.join(PROJECT, 'data');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'identities.json'), JSON.stringify(data, null, 1), 'utf8');
fs.writeFileSync(path.join(import.meta.dirname, 'warnings.txt'), warnings.join('\n'), 'utf8');
console.log('identities', identities.length, 'meta', JSON.stringify(meta.rarityCounts), 'sinners', sinners.length);
console.log('releaseTypes', JSON.stringify(releaseTypes));
console.log('sinColors', JSON.stringify(sinColors));
console.log('keywordCounts', JSON.stringify(keywordCounts));
console.log('warnings', warnings.length);
console.log(warnings.slice(0, 60).join('\n'));
console.log('sinners', JSON.stringify(sinners));
