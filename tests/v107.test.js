// v10.7 : inventaire avec un module ouvert mais 0 Galia (👥 1) = non commencé → masqué + 🗑 ; inventaire sans date → plus de « Invalid Date » ;
// 📷 % QR de l'historique calculé tout seul au chargement de l'historique (une seule fois, jamais pendant un inventaire en cours).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const H=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');

test('pastille, cache, règle des non commencés', () => {
  assert.match(H,/<span class="ver" id="ver">v10\.([7-9]|\d\d) · \d\d\/12\/2026<\/span>/);/* v10.8 : version suivante acceptée */
  assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v10\.([7-9]|\d\d)/);
  assert.match(H,/const hZero=h=>!h\.done&&!h\.g&&\(h\.closed/);
});

test('module ouvert sans Galia → masqué et supprimable ; % QR calculé tout seul', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true,v103:true});adm.on('dialog',d=>d.accept());
  // ① inventaire avec 2 Galia, clôturé
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);const id=await adm.evaluate(()=>__on.S().adm.on.id);
  const a=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');a.on('dialog',d=>d.accept());
  await adm.waitForSelector('#a-gow:not(.hide)',{timeout:20000});await adm.click('#a-gotop');await a.waitForSelector('#pick-plan:not(.hide)',{timeout:20000});
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);for(const g of ['S400107001','S400107002'])await typeScan(a,g);await nG(a,2);await a.click('#b-end');
  await adm.waitForFunction(()=>window.__anaData&&window.__anaData().K.g>=2,null,{timeout:20000});
  await adm.evaluate(()=>document.getElementById('a-close').click());await adm.waitForFunction(i=>!!window.__rq.get(i),id,{timeout:30000});
  // ② inventaire où un module est ouvert (compté) mais aucun Galia, puis clôturé
  await adm.evaluate(()=>{window.__ck.page('nw');document.getElementById('a-new').click()});
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);const id2=await adm.evaluate(()=>__on.S().adm.on.id);
  const b=await operator(t,await linkOf(adm,'Libre (tous)'),'Said');b.on('dialog',d=>d.accept());
  await adm.waitForSelector('#a-gow:not(.hide)',{timeout:20000});await adm.click('#a-gotop');await b.waitForSelector('#pick-plan:not(.hide)',{timeout:20000});
  await b.click('#pick-plan [data-m="ZZ-Z02"]');await count(b,3);
  await adm.waitForFunction(()=>(window.__anaData&&window.__anaData().st||{}).enc>=1||/en cours/i.test(document.getElementById('ck').textContent),null,{timeout:20000}).catch(()=>{});
  await adm.evaluate(()=>document.getElementById('a-close').click());await adm.waitForFunction(()=>/clôturé/.test(document.getElementById('a-err').textContent),null,{timeout:20000});
  // ③ historique : % QR effacé pour simuler un ancien inventaire → recalculé tout seul ; le ② est masqué
  await adm.evaluate(()=>{__on.S().adm.on=null});
  await adm.evaluate(i=>window.__rq.forget(i),id);
  await adm.evaluate(()=>{window.__ck.page('hist');const h=document.getElementById('a-hist');h.classList.remove('hide');h.open=true;document.getElementById('a-hload').click()});
  await adm.waitForSelector('#a-hres table',{timeout:30000});
  await adm.waitForFunction(i=>!!window.__rq.get(i),id,{timeout:30000});
  assert.equal((await adm.evaluate(i=>window.__rq.fb(i),id)).n,2,'gardé dans Firebase, sans clic');
  await adm.waitForSelector('#a-hres details.hz',{timeout:10000});
  assert.match(await adm.textContent('#a-hres details.hz'),/1 inventaire non commencé/);
  assert.doesNotMatch(await adm.textContent('#a-hres table'),/Invalid Date/);
  await adm.evaluate(()=>document.querySelector('#a-hres details.hz').open=true);
  await adm.click(`[data-hdel="${id2}"]`);
  await adm.waitForFunction(async i=>(await window.__rq.fb(i))==='absent',id2,{timeout:20000,polling:500});
  await adm.waitForFunction(()=>!document.querySelector('#a-hres details.hz'),null,{timeout:10000});
});
