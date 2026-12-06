// v7.23 : plan LÉGER : sur le plan, les téléphones suivent 1 résumé (inv/{id}/p/s) au lieu de tous les verrous m/ ; l'admin le corrige ; ancien inventaire = ancienne écoute.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const see=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:15000});
test('plan léger : résumé du plan, mises à jour, rendre, libérer, correction admin, règles, ancien inventaire', async (t) => {
  const adm=await adminLogin(t);
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const L=await linkOf(adm,'Libre (tous)');
  const om=await operator(t,L,'Omar'),sa=await operator(t,L,'Said');
  // le plan de Said suit le résumé (pas l'ancienne écoute)
  await see(sa,()=>window.__pl&&window.__pl().psm!==null&&window.__opw==='all');assert.deepEqual((await sa.evaluate(()=>window.__pl())).leg,{});
  // Omar prend ZZ-Z01 → Said le voit pris par Omar (via le résumé)
  await om.click('#pick-plan [data-m="ZZ-Z01"]');await count(om,1);
  await see(sa,()=>{const x=window.__pl().psm['ZZ-Z01'];return x&&x.s==='e'&&x.nm==='Omar'});
  await see(sa,()=>{const x=window.__opm()['ZZ-Z01'];return x&&x.st==='encours'&&x.nm==='Omar'});
  // Omar valide → validé chez Said avec le nombre de Galia et les heures (classement)
  await typeScan(om,'S400723001');await nG(om,1);await om.click('#b-end');await om.waitForSelector('#pick:not(.hide)');
  await see(sa,()=>{const x=window.__opm()['ZZ-Z01'];return x&&x.st==='ok'&&x.n===1&&x.t1>=x.t0&&x.t0>0});
  // Omar prend ZZ-Z02 puis le rend → redevient libre chez Said
  await om.click('#pick-plan [data-m="ZZ-Z02"]');await count(om,2);
  await see(sa,()=>!!window.__opm()['ZZ-Z02']);
  om.once('dialog',d=>d.accept());await om.click('#b-chg');
  await see(sa,()=>!window.__opm()['ZZ-Z02']&&!window.__pl().psm['ZZ-Z02']);
  // l'admin libère ZZ-Z01 → libre chez Said
  await adm.waitForFunction(()=>document.querySelector('#a-mlist [data-rel="ZZ-Z01"]'));adm.once('dialog',d=>d.accept());await adm.click('#a-mlist [data-rel="ZZ-Z01"]');
  await see(sa,()=>!window.__opm()['ZZ-Z01']&&!window.__pl().psm['ZZ-Z01']);
  // résumé faux (entrée effacée alors que le verrou existe) → l'admin le corrige
  await om.waitForSelector('#pick:not(.hide)');await om.click('#pick-plan [data-m="ZZ-Z03"]');await count(om,3);
  await see(sa,()=>!!window.__pl().psm['ZZ-Z03']);
  await om.evaluate(()=>window.__v723.pPut('ZZ-Z03',null));await see(sa,()=>!window.__pl().psm['ZZ-Z03']);
  await adm.waitForFunction(async()=>(await window.__pFix(1))>0,null,{timeout:15000});
  await see(sa,()=>{const x=window.__pl().psm['ZZ-Z03'];return x&&x.nm==='Omar'});
  // règles : Said ne peut pas écrire l'entrée d'Omar
  await sa.evaluate(()=>window.__v723.pPut('ZZ-Z03',{s:'o',n:9}));await sa.waitForTimeout(1500);
  assert.equal(await sa.evaluate(()=>window.__pl().psm['ZZ-Z03'].nm),'Omar');
  // inventaire sans résumé (publié avant la v7.23) → ancienne écoute de tous les verrous, le plan reste juste
  await adm.evaluate(()=>window.__v723.pDelAdm());
  await see(sa,()=>Object.keys(window.__pl().leg).length===1);
  await see(sa,()=>{const x=window.__opm()['ZZ-Z03'];return x&&x.st==='encours'&&x.nm==='Omar'});
});
