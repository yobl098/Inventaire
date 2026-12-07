// v6.10 (remplace le recomptage v6.8) : « Refaire tout le module » dans la fenêtre d'écart.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('écart 3 scannés / 2 comptés → Refaire tout le module → scans effacés, nouveau comptage, rescans sans faux doublon, validé', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Omar');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);for(const g of ['S400680001','S400680002','S400680003'])await typeScan(a,g);await nG(a,3);
  await a.click('#b-end');await a.waitForSelector('#clo:not(.hide)');
  assert.match(await a.textContent('#i-clo'),/refaites-le en entier/);
  if(process.env.SHOT)await a.locator('#clo').screenshot({path:process.env.SHOT+'/refait.png'});
  /* v8.8 ⑯c : plus de confirm() : carte « Pourquoi refaire ? » (raison obligatoire) */await a.click('#b-clo-rec');await a.waitForSelector('#rfc:not(.hide)');
  assert.match(await a.textContent('#rf-go'),/Effacer les 3 scans/);await a.click('#rf-o [data-rf="comptage"]');await a.click('#rf-go');
  await a.waitForSelector('#pre:not(.hide)');
  assert.equal(await a.evaluate(()=>__on.S().scans.length),0);
  assert.match(await a.textContent('#fb'),/ZZ-Z01 remis à zéro/);
  await a.waitForTimeout(1500);
  await count(a,3);for(const g of ['S400680001','S400680002','S400680003'])await typeScan(a,g);await nG(a,3);
  assert.doesNotMatch(await a.textContent('#fb'),/Doublon/);
  await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  const la=await a.evaluate(()=>__on.S().sess.la.filter(e=>e.k==='refait'));
  assert.equal(la.length,1);assert.equal(la[0].n,3);assert.equal(la[0].pre,2);
  await adm.waitForFunction(()=>/ZZ-Z01 · Omar · validé · 📦 3\/3/.test(document.getElementById('a-mlist').textContent));
});
