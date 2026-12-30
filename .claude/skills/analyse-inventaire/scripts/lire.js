#!/usr/bin/env node
// v13.9 : lit seul les résumés d'analyse et les bugs envoyés par l'app (Firebase, partie en lecture libre, sans mot de passe).
//   node lire.js                         → liste des inventaires et des bugs
//   node lire.js <INV-… | dernier> --dir <dossier>  → écrit analyse.json et hist.json (inventaires précédents des mêmes shopstocks)
// Toujours écrire dans le scratchpad : le résumé contient des noms, jamais dans le dépôt.
'use strict';
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const BASE = process.env.FB_BASE || 'https://firestore.googleapis.com/v1/projects/inventaire-galia/databases/(default)/documents';
const get = p => JSON.parse(execFileSync('curl', ['-sS', '--max-time', '40', BASE + p], { maxBuffer: 64e6 }).toString());
const val = v => 'mapValue' in v ? obj(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(val) : 'integerValue' in v ? +v.integerValue : 'timestampValue' in v ? +new Date(v.timestampValue) : 'nullValue' in v ? null : Object.values(v)[0];
const obj = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, val(v)]));
const doc = p => { const d = get(p); if (d.error) { if (d.error.code === 404) return null; throw new Error(d.error.message); } return obj(d.fields); };
const a = process.argv.slice(2), dir = a.includes('--dir') ? a[a.indexOf('--dir') + 1] : null, want = a[0] && !a[0].startsWith('--') ? a[0] : null;
const L = Object.entries((doc('/pub/an') || {}).l || {}).map(([no, x]) => ({ no, ...x })).sort((x, y) => (y.f || y.t) - (x.f || x.t));
if (!want) {
  const b = get('/bug?pageSize=300'); if (b.error) console.error('Bugs illisibles (règles Firebase v13.9 pas encore collées ?) : ' + b.error.message);
  const G = new Map(); for (const d of b.documents || []) { const x = obj(d.fields), k = x.v + x.m + x.s, g = G.get(k) || G.set(k, { nb: 0, ...x, tel: new Set() }).get(k); g.nb++; g.tel.add(x.p); g.h = Math.max(g.h, x.h); }
  console.log(JSON.stringify({ inventaires: L.map(x => ({ no: x.no, sh: x.sh, G: x.G, s: x.s && +x.s.toFixed(2), min: x.dur && Math.round(x.dur) })), bugs: [...G.values()].sort((x, y) => y.h - x.h).map(({ t, h, p, tel, ...g }) => ({ ...g, dernier: new Date(h).toISOString(), telephones: [...tel] })) }, null, 1));
} else {
  const no = want === 'dernier' ? (L[0] || {}).no : want, d = no && doc('/pub/an-' + no);
  if (!d) { console.error('Pas de résumé pour ' + want + ' (inventaire clôturé avec la v13.9 ou plus ?)'); process.exit(1); }
  const R = JSON.parse(d.j), k = JSON.stringify([...(R.shops || [])].sort()), tz = (R.tz || 0) * 6e4;
  const H = L.filter(x => x.no !== no && x.s && x.f < R.fin && JSON.stringify([...(x.sh || [])].sort()) === k).reverse().slice(-11).map(x => ({ no: x.no, d: new Date(x.d + tz).toISOString().slice(5, 10).split('-').reverse().join('/'), s: x.s, dur: x.dur, G: x.G }));
  const o = dir || process.cwd(); fs.mkdirSync(o, { recursive: true }); fs.writeFileSync(path.join(o, 'analyse.json'), JSON.stringify(R)); fs.writeFileSync(path.join(o, 'hist.json'), JSON.stringify(H));
  console.log(no + ' → ' + path.join(o, 'analyse.json') + ' · ' + H.length + ' inventaire(s) précédent(s)');
}
