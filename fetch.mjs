import fs from 'fs';
const B = 'https://lefttosolve.com';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (u, tries = 4, timeoutMs = 60000) => {
  for (let k = 1; k <= tries; k++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'lts-snapshot' }, signal: ctrl.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      clearTimeout(t);
      if (k === tries) throw e;
      await sleep(3000 * k);
    }
  }
};
const stats  = await get(B + '/api/stats');
const solved = await get(B + '/api/solved');
const pz     = await get(B + '/api/problems?sort=prize&limit=200');
let mil = { items: [] };
try { mil = await get(B + '/api/problems?source=' + encodeURIComponent('Millennium Prize') + '&limit=100', 2); } catch (e) {}
const rows = solved.solved || [];
const keys = new Set();
for (const r of rows) Object.keys(r).forEach(k => keys.add(k));
const pmap = new Map();
for (const it of (pz.items || [])) if (it.prize) pmap.set(it.id, it);
for (const it of (mil.items || [])) {
  const prev = pmap.get(it.id);
  pmap.set(it.id, Object.assign({}, it, { prize: it.prize || (prev && prev.prize) || 'Clay $1,000,000' }));
}
const out = {
  fetched: new Date().toISOString(),
  stats,
  byOutcome: solved.byOutcome || {},
  count: solved.count || rows.length,
  recordKeys: [...keys],
  prizes: [...pmap.values()].map(x => ({
    id: x.id, title: String(x.title || '').slice(0, 160), prize: x.prize,
    difficulty: x.difficulty, kind: x.kind, source: x.source
  })),
  solved: rows.map(r => Object.assign({}, r, { title: String(r.title || '').slice(0, 120) }))
};
fs.writeFileSync('snapshot.json', JSON.stringify(out));
console.log('records', out.solved.length, 'prizes', out.prizes.length);
