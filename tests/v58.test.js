// v5.8 : l'admin peut libérer un module déjà VALIDÉ ; le téléphone de l'opérateur efface ses scans du module (plus de faux doublons « par vous »).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('libérer un module validé : confirmation renforcée, Galia effacés, l\'opérateur peut le refaire sans doublon', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Oussama');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);for(const g of ['S400580001','S400580002'])await typeScan(a,g);await nG(a,2);await a.click('#b-end');
  await a.waitForSelector('#pick:not(.hide)');
  await adm.waitForFunction(()=>/ZZ-Z01 · Oussama · validé · 📦 2\/2/.test(document.getElementById('a-mlist').textContent));
  await adm.waitForFunction(()=>document.querySelector('#a-mlist [data-rel="ZZ-Z01"]'));
  let w='';adm.once('dialog',d=>{w=d.message();d.accept()});await adm.click('#a-mlist [data-rel="ZZ-Z01"]');
  assert.match(w,/ZZ-Z01 est VALIDÉ par Oussama \(2 Galia\)/);
  await adm.waitForFunction(()=>/ZZ-Z01 libéré/.test(document.getElementById('a-err').textContent));
  await a.waitForFunction(()=>/ZZ-Z01 libéré par l'admin : ses scans sont effacés sur ce téléphone, le module est à refaire/.test(document.getElementById('fb').textContent),null,{timeout:15000});
  assert.equal(await a.evaluate(()=>__on.S().scans.length),0);
  await a.waitForFunction(()=>{const e=document.querySelector('#pick-plan [data-m="ZZ-Z01"]');return e&&!/\b(a|s|v)\b/.test(e.className)});
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);await typeScan(a,'S400580001');await nG(a,1);
  assert.doesNotMatch(await a.textContent('#fb'),/Doublon/);
});
test('module en écart libéré (cas CM2-M12 du 03/12) : la même personne peut le reprendre', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Younes');
  await a.click('#pick-plan [data-m="ZZ-Z02"]');await count(a,3);await typeScan(a,'S400580011');await nG(a,1);
  await a.click('#b-end');await a.waitForSelector('#clo:not(.hide)');await a.click('#b-clo-force');await a.waitForSelector('#pick:not(.hide)');
  await adm.waitForFunction(()=>document.querySelector('#a-mlist [data-rel="ZZ-Z02"]'));
  adm.once('dialog',d=>d.accept());await adm.click('#a-mlist [data-rel="ZZ-Z02"]');
  await a.waitForFunction(()=>/ZZ-Z02 libéré par l'admin/.test(document.getElementById('fb').textContent),null,{timeout:15000});
  await a.click('#pick-plan [data-m="ZZ-Z02"]');await a.waitForSelector('#pre:not(.hide)');
  assert.doesNotMatch(await a.textContent('#fb'),/déjà validé/);
});
