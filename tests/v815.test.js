// v8.15 : ⑤ arabe complet (anti-français) ; ① contrôle qualité à la fin, piloté par l'admin (proposition des contrôleurs, répartition, ✏️, liste du contrôleur, saisie / panneau, 🟢 / 🔴, ✅ validation finale)
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const nQ=(p,m)=>p.waitForFunction(m=>__on.S().scans.some(z=>z.q&&z.e===m),m);
const txt=(p,sel,re,ms=15000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});

test('① choix des modules (à risque d\'abord) et répartition (jamais l\'auteur, ± 1, par rack)', async (t) => {
  const {page}=await app(t);
  const r=await page.evaluate(()=>{const B=Date.now()-3600e3;
    const mk=(id,uid,o)=>({id,uid,op:'Libre (tous)',nm:uid,st:'ok',n:10,t0:B,t1:B+60e3,...o});
    const L=[mk('GB1-B01','a'),mk('GB1-B02','a',{st:'ecart'}),mk('GB1-B03','a',{ea:{r:'x'}}),mk('GB1-B04','b',{rf:1}),mk('GB1-B05','b',{t1:B+5e3}),mk('GB1-B06','b'),mk('GB1-B07','c'),mk('GB1-B08','c')];
    const as=window.__qcAssign(L.map(x=>x.id),['a','b','c'],L);return {as,L}});
  for(const x of r.L)assert.notEqual(r.as[x.id],x.uid,`${x.id} : jamais contrôlé par son auteur`);
  const n={};Object.values(r.as).forEach(u=>n[u]=(n[u]||0)+1);const v=Object.values(n);assert.ok(Math.max(...v)-Math.min(...v)<=1,'même nombre chacun ± 1 : '+JSON.stringify(n));
  assert.ok(Object.values(r.as).every(Boolean));
});

test('① contrôle à la fin : 🔒 validation → contrôleurs proposés → ✏️ → 🔎 Lancer → liste du contrôleur → 🟢 / 🔴 → ✅ VALIDÉ', async (t) => {
  await wipe();
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const L=await linkOf(adm,'Libre (tous)'),said=await operator(t,L,'Said'),omar=await operator(t,L,'Omar');
  const G={};let k=0;
  const doMod=async(p,m)=>{const g='4008150'+String(++k).padStart(2,'0');G[m]=g;await p.click(`#pick-plan [data-m="${m}"]`);await count(p,1);await typeScan(p,'S'+g);await p.waitForFunction(m=>!__on.S().sess||__on.S().scans.some(z=>z.e===m),m);await p.click('#b-end');await p.waitForSelector('#pick:not(.hide)')};
  for(const m of ['ZZ-Z01','ZZ-Z02','ZZ-Z03','ZZ-Z04'])await doMod(said,m);
  for(const m of ['ZZ-Z05','ZZ-Z06','ZZ-Z07'])await doMod(omar,m);
  // pendant le comptage : aucun contrôle proposé
  assert.ok(await said.isHidden('#pick-qc'));assert.ok(await adm.isHidden('#a-qc'),'carte contrôle cachée avant la 1re validation');
  // 🔒 1re validation
  await adm.waitForSelector('#a-stks [data-skv="ZUND"]',{timeout:20000});await adm.click('#a-stks [data-skv="ZUND"]');await txt(adm,'#a-stks',/🔒 Validé sans contrôle/);
  await adm.click('#a-stks [data-skq="ZUND"]');await adm.waitForSelector('#a-qc:not(.hide)');
  await adm.fill('#a-qcp','100');await txt(adm,'#a-qcn',/7 modules sur 7/);
  await txt(adm,'#a-qcc',/Said[\s\S]*Omar|Omar[\s\S]*Said/);assert.equal(await adm.locator('#a-qcc input:checked').count(),2,'les 2 proposés');
  assert.match(await adm.textContent('#a-qcc'),/libre/);assert.match(await adm.textContent('#a-qca'),/Répartition/);
  const d=await adm.evaluate(()=>{const d=window.__qcd;return {AS:d.AS,C:d.C.map(c=>({uid:c.uid,nm:c.nm}))}});
  const uid={};d.C.forEach(c=>uid[c.nm]=c.uid);
  for(const m of ['ZZ-Z01','ZZ-Z02','ZZ-Z03','ZZ-Z04'])assert.equal(d.AS[m],uid.Omar,`${m} → Omar`);
  for(const m of ['ZZ-Z05','ZZ-Z06','ZZ-Z07'])assert.equal(d.AS[m],uid.Said,`${m} → Said`);
  if(process.env.SHOT)await adm.locator('#a-qc').screenshot({path:process.env.SHOT+'/v815_qc_adm.png'});
  await adm.click('#a-qcgo');await txt(adm,'#a-qcr',/à faire/);await txt(adm,'#a-stks',/🔎 Contrôle 0\/7/);
  // Omar : sa liste (4 modules) ; un module qui n'est pas dans sa liste est refusé
  await omar.waitForFunction(()=>/4 modules pour vous/.test(document.getElementById('pick-qc').textContent),null,{timeout:20000});
  if(process.env.SHOT)await omar.locator('#pick-qc').screenshot({path:process.env.SHOT+'/v815_qc_op.png'});
  await omar.fill('#pick-qci','ZZ-Z05');await omar.click('#pick-qcm');await txt(omar,'#fb',/pas dans votre liste/);
  await omar.fill('#pick-qci','zz-z03');await omar.click('#pick-qcm');await omar.waitForSelector('#pre:not(.hide)');
  await count(omar,1);await typeScan(omar,'S'+G['ZZ-Z03']);await nQ(omar,'ZZ-Z03');await omar.click('#b-end');await omar.waitForSelector('#pick:not(.hide)');
  for(const m of ['ZZ-Z01','ZZ-Z02','ZZ-Z04']){await omar.waitForFunction(m=>(window.__qcl||[]).includes(m),m);await omar.evaluate(m=>window.__qcTake(m),m);await omar.waitForSelector('#pre:not(.hide)');
    await count(omar,1);await typeScan(omar,'S'+(m==='ZZ-Z04'?'400815999':G[m]));await nQ(omar,m);await omar.click('#b-end');await omar.waitForSelector('#pick:not(.hide)')}
  // Said : panneau d'un module de sa liste scanné sur le plan → contrôle
  await said.waitForFunction(()=>(window.__qcl||[]).length===3,null,{timeout:20000});
  for(const m of ['ZZ-Z05','ZZ-Z06','ZZ-Z07']){await said.evaluate(m=>rackSeen(m,m),m);await said.waitForSelector('#pre:not(.hide)');
    await count(said,1);await typeScan(said,'S'+G[m]);await nQ(said,m);await said.click('#b-end');await said.waitForSelector('#pick:not(.hide)')}
  // résultats : 1 🔴 (ZZ-Z04) → ✔ Accepter → ✅ Valider définitivement
  await txt(adm,'#a-qcr',/🔴 différence/,20000);await txt(adm,'#a-stks',/🔎 Contrôle 7\/7/,20000);
  assert.ok(await adm.isDisabled('#a-qcvf'),'pas de validation finale avec un 🔴 non traité');
  await adm.click('#a-qcr [data-qcac="ZZ-Z04"]');await txt(adm,'#a-qcr',/✔ accepté/);
  await adm.waitForSelector('#a-qcvf:not([disabled])');await adm.click('#a-qcvf');
  await txt(adm,'#a-stks',/✅ VALIDÉ · \d/);await txt(adm,'#a-qcr',/ZUND VALIDÉ · fiabilité/);
  if(process.env.SHOT)await adm.locator('#a-qc').screenshot({path:process.env.SHOT+'/v815_qc_fin.png'});
  const qc=await adm.evaluate(async()=>{const FX=__on.fx(),S=__on.S();return (await FX.F.getDocFromServer(FX.F.doc(FX.db,'inv',S.adm.on.id))).data().qc});
  assert.ok(qc.vf.ZUND&&qc.vf.ZUND.f>0&&qc.vf.ZUND.f<100);assert.equal(qc.ac['ZZ-Z04'],1);assert.equal(qc.sh.ZUND.n,7);
});

test('⑤ arabe : aucun texte français sur les écrans opérateur (accueil, plan, comptage, scan, validation, contrôle, rapport, 📋 Détails)', async (t) => {
  await wipe();const OUT=new Set();
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const L=await linkOf(adm,'Libre (tous)');
  const mk=async(nm)=>{const {page:p}=await app(t,{hash:L,lang:'ar'});await p.addInitScript(()=>{window.__arNames=['Said','Omar','Younes']});await p.evaluate(()=>{window.__arNames=['Said','Omar','Younes'];window.__arAudit=new Set()});
    p.on('dialog',async d=>{const m=d.message();if(await p.evaluate(m=>window.__arFr(m,['Said','Omar']),m).catch(()=>false))OUT.add('DIALOG '+m.slice(0,150));d.accept()});return p};
  const sc=async(p,tag)=>{await p.waitForTimeout(400);OUT.add('== '+tag+' : '+(await p.evaluate(()=>['v-start','v-scan','v-rep'].filter(i=>{const e=document.getElementById(i);return e&&e.getClientRects().length}).join(',')+' pcf='+!!(document.getElementById('pcf')||{}).getClientRects?.().length+' clo='+!!(document.getElementById('clo')||{getClientRects:()=>[]}).getClientRects().length)));for(const x of await p.evaluate(()=>window.__arScan()))OUT.add(tag+' | '+x)};
  const p=await mk('Said');await p.waitForFunction(()=>/INV/.test(document.getElementById('asg').textContent));await sc(p,'accueil');
  await p.fill('#op','Said');await p.click('#b-start');await p.waitForSelector('#pick:not(.hide)');await sc(p,'plan');
  await p.click('#pick-plan [data-m="ZZ-Z01"]');await p.waitForTimeout(500);await sc(p,'panneau');
  await count(p,2);await sc(p,'scan0');
  await typeScan(p,'S400820001');await p.waitForTimeout(600);await sc(p,'scan1');
  await p.click('#b-end');await p.waitForTimeout(600);await sc(p,'validation-ecart');
  const btn=await p.$$eval('#v-scan button:not(.hide)',b=>b.filter(x=>x.getClientRects().length).map(x=>x.id+'='+x.textContent.trim()));OUT.add('BOUTONS '+btn.join(' ; '));
  await p.click('#b-clo-redo');await p.waitForTimeout(500);await sc(p,'reprise');
  await typeScan(p,'S400820002');await p.waitForTimeout(600);await p.click('#b-end');await p.waitForSelector('#pick:not(.hide)',{timeout:10000}).catch(()=>{});await sc(p,'plan2');
  await p.click('#pick-plan [data-m="ZZ-Z02"]');await count(p,1);await p.evaluate(()=>handle('400820003',null,1));await p.waitForTimeout(500);await typeScan(p,'S400820001');await p.waitForTimeout(500);await sc(p,'doublon');
  await p.click('#b-end');await p.waitForTimeout(800);await sc(p,'plan3');
  await p.click('#b-quit').catch(()=>{});await p.waitForTimeout(400);await sc(p,'quitter');await p.click('#b-quit-no').catch(()=>{});
  await p.evaluate(()=>document.getElementById('pick-end').click());await sc(p,'reste');await p.evaluate(()=>document.getElementById('pick-fwend')&&document.getElementById('pick-fwend').click());await p.waitForTimeout(1200);await sc(p,'rapport');
  await p.evaluate(()=>{const d=document.getElementById('rdet');if(d)d.open=true});await p.waitForTimeout(500);await sc(p,'details');
  // contrôle : Omar
  const o=await mk('Omar');await o.waitForFunction(()=>/INV/.test(document.getElementById('asg').textContent));await o.fill('#op','Omar');await o.click('#b-start');await o.waitForSelector('#pick:not(.hide)');
  await adm.evaluate(async()=>{const FX=__on.fx(),S=__on.S();await FX.F.updateDoc(FX.F.doc(FX.db,'inv',S.adm.on.id),{vs:{ZUND:Date.now()}})});
  await adm.waitForSelector('#a-qc:not(.hide)',{timeout:15000});await adm.fill('#a-qcp','100');await adm.waitForSelector('#a-qcgo:not([disabled])');await adm.click('#a-qcgo');
  await o.waitForSelector('#pick-qc:not(.hide)',{timeout:20000});await sc(o,'controle');
  await o.fill('#pick-qci','ZZ-Z05');await o.click('#pick-qcm');await o.waitForTimeout(400);await sc(o,'controle-refus');
  await o.click('#pick-qcok');await o.waitForTimeout(600);await sc(o,'controle-comptage');await count(o,1);await sc(o,'controle-scan');
  await typeScan(o,'S400820001');await o.waitForTimeout(500);await o.click('#b-end');await o.waitForTimeout(800);await sc(o,'controle-fin');
  const left=[...OUT].filter(x=>!/^(==|BOUTONS)/.test(x));assert.deepEqual(left,[],'français restant :\n'+left.join('\n'));
});

test('⑤ arabe : messages, 5 phases et 6 conseils traduits', async (t) => {
  const {page}=await app(t,{lang:'ar'});const src=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8'),L=new Set();
  for(const m of src.matchAll(/\b(?:fb|signal)\(\s*(?:'(?:ko|ok|wa|du)',\s*)?(`(?:[^`\\]|\\.)*`|'(?:[^'\\]|\\.)*')/g)){const t=m[1].slice(1,-1).replace(/\\'/g,"'");if(/\$\{[^}]*\?/.test(t))continue;const x=t.replace(/\$\{[^}]*\}/g,'3');if(/[A-Za-zÀ-ÿ]{3,}/.test(x))L.add(x)}
  const r=await page.evaluate(L=>{const {PHS,PH_TIP}=window.__phAr;const o=L.map(x=>[x,arT(x)]).filter(([a,b])=>window.__arFr(b,[])).map(x=>x[0]);
    for(const q of PHS){if(window.__arFr(arT(q[1]+' 12 %'),[]))o.push('phase '+q[1])}
    for(const [k,v] of Object.entries(PH_TIP)){const lb=(PHS.find(q=>q[0]===k)||PHS[0])[1],t=arT(`💡 À améliorer : ${lb} (40 % de votre temps) → ${v}.`);if(window.__arFr(t,[]))o.push('conseil '+k+' : '+t)}
    return o},[...L]);
  assert.ok(L.size>50);assert.deepEqual(r,[]);
});
