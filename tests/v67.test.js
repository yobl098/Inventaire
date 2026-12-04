// v6.7 : leçons de l'inventaire Découpe du 03/12 (INV-20261203-8U7).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('« Reprendre » après « Terminer » (tout validé) : retour au plan, le module validé n\'est pas rouvert ; pas de faux « libéré »', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Omar');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);for(const g of ['S400670001','S400670002'])await typeScan(a,g);await nG(a,2);
  await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  await a.waitForTimeout(2500);
  assert.equal(await a.evaluate(()=>__on.S().scans.length),2,'scans gardés sur le téléphone');
  assert.ok(!(await a.evaluate(()=>(__on.S().sess.la||[]).some(e=>e.k==='libere'))),'pas de faux « libéré » après la validation');
  a.once('dialog',d=>d.accept());await a.click('#pick-end');if(await a.isVisible('#pick-fw')){a.removeAllListeners('dialog');await a.click('#pick-fwend')}/* v7.8 : modules libres restants */await a.waitForSelector('#b-resume',{state:'visible'});
  await a.click('#b-resume');await a.waitForSelector('#pick:not(.hide)');
  assert.match(await a.textContent('#fb'),/Choisissez un module libre sur le plan/);
  await adm.waitForFunction(()=>/ZZ-Z01 · Omar · validé · 📦 2\/2/.test(document.getElementById('a-mlist').textContent));
  await a.waitForTimeout(1500);
  assert.match(await adm.textContent('#a-mlist'),/ZZ-Z01 · Omar · validé/);
  assert.equal(await a.evaluate(()=>__on.S().scans.length),2);
});
