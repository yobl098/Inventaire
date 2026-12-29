#!/usr/bin/env node
// Compétence « analyse-inventaire » : chiffres + image du rapport standard à partir du 🧪 fichier d'analyse.
//
//   node rapport.js analyse.json                          → chiffres (JSON) sur la sortie
//   node rapport.js analyse.json --hist hist.json --notes notes.json --out rapport.png [--html rapport.html]
//
// hist.json  (facultatif) : inventaires précédents du même shopstock, du plus ancien au plus récent :
//            [{"no":"INV-…","d":"04/12","s":1.34,"dur":31,"G":1380}]   (s = s / Galia équipe, dur = minutes)
// notes.json (facultatif) : textes écrits par Claude après lecture des chiffres :
//            {"problemes":[{"tag":"doublons","txt":"…"}], "afaire":[{"k":"Formation","txt":"…"}], "tip":"…"}
//            tags : doublons · etiquettes · nok · reseau · aide · ecart · autre
// Les temps par phase sont calculés avec le MÊME code que l'app (phaseOps copié depuis index.html).
'use strict';
const fs = require('fs'), path = require('path');

const args = process.argv.slice(2), opt = {};
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else opt.file = args[i]; }
if (!opt.file) { console.error('Usage : node rapport.js analyse.json [--hist h.json] [--notes n.json] [--out r.png] [--html r.html]'); process.exit(1); }
const A = JSON.parse(fs.readFileSync(opt.file, 'utf8'));
const HIST = opt.hist ? JSON.parse(fs.readFileSync(opt.hist, 'utf8')) : [];
const NOTES = opt.notes ? JSON.parse(fs.readFileSync(opt.notes, 'utf8')) : {};

// ---- code de l'app (même calcul que « 🔍 Analyser les temps par phase ») ----
function appCode() {
  let dir = __dirname, f;
  for (let k = 0; k < 6; k++) { f = path.join(dir, 'index.html'); if (fs.existsSync(f)) break; dir = path.dirname(dir); }
  const h = fs.readFileSync(f, 'utf8');
  const grab = re => { const m = h.match(re); if (!m) throw new Error('Code introuvable dans index.html : ' + re); return m[0]; };
  // v13.5 : nmCap demande le nom du compte (accNm) ; ici pas de comptes, on garde le nom du fichier d'analyse
  const src = ['const accNm=()=>null;', grab(/const KPI_OBJ=[^\n]*/), grab(/const PHS=[^\n]*/), grab(/function phaseOps\(LG\)[\s\S]*?return \{R,T\}\}/)].join('\n');
  return new Function(src + '\nreturn {phaseOps,PHS,KPI_OBJ,KPI_LV,KPI_MIN};')();
}
const APP = appCode();

// ---- outils ----
const nk = x => String(x || '?').trim().toLowerCase();
const cap = x => String(x || '?').trim().toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase());
const num = x => (typeof x === 'number' ? x : x && x.seconds ? x.seconds * 1000 : x ? +new Date(x) : null);
const f1 = x => x == null || !isFinite(x) ? '–' : (Math.round(x * 10) / 10).toLocaleString('fr-FR');
const f2 = x => x == null || !isFinite(x) ? '–' : x.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nb = x => Math.round(x).toLocaleString('fr-FR').replace(/ /g, ' ');
const hh = t => t ? new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: opt.tz || 'Africa/Casablanca' }) : '–';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lv = s => s < APP.KPI_LV[0] ? '💎 Élite' : s < APP.KPI_LV[1] ? '⭐ Expert' : s <= APP.KPI_LV[2] ? '✅ Confirmé' : '🎓 À former';/* v10.3 */
const gk = g => String(g || '').replace(/^0+/, '');

// ---- chiffres ----
function metrics() {
  const inv = A.inventaire || {}, M = (A.modules || []).map(m => ({ ...m, t0: num(m.t0), t1: num(m.t1) }));
  const Gl = (A.galia || []).map(g => ({ ...g, t: num(g.t) })), U = A.operateurs || [], J = A.journaux || [];
  const nameOf = new Map(); for (const u of U) if (u.nm) nameOf.set(u.id, cap(u.nm));
  const who = x => nameOf.get(x.uid) || cap(x.nm || x.op);
  const done = M.filter(m => m.st === 'ok' || m.st === 'ecart'), N = inv.nbModules || M.length;
  const start = Math.min(...M.map(m => m.t0).filter(Boolean)), end = Math.max(...done.map(m => m.t1).filter(Boolean));
  const dur = isFinite(start) && isFinite(end) ? (end - start) / 60000 : null, G = Gl.length;
  const ec = M.filter(m => m.st === 'ecart'), enc = M.filter(m => m.st === 'encours');
  const valid = done.length === N && !ec.length;

  // opérateurs : Σ (t1 − t0) ÷ Σ n de leurs modules validés (comme le classement de l'app)
  const O = new Map(), get = n => O.get(nk(n)) || O.set(nk(n), { nm: n, T: 0, n: 0, G: 0, ec: 0, mods: 0, nok: 0, dup: 0, txt: 0, man: 0 }).get(nk(n));
  for (const m of done) if (m.t0 && m.t1) { const o = get(who(m)); o.T += m.t1 - m.t0; o.n += m.n ?? (m.gl || []).length; o.mods++; if (m.st === 'ecart') o.ec++; }
  for (const g of Gl) { const o = get(who(g)); o.G++; if (g.src === 'Texte') o.txt++; if (g.src === 'Saisi') o.man++; }
  for (const d of J) { const o = get(cap(d.nm || d.op)); for (const e of d.ev || []) { if (e.k === 'nok') o.nok++; if (e.k === 'dup') o.dup++; } }
  const ops = [...O.values()].filter(o => o.G || o.mods).map(o => ({ ...o, s: o.n ? o.T / 1000 / o.n : null })).sort((a, b) => (a.s ?? 1e9) - (b.s ?? 1e9));

  // événements du journal
  const E = J.flatMap(d => (d.ev || []).map(e => ({ ...e, nm: cap(d.nm || d.op) })));
  const cnt = k => E.filter(e => e.k === k).length;
  const dupBy = {}; for (const e of E.filter(e => e.k === 'dup' && e.by !== 'moi')) { const k = `${e.nm} dans ${e.m} ← ${e.by} (${e.e0})`; dupBy[k] = (dupBy[k] || 0) + 1; }
  const clock = J.filter(d => d.decalageHorloge_s != null && Math.abs(d.decalageHorloge_s) > 120).map(d => ({ nm: cap(d.nm || d.op), s: d.decalageHorloge_s }));
  const help = E.filter(e => e.k === 'aide' && e.h).map(e => ({ nm: e.nm, h: e.h, m: e.m || e.e, t: e.t }));
  const labels = Gl.filter(g => g.src === 'Texte' || g.src === 'Saisi').map(g => ({ g: g.g, src: g.src, e: g.e, nm: who(g) }));
  const cams = J.map(d => d.dv).filter(Boolean);

  // contrôle qualité (v7.13 : qc + controles dans le fichier)
  let qc = null;
  if ((A.controles || []).length || Object.keys(A.qc && A.qc.h || {}).length) {
    const byMod = new Map(); for (const g of Gl) (byMod.get(g.e) || byMod.set(g.e, new Set()).get(g.e)).add(gk(g.g));
    let ok = 0, miss = 0, extra = 0; const L = [];
    // v13.2 : module recompté = c'est le 1er contrôle qui compte (gardé dans qc.h), même si le recomptage n'est pas fait
    const H1 = A.qc && A.qc.h || {}, ctl = (A.controles || []).filter(c => c.st === 'ok' && !(H1[c.id] || []).length)
      .concat(Object.entries(H1).filter(([, h]) => h && h.length).map(([id, h]) => ({ id, nm: h[0].nm, gl: h[0].gl })));
    for (const c of ctl) {
      const a = byMod.get(c.id) || new Set(), b = new Set((c.gl || []).map(gk));
      const o = [...a].filter(x => b.has(x)).length, mi = [...a].filter(x => !b.has(x)).length, ex = [...b].filter(x => !a.has(x)).length;
      ok += o; miss += mi; extra += ex; L.push({ id: c.id, par: cap(c.nm || c.op), o, mi, ex });
    }
    qc = { mods: L.length, prevus: (A.qc && A.qc.mods || []).length, ok, miss, extra, fiab: ok + miss + extra ? 100 * ok / (ok + miss + extra) : null, L };
  }

  const ph = APP.phaseOps(J), pg = c => Object.fromEntries(APP.PHS.map(p => [p[0], c[p[0]] / 1000 / Math.max(1, c.n)]));
  return {
    no: inv.no, shops: inv.shops || [], mode: inv.mode, app: A.app, ouvert: inv.open,
    debut: start, fin: end, debutH: hh(start), finH: hh(end), dur, N, faits: done.length, ecarts: ec.map(m => m.id), enCours: enc.map(m => m.id), valid,
    G, sG: dur && G ? dur * 60 / G : null, objectif: APP.KPI_OBJ,
    ops: ops.map(o => ({ nm: o.nm, s: o.s, niveau: o.s ? lv(o.s) : '–', G: o.G, mods: o.mods, ecarts: o.ec, nok: o.nok, doublons: o.dup, texte: o.txt, saisi: o.man })),
    phases: { equipe: ph.T.n ? { tot: ph.T.tot, U: ph.T.U, pg: pg(ph.T) } : null, ops: ph.R.map(c => ({ nm: c.nm, n: c.n, tot: c.tot, U: c.U, pg: pg(c), tip: c.tip })) },
    nok: cnt('nok'), doublons: cnt('dup'), doublonsAutres: dupBy, wrongmod: cnt('wrongmod'), lockre: cnt('lockre'), lockko: cnt('lockko'),
    libere: cnt('libere'), refait: cnt('refait'), ocr: { demande: cnt('ocrask'), ok: cnt('ocrok'), corrige: cnt('ocrfix'), faux: cnt('ocrwrong') },
    etiquettes: labels, horloge: clock, aide: help, cameras: cams.length, qc, hist: HIST,
  };
}

// ---- image ----
const phU = k => k === 'entre' ? 's' : (APP.PHS.find(p => p[0] === k) || [])[3] === 'g' ? 's / Galia' : 's / module';
const PHC = Object.fromEntries(APP.PHS.map(p => [p[0], p[2]]));
const TAG = { doublons: ['🟣 doublons', '#efe9ff', '#5b3cc4'], etiquettes: ['🏷️ étiquettes', '#fff3c4', '#a35a00'], nok: ['❌ NOK', '#fde3e1', '#b3261e'],
  reseau: ['📶 réseau', '#e3eefb', '#2f6fb5'], aide: ['🙋 aide', '#eee', '#141414'], ecart: ['⚠️ écart', '#fde3e1', '#b3261e'], autre: ['📌 autre', '#eee', '#141414'] };

function trend(cur, prev, unit, lower = true) {
  if (cur == null || prev == null) return '';
  const d = cur - prev, good = lower ? d < 0 : d > 0, s = Math.abs(d);
  if (s < (unit === 'min' ? 0.5 : 0.05)) return `<i style="color:var(--mute)">= dernier</i>`;
  return `<i class="${good ? 'up' : 'dn'}">${d < 0 ? '▼' : '▲'} ${unit === 'min' ? Math.round(s) + ' min' : f2(s) + ' s'} vs dernier</i>`;
}

function curve(R) {
  const P = [...R.hist.filter(h => h.s), { d: 'auj.', s: R.sG, cur: 1 }].slice(-12);
  if (P.length < 2) return `<p class="mu">📈 Courbe de convergence : disponible à partir du 2e inventaire (envoyer l'historique).</p>`;
  const W = 700, H = 110, mx = Math.max(R.objectif * 1.3, ...P.map(p => p.s)), x = i => 40 + i * (W - 80) / (P.length - 1), y = s => 24 + (1 - s / mx) * 62;
  return `<svg width="${W}" height="${H}" style="margin-top:12px" font-size="11" font-family="system-ui">
<line x1="30" y1="${y(R.objectif)}" x2="${W - 10}" y2="${y(R.objectif)}" stroke="#2f6fb5" stroke-dasharray="4 4"/><text x="${W - 90}" y="${y(R.objectif) - 5}" fill="#2f6fb5">objectif ${f1(R.objectif)} s</text>
<polyline fill="none" stroke="#141414" stroke-width="2.5" points="${P.map((p, i) => x(i) + ',' + y(p.s)).join(' ')}"/>
${P.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.s)}" r="${p.cur ? 6 : 4}" fill="${p.cur ? '#1f7a3a' : '#141414'}"/><text x="${x(i)}" y="${y(p.s) - 9}" text-anchor="middle" fill="#5d5d58">${f1(p.s)}</text>`).join('')}
<text x="30" y="${H - 6}" fill="#5d5d58">${esc(P[0].d)}</text><text x="${W - 70}" y="${H - 6}" fill="#1f7a3a" font-weight="700">aujourd'hui</text>
<text x="${W / 2 - 150}" y="${H - 6}" fill="#5d5d58">📈 Convergence s / Galia (${P.length} derniers inventaires)</text></svg>`;
}

function html(R) {
  const prev = R.hist.length ? R.hist[R.hist.length - 1] : null, best = R.hist.length ? Math.min(...R.hist.map(h => h.s).filter(Boolean)) : null;
  const shop = R.shops.join(' + ') || '?', day = R.debut ? new Date(R.debut).toLocaleDateString('fr-FR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: opt.tz || 'Africa/Casablanca' }) : '';
  const pill = R.valid ? `<span class="pill" style="background:#4fd17a;color:#000">✓ VALIDÉ · ${R.faits} / ${R.N} modules sans écart</span>`
    : `<span class="pill" style="background:#ff8a80;color:#000">✗ NON VALIDÉ · ${R.faits} / ${R.N} modules${R.ecarts.length ? ` · ${R.ecarts.length} écart${R.ecarts.length > 1 ? 's' : ''}` : ''}</span>`;
  const sTile = R.sG == null ? '' : best != null && R.sG < best ? `<i class="up">🏆 record · objectif ${f1(R.objectif)}</i>` : prev ? trend(R.sG, prev.s, 's') : `<i style="color:var(--mute)">objectif ${f1(R.objectif)} s</i>`;
  const qcT = R.qc && R.qc.fiab != null ? `<div><b>${f1(R.qc.fiab)} %</b><span>fiabilité (contrôle)</span><br><i class="${R.qc.fiab >= 98 ? 'up' : 'dn'}">${R.qc.mods} module${R.qc.mods > 1 ? 's' : ''} contrôlé${R.qc.mods > 1 ? 's' : ''}</i></div>`
    : `<div><b>${R.ops.length}</b><span>opérateurs</span><br><i style="color:var(--mute)">pas de contrôle qualité</i></div>`;
  // opérateurs : 3 premiers + le plus lent
  const O = R.ops.filter(o => o.s != null), mx = Math.max(...O.map(o => o.s), 1), med = ['🥇', '🥈', '🥉'];
  const row = (o, i, last) => { const slow = last && O.length > 3; return `<tr><td>${med[i] || i + 1}</td><td><b>${esc(o.nm)}</b></td><td${slow ? ' style="color:var(--wa);font-weight:700"' : ''}>${o.s.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s</td><td><div class="bar"><i style="width:${Math.round(100 * o.s / mx)}%;background:${slow ? 'var(--wa)' : o.s > APP.KPI_LV[2] ? 'var(--ko)' : 'var(--ok)'}"></i></div></td><td>${nb(o.G)}</td><td>${o.ecarts}</td><td>${o.niveau}${slow ? ' · le plus lent' : ''}</td></tr>`; };
  const rows = O.length <= 5 ? O.map((o, i) => row(o, i, i === O.length - 1)).join('') : O.slice(0, 3).map((o, i) => row(o, i)).join('') + `<tr><td>…</td><td colspan="6" style="color:var(--mute)">${O.length - 4} autre${O.length - 4 > 1 ? 's' : ''}</td></tr>` + row(O[O.length - 1], O.length - 1, 1);
  // phases : équipe + opérateurs avec un conseil (au plus 2)
  const T = R.phases.equipe, bar = (lb, c) => `<div style="font-size:13px;font-weight:700;margin-top:6px">${esc(lb)} · ${f2(c.tot)} s / Galia</div><div class="st">${APP.PHS.map(p => `<i style="width:${(100 * (c.pg[p[0]] || 0) / (c.tot || 1)).toFixed(1)}%;background:${p[2]}"></i>`).join('')}</div>`;
  const slow = R.phases.ops.filter(c => c.tip).sort((a, b) => b.tip.gain - a.tip.gain).slice(0, 2);
  const tipTxt = NOTES.tip || (slow[0] ? `💡 ${esc(slow[0].nm)} : ${esc(slow[0].tip.lb)} ${f1(slow[0].tip.a)} ${phU(slow[0].tip.k)} contre ${f1(slow[0].tip.b)} pour l'équipe → gain possible ≈ ${f1(slow[0].tip.gain)} s / Galia.` : '✅ Rythme équilibré : aucune phase nettement plus lente que l\'équipe.');
  const phases = T ? `<div class="c"><h2>🔍 Où part le temps</h2>${bar('Moyenne des opérateurs', T)}${slow.map(c => bar(c.nm, c)).join('')}
<div class="lg">${APP.PHS.map(p => `<span><i style="background:${p[2]}"></i>${esc(p[1])}</span>`).join('')}</div>
<p style="margin:8px 0 0;font-size:14px">${tipTxt}</p></div>` : '';
  // problèmes : notes de Claude, sinon liste automatique
  let P = NOTES.problemes;
  if (!P) {
    P = [];
    const db = Object.entries(R.doublonsAutres).sort((a, b) => b[1] - a[1]);
    if (db.length) P.push({ tag: 'doublons', txt: `${R.doublons} doublon${R.doublons > 1 ? 's' : ''} · le plus gros : ${db[0][1]} chez ${db[0][0]}` });
    if (R.etiquettes.length) P.push({ tag: 'etiquettes', txt: `${R.etiquettes.length} Galia lus sur le texte ou tapés à la main → étiquettes à réimprimer` });
    if (R.nok) P.push({ tag: 'nok', txt: `${R.nok} NOK (${f1(100 * R.nok / Math.max(1, R.G + R.nok))} %)` });
    if (R.lockre || R.horloge.length) P.push({ tag: 'reseau', txt: [R.lockre ? `${R.lockre} réservations réessayées` : '', ...R.horloge.map(h => `heure décalée de ${Math.round(Math.abs(h.s) / 60)} min (${h.nm})`)].filter(Boolean).join(' · ') });
    if (R.aide.length) P.push({ tag: 'aide', txt: `${R.aide.length} demande${R.aide.length > 1 ? 's' : ''} d'aide` });
    if (R.ecarts.length) P.push({ tag: 'ecart', txt: `Modules en écart : ${R.ecarts.join(', ')}` });
  }
  const pb = P.length ? `<div class="c pb"><h2>⚠️ Problèmes détectés</h2><ul style="margin:0;padding-left:18px">${P.map(p => { const t = TAG[p.tag] || TAG.autre; return `<li><span class="tag" style="background:${t[1]};color:${t[2]}">${t[0]}</span> ${p.txt}</li>`; }).join('')}</ul></div>` : '';
  const AF = NOTES.afaire || [];
  const af = AF.length ? `<div class="c ac"><h2>✅ À faire</h2><ol>${AF.map(a => `<li><b>${esc(a.k)}</b> : ${a.txt}</li>`).join('')}</ol></div>` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
:root{--ink:#141414;--mute:#5d5d58;--line:#e2dfd6;--ok:#1f7a3a;--ko:#b3261e;--wa:#a35a00;--vi:#5b3cc4;--bl:#2f6fb5;--y:#f6c400}
body{margin:0;background:#f4f3ef;font:15px/1.4 system-ui,-apple-system,"Noto Color Emoji",sans-serif;color:var(--ink)}
.r{width:760px;padding:22px;box-sizing:border-box}.mu{color:var(--mute);font-size:13px}
.hd{background:#141414;color:#fff;border-radius:16px;padding:16px 18px}.hd h1{margin:0;font-size:24px}.hd .s{color:#bbb;font-size:14px;margin-top:2px}
.pill{display:inline-block;border-radius:20px;padding:3px 12px;font-weight:800;font-size:14px;margin-top:8px}
.c{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-top:12px}.c h2{margin:0 0 10px;font-size:18px}
.t4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.t4 div{background:#f4f3ef;border-radius:10px;padding:8px;text-align:center}.t4 b{display:block;font-size:24px}.t4 span{font-size:12px;color:var(--mute)}.t4 i{font-style:normal;font-size:12px;font-weight:700}
.up{color:var(--ok)}.dn{color:var(--ko)}
table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:6px 4px;border-bottom:1px solid var(--line);text-align:left}th{color:var(--mute);font-weight:600;font-size:13px}
.bar{height:12px;border-radius:6px;background:#eee;overflow:hidden;min-width:120px}.bar i{display:block;height:100%}
.st{display:flex;height:20px;border-radius:6px;overflow:hidden;margin:3px 0}.st i{display:block}
.lg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--mute);margin-top:6px}.lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px}
.pb li{margin:4px 0}.tag{display:inline-block;border-radius:6px;padding:0 6px;font-size:12px;font-weight:700}
.ac{border-left:6px solid var(--y);background:#fffbea}.ac ol{margin:0;padding-left:20px}.ac li{margin:6px 0}
.ft{text-align:center;color:var(--mute);font-size:12px;margin-top:10px}
</style></head><body><div class="r">
<div class="hd"><h1>🧪 Analyse · ${esc(shop)} · ${esc(R.no)}</h1><div class="s">${esc(day)} · ${R.debutH} → ${R.finH} · mode ${R.mode === 'libre' ? 'Libre' : 'Réparti'} · ${R.ops.length} opérateur${R.ops.length > 1 ? 's' : ''} · app ${esc(String(R.app || '').split(' ')[0])}</div>${pill}</div>
<div class="c"><h2>📊 Les chiffres clés</h2><div class="t4">
<div><b>${R.dur == null ? '–' : Math.round(R.dur) + ' min'}</b><span>durée</span><br>${prev ? trend(R.dur, prev.dur, 'min') : ''}</div>
<div><b>${f2(R.sG)} s</b><span>s / Galia équipe</span><br>${sTile}</div>
<div><b>${nb(R.G)}</b><span>Galia</span><br>${prev && prev.G ? `<i style="color:var(--mute)">${R.G >= prev.G ? '+' : ''}${nb(R.G - prev.G)} vs dernier</i>` : ''}</div>
${qcT}</div>${curve(R)}</div>
<div class="c"><h2>🏆 Opérateurs</h2><table><tr><th>#</th><th>Opérateur</th><th>s / Galia</th><th></th><th>Galia</th><th>Écarts</th><th>Niveau</th></tr>${rows}</table>
<p class="mu" style="margin:6px 0 0">s / Galia = temps passé dans ses modules ÷ ses Galia · 💎 &lt; ${APP.KPI_LV[0]} s · ⭐ ${APP.KPI_LV[0]} à ${APP.KPI_LV[1]} s · ✅ ${APP.KPI_LV[1]} à ${APP.KPI_LV[2]} s · 🎓 &gt; ${APP.KPI_LV[2]} s</p></div>
${phases}${pb}${af}
<div class="ft">Rapport généré par Claude à partir du 🧪 fichier d'analyse · ${esc(R.no)}</div>
</div></body></html>`;
}

(async () => {
  const R = metrics();
  if (!opt.out && !opt.html) { console.log(JSON.stringify(R, null, 1)); return; }
  const H = html(R);
  if (opt.html) fs.writeFileSync(opt.html, H);
  if (opt.out) {
    const { chromium } = require('playwright'), b = await chromium.launch();
    const p = await b.newPage({ viewport: { width: 760, height: 800 }, deviceScaleFactor: 2 });
    await p.setContent(H); await p.locator('.r').screenshot({ path: opt.out }); await b.close();
    console.log('Image : ' + opt.out);
  }
})().catch(e => { console.error(e); process.exit(1); });
