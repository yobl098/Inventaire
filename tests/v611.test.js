// v6.11 : leçons de l'inventaire Découpe INV-20261203-E63 (module scanné sous le mauvais nom, « Terminer » visible chez l'admin).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('boxes déjà dans un autre de MES modules → alerte « mauvais module » ; Terminer → « 🏁 terminé » chez l\'admin', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Amar');
  const G=['S400611001','S400611002','S400611003'];
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,3);for(const g of G)await typeScan(a,g);await nG(a,3);await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  await a.click('#pick-plan [data-m="ZZ-Z02"]');await count(a,3);for(const g of G)await typeScan(a,g);
  await a.waitForFunction(()=>/déjà dans VOTRE module ZZ-Z01/.test(document.getElementById('fb').textContent),null,{timeout:5000});
  assert.match(await a.textContent('#fb'),/Demandez à l'admin de libérer ZZ-Z01, puis refaites ZZ-Z02 et ZZ-Z01/);
  a.once('dialog',d=>d.accept());await a.click('#b-chg');
  await a.waitForSelector('#pick:not(.hide)');
  a.once('dialog',d=>d.accept());await a.click('#pick-end');if(await a.isVisible('#pick-fw')){a.removeAllListeners('dialog');await a.click('#pick-fwend')}/* v7.8 : modules libres restants */await a.waitForSelector('#b-resume',{state:'visible'});
  await adm.waitForFunction(()=>/🏁 terminé \d\d:\d\d/.test(document.getElementById('a-ops').textContent),null,{timeout:15000});
  if(process.env.SHOT)await adm.locator('#a-ops').screenshot({path:process.env.SHOT+'/fin.png'});
});
