// v6.12 : alertes dans le Suivi live (mauvais module, écarts répétés) avec boutons Libérer / Voir ses modules.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('doublons venant d\'un autre module + écarts répétés → alertes chez l\'admin ; Voir / Libérer', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Amar');
  const G=['S400612001','S400612002','S400612003'];
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,3);for(const g of G)await typeScan(a,g);await nG(a,3);await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  await a.click('#pick-plan [data-m="ZZ-Z02"]');await count(a,3);for(const g of G)await typeScan(a,g);
  await a.waitForFunction(()=>/déjà dans VOTRE module ZZ-Z01/.test(document.getElementById('fb').textContent),null,{timeout:5000});
  // alerte mauvais module chez l'admin
  await adm.waitForSelector('#a-alerts:not(.hide)',{timeout:15000});
  let tx=await adm.textContent('#a-alerts');
  assert.match(tx,/🚨 1 alerte/);assert.match(tx,/ZZ-Z02 — 3 doublons « déjà dans ZZ-Z01 » \(son propre module\)/);assert.match(tx,/🔓 Libérer ZZ-Z01/);
  // 3 écarts de suite (0 scanné, 3 comptés, 3 doublons)
  for(let i=0;i<3;i++){await a.click('#b-end');await a.waitForSelector('#clo:not(.hide)');await a.click('#b-clo-no')}
  await adm.waitForFunction(()=>/3 écarts de suite/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  assert.match(await adm.textContent('#a-alerts'),/🚨 2 alertes/);
  if(process.env.SHOT)await adm.locator('#a-alerts').screenshot({path:process.env.SHOT+'/alertes.png'});
  // Voir ses modules
  await adm.click('#a-alerts [data-opv] >> nth=0');await adm.waitForSelector('#a-opan');
  assert.match(await adm.textContent('#a-opan'),/Modules de .*· 2/);
  // Libérer ZZ-Z01 depuis l'alerte → l'alerte mauvais module disparaît
  adm.once('dialog',d=>d.accept());await adm.click('#a-alerts [data-rel="ZZ-Z01"]');
  await adm.waitForFunction(()=>!/déjà dans ZZ-Z01/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  assert.match(await adm.textContent('#a-alerts'),/🚨 1 alerte/);
});
