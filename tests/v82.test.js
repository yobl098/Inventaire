// v8.2 : 🔄 bouton Actualiser ; n° INV-AAAAMMJJ-HHMM-STOCK ; (v8.3 : plusieurs shopstocks = 1 inventaire général) ;
// écran TV : vue plant = tous les inventaires en cours, toucher un stock → son inventaire ; pastille Firebase = réel + à venir (hachuré).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
const {emuUp,emuDown,adminLogin,publish}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);

test('n° lisible : date + heure + shopstock (sans accent)', async () => {
  const {page,browser}=await openApp({});
  try{assert.equal(await page.evaluate(()=>__invNo(new Date(2026,11,6,14,32),['Découpe','Glaçage'])),'INV-20261206-1432-DECOUPE-GLACAGE');
    assert.match(await page.evaluate(()=>__invNo(Date.now())),/^INV-\d{8}-\d{4}$/);
  }finally{await browser.close()}
});

test('🔄 Actualiser : direct hors inventaire, confirmation pendant un inventaire (texte arabe prévu)', async () => {
  const {page,browser}=await openApp({});
  try{await page.evaluate(()=>{window.__noReload=true});assert.ok(await page.isVisible('#rfr'));
    await page.click('#rfr');await page.waitForFunction(()=>window.__rfDone===1);
    await page.fill('#op','Ali');await page.click('#shops >> text=ZUND');await page.click('#b-start');await page.waitForSelector('#v-scan:not(.hide)');
    let msg='';page.once('dialog',d=>{msg=d.message();d.dismiss()});await page.click('#rfr');await page.waitForTimeout(300);
    assert.match(msg,/Rien n'est perdu/);assert.equal(await page.evaluate(()=>window.__rfDone),1,'annulé : pas rechargé');
    page.once('dialog',d=>d.accept());await page.click('#rfr');await page.waitForFunction(()=>window.__rfDone===2);
    assert.ok(await page.evaluate(()=>!!window.__RFA()),'traduction arabe du message');
  }finally{await browser.close()}
});

test('Publier 2 shopstocks → 1 inventaire général (v8.3 : plus de découpage), pastille Firebase', async (t) => {
  const adm=await adminLogin(t);
  await adm.click('#a-mode [data-v="libre"]');
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  await adm.click('#a-shops >> text=Glaçage');await adm.click('#a-add');
  await publish(adm,'Younes',{appr:true});
  const d=await adm.evaluate(async()=>{const S=window.__on.S(),{F,db}=window.__on.fx(),id=S.adm.on.id,x=(await F.getDoc(F.doc(db,'inv',id))).data();return {no:x.no,shops:x.shops.join()}});
  assert.match(d.no,/^INV-\d{8}-\d{4}$/);assert.equal(d.shops,'ZUND,Glaçage');
  // pastille Firebase : réel seulement + prévision à part (inventaire ouvert sans compteur = 0 réel)
  const T=await adm.evaluate(()=>{window.__noFq=false;const d=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date());
    window.__fqSet({FQDAY:{d,inv:[{id:'X1',no:'N1',mods:Array.from({length:100},(_,i)=>'m'+i),mode:'libre',open:true},{id:'X2',no:'N2',mods:['a','b'],mode:'libre',open:false}],dev:{},iq:{}}});
    const T=window.__fqTot();return {L:T.L.map(x=>[x.k,x.r,x.fr]),f:T.f.r,pill:document.getElementById('fbpill').textContent}});
  assert.deepEqual(T.L[0],['m',0,3520],'ouvert : 0 réel, 3 520 lectures à venir (3 opérateurs en Libre)');
  assert.equal(T.L[1][0],'e','clôturé sans compteur : estimation comptée');assert.equal(Math.round(T.f),2816);/* v8.8 : × 0,8 */
  assert.match(T.pill,/📉 Firebase 📖 \d % · ✍️ \d %\+1[12] %/,"v8.8 : recalé (×0,8 lectures, ×1,12 écritures) : à venir = max(lectures 6 %, écritures 12 %)");
});

test('écran TV : plusieurs inventaires en cours → vue plant de tous, toucher un stock → son inventaire', async () => {
  const {page,browser}=await openApp({search:'?tv=x'});
  try{await page.waitForTimeout(600);
    await page.evaluate(()=>{window.__tvNoW=true;const ms=sh=>allMods(sh).map(m=>m.id),D=ms('Découpe'),G=ms('Glaçage'),t=Date.now()-6e5,s={};
      D.slice(0,5).forEach((id,i)=>s[id]={u:'u1',s:i===2?'x':'o',nm:'Said',n:10,a:t+i*6e4,b:t+i*6e4+5e4});s[D[5]]={u:'u1',s:'e',nm:'Said',a:Date.now()};
      window.__tvSetM([{id:'A',ct:2,inv:{no:'INV-20261206-1432-DECOUPE',shops:['Découpe'],mods:D,open:true},s},{id:'B',ct:1,inv:{no:'INV-20261206-1432-GLACAGE',shops:['Glaçage'],mods:G,open:true},s:{}}])});
    assert.ok(await page.isVisible('.tvsvg'),'vue plant');
    const S=await page.evaluate(()=>window.__tvS.filter(k=>k.st!=='out').map(k=>[k.sh,k.st,k.d.done]));
    assert.deepEqual(S,[['Découpe','run',5],['Glaçage','todo',0]]);
    assert.match(await page.textContent('.tvsc[data-tvs="Découpe"]'),/INV-20261206-1432-DECOUPE/);
    assert.match(await page.textContent('#v-tv .th'),/2 inventaires en cours/);
    await page.click('.tvsc[data-tvs="Glaçage"]');
    assert.match(await page.textContent('#v-tv .th'),/Glaçage · INV-20261206-1432-GLACAGE/);
    await page.click('#tv-back');await page.click('svg .tvst[data-tvs="Découpe"]');
    assert.match(await page.textContent('#v-tv .th'),/INV-20261206-1432-DECOUPE/);
    assert.deepEqual(await page.evaluate(()=>[__tv.N,__tv.done,__tv.ec]),[424,5,1] /* v10.9 : 424 modules */);
  }finally{await browser.close()}
});
