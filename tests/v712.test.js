// v7.12 : ⑤ simulation, ① étiquettes à réimprimer, ⑧ consommation Firebase, ⑥ contrôle qualité, ④ écran TV.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan,downloadTo}=require('./harness'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const {emuUp,emuDown,app,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const txt=(p,sel,re,ms=15000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});

test('simulation, étiquettes à réimprimer, Firebase, contrôle qualité (% admin), écran TV', async (t) => {
  await wipe();
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const said=await operator(t,await linkOf(adm,'Libre (tous)'),'Said');
  const G={'ZZ-Z01':'400712001','ZZ-Z02':'400712002','ZZ-Z03':'400712003'};
  for(const [i,[m,g]] of Object.entries(G).entries()){await said.click(`#pick-plan [data-m="${m}"]`);await count(said,1);
    if(m==='ZZ-Z03')await said.evaluate(g=>handle(g,null,1),g);else await typeScan(said,'S'+g);await nG(said,i+1);await said.click('#b-end');await said.waitForSelector('#pick:not(.hide)')}
  // ⑤ simulation (sans obligation)
  await adm.waitForSelector('#a-sim:not(.hide)',{timeout:20000});assert.match(await adm.textContent('#a-sim'),/maintenant/);
  const T=await adm.evaluate(()=>{const d=new Date(Date.now()+3*3600e3);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')});
  await adm.fill('#a-simh',T);await txt(adm,'#a-simr',/il faudrait 1 opérateur/);
  assert.match(await adm.textContent('#a-sim'),/aucune alerte/);
  // ① étiquettes : le Galia saisi à la main est listé ; « Vu » avec l'historique
  await txt(adm,'#a-lbl',/400712003/);assert.match(await adm.textContent('#a-lbln'),/\(1\)/);assert.ok(!/400712001/.test(await adm.textContent('#a-lbl')));
  await adm.evaluate(()=>window.__lblH({'400712003':2}));assert.match(await adm.textContent('#a-lbll'),/3×/);
  // ⑧ consommation Firebase : v7.22 → carte « Firebase aujourd'hui » (compteur du jour, testé dans v722 ; désactivé dans les anciens tests)
  assert.match(await adm.textContent('#a-fbq'),/Firebase aujourd'hui/);
  // ⑥ contrôle qualité : % rempli par l'admin
  // v8.15 : contrôle À LA FIN : 🔒 1re validation du stock, contrôleurs proposés (Omar, présent), répartition, 🔎 Lancer
  const omar=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');
  await adm.evaluate(async()=>{const FX=__on.fx(),S=__on.S();await FX.F.updateDoc(FX.F.doc(FX.db,'inv',S.adm.on.id),{vs:{ZUND:Date.now()}})});/* 3 modules sur 7 : 1re validation écrite directement */
  await txt(adm,'#a-stks',/Validé sans contrôle/);
  await adm.waitForSelector('#a-qc:not(.hide)');await adm.fill('#a-qcp','60');await txt(adm,'#a-qcn',/2 modules sur 3/);
  await txt(adm,'#a-qcc',/Omar/);assert.equal(await adm.locator('#a-qcc input:checked').count(),1,'Omar seul coché (Said a compté les modules)');
  await adm.waitForSelector('#a-qcgo:not([disabled])');await adm.click('#a-qcgo');await txt(adm,'#a-qcr',/à faire/);
  let qm=null;for(let i=0;i<30&&!qm;i++){qm=await said.evaluate(async()=>{const FX=__on.fx(),S=__on.S();const d=await FX.F.getDocFromServer(FX.F.doc(FX.db,'inv',S.sess.on.id));return (d.data().qc||{}).mods||null});if(!qm)await said.waitForTimeout(500)}
  assert.equal(qm.length,2);
  // Said ne peut pas contrôler ses propres modules (règles) et ne voit pas la carte
  const err=await said.evaluate(async m=>{const FX=__on.fx(),S=__on.S();try{await FX.F.setDoc(FX.F.doc(FX.db,'inv',S.sess.on.id,'q',m),{op:'Libre (tous)',nm:'Said',uid:FX.auth.currentUser.uid,st:'encours'});return 'ok'}catch(e){return e.code}},qm[0]);
  assert.equal(err,'permission-denied');assert.ok(await said.isHidden('#pick-qc'));
  // Omar contrôle les 2 modules : le 1er juste, le 2e avec un Galia faux
  await omar.waitForSelector('#pick-qc:not(.hide)');const m1=(await omar.textContent('#pick-qc .big')).trim();assert.ok(qm.includes(m1));
  if(process.env.SHOT)await omar.locator('#pick-qc').screenshot({path:process.env.SHOT+'/qc-op.png'});
  await omar.click('#pick-qcok');await omar.waitForSelector('#pre:not(.hide)');assert.match(await omar.textContent('#locbox'),/Contrôle qualité/);
  await count(omar,1);await typeScan(omar,'S'+G[m1]);await nG(omar,1);await omar.click('#b-end');await omar.waitForSelector('#pick:not(.hide)');
  await omar.waitForSelector('#pick-qc:not(.hide)');const m2=(await omar.textContent('#pick-qc .big')).trim();assert.notEqual(m1,m2);
  await omar.click('#pick-qcok');await count(omar,1);await typeScan(omar,'S400719999');await nG(omar,1);await omar.click('#b-end');await omar.waitForSelector('#pick:not(.hide)');
  await omar.waitForSelector('#pick-qc',{state:'hidden'});/* v8.0 : attente (test instable : la carte se cache juste après le retour au plan) */
  assert.equal(await omar.evaluate(()=>__on.S().scans.length),0,'scans de contrôle retirés du téléphone');
  const nb=await omar.evaluate(async()=>{const FX=__on.fx(),S=__on.S();return (await FX.F.getDocs(FX.F.collection(FX.db,'inv',S.sess.on.id,'g'))).size});
  assert.equal(nb,3,'pas de Galia de contrôle dans la base des scans');
  await txt(adm,'#a-qcr',/Fiabilité 33,3 %/,20000);assert.match(await adm.textContent('#a-qcr'),/400719999/);
  if(process.env.SHOT)await adm.locator('#a-qc').screenshot({path:process.env.SHOT+'/qc-adm.png'});
  // v7.13 : le fichier d'analyse contient le contrôle qualité, lu par la compétence « analyse-inventaire »
  const f=await downloadTo(adm,'#a-ojson','analyse_qc.json'),j=JSON.parse(fs.readFileSync(f,'utf8'));
  assert.deepEqual([...j.qc.mods].sort(),[...qm].sort());assert.equal(j.controles.length,2);assert.ok(j.controles.every(c=>c.st==='ok'&&Array.isArray(c.gl)));
  const R=JSON.parse(execFileSync('node',[path.join(__dirname,'../.claude/skills/analyse-inventaire/scripts/rapport.js'),f],{encoding:'utf8'}));
  assert.equal(R.G,3);assert.equal(R.qc.mods,2);assert.equal(Math.round(R.qc.fiab*10)/10,33.3,'même fiabilité que l\'admin');assert.equal(R.etiquettes.length,1,'Galia saisi = étiquette à réimprimer');
  assert.equal(R.ops[0].nm,'Said');
  // ④ écran TV (lien de l'admin)
  const href=await adm.getAttribute('#a-tvl','href');assert.match(href,/\?tv=INV-/);
  const {page:tv}=await app(t,{search:href.slice(href.indexOf('?'))});await txt(tv,'#v-tv',/LIVE/);await txt(tv,'#v-tv',/43 %/);
  assert.match(await tv.textContent('#v-tv'),/Said/);assert.ok(await tv.isHidden('header'));
  if(process.env.SHOT){await tv.setViewportSize({width:1280,height:720});await tv.screenshot({path:process.env.SHOT+'/tv.png'})}
});
