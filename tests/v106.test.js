// v10.6 : 📷 % de lecture QR (KPI : historique, tuile, courbe, Excel) gardé sur le téléphone ET dans l'inventaire (calcul unique : clôture ou bouton 📷 pour l'historique) ;
// inventaires non commencés masqués + 🗑 Supprimer (Firebase) ; noms courts sous le graphique.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const H=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');

test('pastille, cache, colonne Excel, objectif 95 %', () => {
  assert.match(H,/<span class="ver" id="ver">v10\.6 · 13\/12\/2026<\/span>/);
  assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v10\.6/);
  assert.match(H,/'% lus en QR':h\.rq\?h\.rq\.p:''/);assert.match(H,/const RQ_OBJ=95,RQ_LO=85/);assert.match(H,/<th>Statut<br>📷 QR<\/th>/);
});

test('calcul du % QR et couleurs', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true,v103:true});
  const r=await adm.evaluate(()=>{const R=window.__rq;return [R.of([{src:'QR'},{src:'QR'},{src:'QR'},{src:'Texte'}]),R.of([]),R.col(96),R.col(90),R.col(80)]});
  assert.deepEqual(r[0],{p:75,n:4,q:3,t:1,s:0});assert.equal(r[1],null);assert.deepEqual(r.slice(2),['rqg','rqo','rqk']);
});

test('clôture → % QR gardé (téléphone + Firebase) ; non commencé masqué puis 🗑 ; bouton 📷 une seule fois', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true,v103:true});adm.on('dialog',d=>d.accept());
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const id=await adm.evaluate(()=>__on.S().adm.on.id);
  const a=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');a.on('dialog',d=>d.accept());
  await adm.waitForSelector('#a-gow:not(.hide)',{timeout:20000});await adm.click('#a-gotop');await a.waitForSelector('#pick-plan:not(.hide)',{timeout:20000});
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);
  for(const g of ['S400106001','S400106002'])await typeScan(a,g);await nG(a,2);await a.click('#b-end');
  await adm.waitForFunction(()=>window.__anaData&&window.__anaData().K.g>=2,null,{timeout:20000});
  await adm.click('#a-close');
  await adm.waitForFunction(i=>!!window.__rq.get(i),id,{timeout:30000});
  const loc=await adm.evaluate(i=>window.__rq.get(i),id);assert.equal(loc.n,2,'2 Galia comptés');
  await adm.waitForFunction(async i=>{const r=await window.__rq.fb(i);return r&&r.n===2},id,{timeout:20000,polling:500});
  // 2e inventaire jamais commencé, clôturé
  await adm.evaluate(()=>{window.__ck.page('nw');document.getElementById('a-new').click()});
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);const id2=await adm.evaluate(()=>__on.S().adm.on.id);assert.notEqual(id2,id);
  await adm.evaluate(()=>window.__ck.page('ck'));await adm.evaluate(()=>document.getElementById('a-close').click());await adm.waitForFunction(()=>/clôturé/.test(document.getElementById('a-err').textContent),null,{timeout:20000});
  // historique
  await adm.evaluate(()=>{window.__ck.page('hist');const h=document.getElementById('a-hist');h.classList.remove('hide');h.open=true;document.getElementById('a-hload').click()});
  await adm.waitForSelector('#a-hres table',{timeout:30000});
  await adm.waitForSelector('#a-hres details.hz',{timeout:10000});
  const tab=await adm.textContent('#a-hres table');assert.match(tab,/Statut📷 QR/);
  const no2=await adm.evaluate(i=>window.__on.S().adm.on.id,id2);
  assert.match(await adm.textContent('#a-hres details.hz'),/1 inventaire non commencé/);
  await adm.evaluate(()=>document.querySelector('#a-hres details.hz').open=true);
  await adm.evaluate(i=>{window.__ck.page('nw')},null);/* quitter l'inventaire ouvert ici n'est pas nécessaire : il faut juste ne pas être dessus */
  await adm.evaluate(()=>{__on.S().adm.on=null});
  await adm.evaluate(()=>{window.__ck.page('hist')});
  await adm.click(`[data-hdel="${id2}"]`);
  await adm.waitForFunction(async i=>(await window.__rq.fb(i))==='absent',id2,{timeout:20000,polling:500});
  await adm.waitForFunction(()=>!document.querySelector('#a-hres details.hz'),null,{timeout:10000});/* plus de non commencé */
  // ancien inventaire jamais calculé → bouton 📷 → calculé une fois
  await adm.evaluate(i=>window.__rq.forget(i),id);
  await adm.evaluate(()=>document.getElementById('a-hload').click());
  await adm.waitForSelector('#a-hrq',{timeout:30000});assert.match(await adm.textContent('#a-hrq'),/1 inventaire \(≈ 2 lectures, une seule fois\)/);
  await adm.click('#a-hrq');
  await adm.waitForFunction(()=>/c'est gardé/.test((document.getElementById('a-hrqi')||{}).textContent||''),null,{timeout:30000}).catch(()=>{});
  await adm.waitForFunction(i=>!!window.__rq.get(i),id,{timeout:20000});
  assert.equal(await adm.locator('#a-hrq').count(),0,'bouton disparu : plus rien à calculer');
  assert.equal((await adm.evaluate(i=>window.__rq.fb(i),id)).n,2,'gardé dans Firebase');
  if(process.env.SHOT){await adm.setViewportSize({width:400,height:1200});await adm.locator('#a-hres').screenshot({path:process.env.SHOT+'/v106_hist.png'})}
});
