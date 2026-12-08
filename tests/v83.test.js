// v8.3 : inventaire général multi-stock = UN inventaire (n° sans stock), toujours sur l'accueil des opérateurs ;
// l'opérateur choisit son shopstock (1 à la fois, 🔁 Changer de stock) ; 🔒 Valider <stock> (admin) ferme ses modules ;
// Excel général = Synthèse par stock + 1 sheet par stock ; Excel / analyse d'un stock validé ; TV « ✅ VALIDÉ hh:mm » ; fiche de formation en arabe.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {openApp,count,typeScan,downloadTo,readXlsx}=require('./harness');
const {emuUp,emuDown,app,adminLogin,publish,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const txt=(p,sel,re,ms=15000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});

test('inventaire général ZUND + ABL : 1 inventaire, accueil, choix du stock, validation du stock, Excel', async (t) => {
  await wipe();
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.click('#a-mode [data-v="libre"]');
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  await adm.click('#a-shops >> text=ABL');await adm.click('#a-add');
  await publish(adm,'Younes',{appr:false});
  const I=await adm.evaluate(async()=>{const S=window.__on.S(),{F,db}=window.__on.fx(),id=S.adm.on.id,d=(await F.getDoc(F.doc(db,'inv',id))).data(),l=(await F.getDoc(F.doc(db,'pub','live'))).data().l;return {id,no:d.no,shops:d.shops,n:d.mods.length,live:!!l[id]}});
  assert.match(I.no,/^INV-\d{8}-\d{4}$/,'n° sans stock (plusieurs shopstocks)');assert.deepEqual(I.shops,['ZUND','ABL']);assert.equal(I.n,8);
  assert.ok(I.live,'case 🚪 décochée : quand même sur l\'accueil des opérateurs');
  // opérateur : depuis l'accueil, entre directement (pas d'accord demandé)
  const {page:op}=await app(t,{});await txt(op,'#lv',new RegExp(I.no));
  if(await op.isVisible('#lv-nm'))await op.fill('#lv-nm','Said');else await op.fill('#op','Said');await op.click('#lv [data-lj]');
  await op.waitForSelector('#pick.chs');assert.equal(await op.locator('#pick-stk [data-stk]').count(),2);
  assert.match(await op.textContent('#pick-stk'),/Quel shopstock/);
  if(process.env.SHOT)await op.locator('#pick').screenshot({path:process.env.SHOT+'/op_stock.png'});
  await op.click('#pick-stk [data-stk="ABL"]');await op.waitForSelector('#pick:not(.chs) #pick-plan [data-m="ABL"]');
  assert.equal(await op.locator('#pick-plan [data-m="ZZ-Z01"]').count(),0,'plan du stock choisi seulement');
  assert.match(await op.textContent('#pick-stk'),/ABL[\s\S]*Changer de stock/);
  await op.click('#pick-plan [data-m="ABL"]');await count(op,1);await typeScan(op,'S400830001');await nG(op,1);
  await op.waitForFunction(()=>/synchronisé/.test(document.getElementById('s-sync').textContent));
  await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)');
  await txt(op,'#pick-i',/ABL terminé/);
  // admin : 🔒 Valider ABL
  await adm.waitForSelector('#a-stks [data-skv="ABL"]');assert.equal(await adm.locator('#a-stks [data-skv="ZUND"]').count(),0,'ZUND pas fini');
  if(process.env.SHOT)await adm.locator('#a-stks').screenshot({path:process.env.SHOT+'/adm_val1.png'});
  await adm.click('#a-stks [data-skv="ABL"]');await txt(adm,'#a-stks',/Validé sans contrôle/);/* v8.15 : 1re validation = « 🔒 Validé sans contrôle » */
  if(process.env.SHOT)await adm.locator('#a-stks').screenshot({path:process.env.SHOT+'/adm_val2.png'});
  assert.ok(await adm.evaluate(async id=>{const {F,db}=window.__on.fx();return !!(await F.getDoc(F.doc(db,'inv',id))).data().vs.ABL},I.id));
  // opérateur : ABL fermé (✅), passe à ZUND
  await op.waitForSelector('#pick.chs');/* son stock validé → retour tout seul au choix du stock */
  await op.waitForFunction(()=>document.querySelector('#pick-stk [data-stk="ABL"]').disabled);
  assert.match(await op.textContent('#pick-stk [data-stk="ABL"]'),/Validé/);
  await op.click('#pick-stk [data-stk="ZUND"]');await op.waitForSelector('#pick-plan [data-m="ZZ-Z01"]');
  assert.equal(await op.evaluate(()=>window.__on.S().sess.sh),'ZUND');
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await count(op,1);await typeScan(op,'S400830002');await nG(op,2);
  await op.waitForFunction(()=>/synchronisé/.test(document.getElementById('s-sync').textContent));
  // Excel général : Synthèse par stock + 1 sheet par stock
  const x=readXlsx(await downloadTo(adm,'#a-oxls','v83_general.xlsx'));
  assert.deepEqual(Object.keys(x),['Synthèse','ZUND','ABL','Modules','Anomalies']);
  const sy=x['Synthèse'].map(r=>r.join('|'));
  assert.ok(sy.some(r=>/^ABL\|1\|1\|0\|1\|✅ VALIDÉ \d\d:\d\d$/.test(r)),sy.join('\n'));assert.ok(sy.some(r=>/^ZUND\|7\|0\|0\|1\|⏳ en cours$/.test(r)),sy.join('\n'));
  assert.equal(x.ABL[2][0],'400830001');assert.equal(x.ABL.length,3);
  // Excel du stock validé seul
  const y=readXlsx(await downloadTo(adm,'#a-stks [data-skx="ABL"]','v83_abl.xlsx'));
  assert.deepEqual(Object.keys(y),['Synthèse','ABL','Modules','Anomalies']);assert.equal(y.Modules.length,2);
  assert.ok(y['Synthèse'].some(r=>r[0]==='Shopstock'&&r[1]==='ABL'));
  // analyse du stock validé
  const f=await downloadTo(adm,'#a-stks [data-skj="ABL"]','v83_abl.json'),j=JSON.parse(require('fs').readFileSync(f,'utf8'));
  assert.equal(j.stock,'ABL');assert.deepEqual(j.galia.map(g=>g.g),['400830001']);assert.deepEqual(j.inventaire.shops,['ABL']);
});

test('écran TV : un inventaire, plusieurs stocks → vue plant, stock validé « ✅ VALIDÉ hh:mm »', async () => {
  const {page,browser}=await openApp({search:'?tv=x'});
  try{await page.waitForTimeout(600);
    await page.evaluate(()=>{window.__tvNoW=true;const Z=allMods('ZUND').map(m=>m.id),t=Date.now()-6e5;
      window.__tvSet({no:'INV-20261206-2054',shops:['ZUND','ABL'],mods:[...Z,'ABL'],open:true,vs:{ABL:new Date(2026,11,6,21,5).getTime()}},[{id:'ABL',st:'ok',n:4,pre:4,nm:'Said',t0:t,t1:t+6e4},{id:Z[0],st:'encours',nm:'Ali',t0:t}],[])});
    assert.ok(await page.isVisible('.tvsvg'),'vue plant');
    assert.match(await page.textContent('#v-tv .th'),/🏭 Plant · INV-20261206-2054/);
    assert.match(await page.textContent('.tvsc[data-tvs="ABL"]'),/✅ VALIDÉ 21:05/);
    if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+'/tv83.png'});
    assert.deepEqual(await page.evaluate(()=>window.__tvS.filter(k=>k.st!=='out').map(k=>[k.sh,k.st])),[['ZUND','run'],['ABL','val']]);
  }finally{await browser.close()}
});

test('fiche de formation : 🇫🇷 / 🇲🇦, même fiche en arabe (droite à gauche)', async () => {
  const {page,browser}=await openApp({});
  try{const R=await page.evaluate(()=>{const t=Date.now(),L=[5.2,4.1].map((s,i)=>({s,h:{t0:t-(2-i)*864e5}})),o={nm:'Said',L,g:900,s:4.1,ec:0,m:40},c={U:{cpt:40,cam:6,lect:2.4,manip:1.9,fin:9,entre:35}},T={U:{cpt:28,cam:5,lect:1.8,manip:1.2,fin:8,entre:22}};
      const f=fichePNG(o,3.4,c,T),a=fichePNG(o,3.4,c,T,true);return {f:[f.width,f.height],a:[a.width,a.height],d:f.toDataURL()!==a.toDataURL()}});
    assert.equal(R.a[0],800);assert.ok(R.a[1]>900);assert.ok(R.d,'image différente en arabe');
  }finally{await browser.close()}
});
