// v7.7 : module validé touché sur le plan → carte avec ses Galia + « demander la libération » ; alerte admin Libérer / Refuser ; plus de « Derniers scans ».
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
async function mod(op,m,G){await op.click(`#pick-plan [data-m="${m}"]`);await count(op,G.length);for(const g of G)await typeScan(op,g);await nG(op,G.length);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)')}
test('module validé : Galia visibles, demande de libération → refus puis libération', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const op=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');
  assert.equal(await op.locator('#last').count(),0,'liste « Derniers scans » retirée');
  await mod(op,'ZZ-Z01',['S400770001','S400770002']);
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await op.waitForSelector('#pick-mine:not(.hide)');
  const tx=await op.textContent('#pick-mine');
  assert.match(tx,/ZZ-Z01 · validé par vous/);assert.match(tx,/2 Galia scannés = 2 comptées/);assert.match(tx,/400770001/);assert.match(tx,/400770002/);
  // 1re demande → l'admin refuse
  op.once('dialog',d=>d.accept());await op.click('#pmn-rq');await op.waitForSelector('#pmn-s');
  await adm.waitForFunction(()=>/demande la libération de ZZ-Z01/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  assert.match(await adm.textContent('#a-alerts'),/2 Galia · « erreur de module »/);
  if(process.env.SHOT){await op.locator('#pick-mine').screenshot({path:process.env.SHOT+'/mine.png'});await adm.locator('#a-alerts').screenshot({path:process.env.SHOT+'/lib_adm.png'})}
  await op.waitForTimeout(3200);
  adm.once('dialog',d=>d.accept());await adm.click('#a-alerts [data-hno="ZZ-Z01"]');await adm.waitForSelector('#a-alerts.hide',{state:'attached',timeout:15000});
  await op.waitForFunction(()=>/refusé de libérer ZZ-Z01/.test(document.getElementById('fb').textContent),null,{timeout:15000});
  await op.waitForSelector('#pmn-rq');
  // 2e demande → l'admin libère : le module redevient libre et les Galia sont effacés du téléphone
  op.once('dialog',d=>d.accept());await op.click('#pmn-rq');
  await adm.waitForFunction(()=>/demande la libération de ZZ-Z01/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  adm.once('dialog',d=>d.accept());await adm.click('#a-alerts [data-rel="ZZ-Z01"]');
  await op.waitForFunction(()=>/ZZ-Z01 libéré par l'admin/.test(document.getElementById('fb').textContent),null,{timeout:15000});
  assert.ok(await op.isHidden('#pick-mine'));
  assert.equal(await op.evaluate(()=>JSON.parse(localStorage.getItem('inv_galia_v1')).scans.filter(s=>s.e==='ZZ-Z01').length),0);
  const L=await op.evaluate(()=>JSON.parse(localStorage.getItem('inv_galia_v1')).sess.la.filter(e=>e.k==='aide').map(e=>[e.h,e.r||'']));
  assert.deepEqual(L,[['liberer',''],[null,'refus'],['liberer','']]);
});
