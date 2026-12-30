import fs from 'node:fs';
import path from 'node:path';

const CACHE = path.join(import.meta.dirname, 'cache');
fs.mkdirSync(CACHE, { recursive: true });
const BASE = 'https://limbuscompany.tools';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36' };

async function fetchText(url, cacheName) {
  const file = path.join(CACHE, cacheName);
  if (fs.existsSync(file) && fs.statSync(file).size > 1000) return fs.readFileSync(file, 'utf8');
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const t = await r.text();
      fs.writeFileSync(file, t);
      return t;
    } catch (e) { lastErr = e; await new Promise(r => setTimeout(r, 800 * (attempt + 1))); }
  }
  throw new Error(`failed ${url}: ${lastErr}`);
}

const index = await fetchText(BASE + '/kr/identities', '_index.html');
const slugs = [...new Set([...index.matchAll(/class="group block cv-card" href="\/kr\/identities\/([^"]+)"/g)].map(m => m[1]))];
console.log('slugs', slugs.length);

let done = 0;
const queue = [...slugs];
async function worker() {
  while (queue.length) {
    const slug = queue.shift();
    await fetchText(`${BASE}/kr/identities/${slug}`, `id_${slug}.html`);
    done++;
    if (done % 20 === 0) console.log('fetched', done, '/', slugs.length);
    await new Promise(r => setTimeout(r, 120));
  }
}
await Promise.all([worker(), worker(), worker(), worker(), worker()]);
fs.writeFileSync(path.join(CACHE, '_slugs.json'), JSON.stringify(slugs, null, 1));
console.log('done');
