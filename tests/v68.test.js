// v6.8 : « Recompter » dans la fenêtre d'écart.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('écart 3 scannés / 2 comptés → Recompter 3 → module validé sans écart, comptage mis à jour dans la base', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Omar');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);for(const g of ['S400680001','S400680002','S400680003'])await typeScan(a,g);await nG(a,3);
  await a.click('#b-end');await a.waitForSelector('#clo:not(.hide)');
  await a.click('#b-clo-rec');await a.waitForSelector('#rec:not(.hide)');
  assert.match(await a.textContent('#i-rec'),/Comptage actuel : 2 boxes, 3 scannées/);
  await a.fill('#reccnt','2');await a.click('#b-rec-ok');
  assert.match(await a.textContent('#i-rec'),/Même nombre \(2\)/);
  if(process.env.SHOT)await a.screenshot({path:process.env.SHOT+'/rec.png'});
  await a.fill('#reccnt','3');await a.click('#b-rec-ok');
  await a.waitForSelector('#pick:not(.hide)');
  const la=await a.evaluate(()=>__on.S().sess.la.filter(e=>e.k==='recompte'));
  assert.equal(la.length,1);assert.equal(la[0].de,2);assert.equal(la[0].vers,3);
  await adm.waitForFunction(()=>/ZZ-Z01 · Omar · validé · 📦 3\/3/.test(document.getElementById('a-mlist').textContent));
});
