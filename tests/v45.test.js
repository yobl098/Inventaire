// v4.5 : pas de NOK après la validation du module, retrait d'un Galia depuis la liste d'écart, journal plus propre.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count,typeScan}=require('./harness');
async function local(t){const a=await openApp();t.after(()=>a.browser.close());return a.page}

test('liste d\'écart : toucher un Galia le retire ; module validé si le compte devient juste', async (t) => {
  const page=await local(t);await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});await count(page,1);
  await typeScan(page,'S400111111');await typeScan(page,'S400222222');await page.click('#b-end');
  assert.match(await page.textContent('#i-clo'),/2 scannés ≠ 1/);
  page.once('dialog',d=>d.accept());await page.click('#clo-l [data-rm="400111111"]');
  assert.equal(await page.textContent('#locv'),'GB1-B02','module validé automatiquement');
  const la=await page.evaluate(()=>__on.S().sess.la);
  assert.ok(la.some(e=>e.k==='undo'&&e.g==='400111111'&&e.via==='liste'));
  assert.equal(await page.evaluate(()=>__on.S().scans.map(x=>x.g).join()),'400222222');
});

test('pas de faux NOK : une étiquette vue juste avant la validation ne compte pas', async (t) => {
  const page=await local(t);await startInventory(page,{shop:'ABL'});await count(page,1);
  await typeScan(page,'S400111111');
  await page.evaluate(()=>window.__handle('F67DR50FA01_KZ'));   // référence vue sans Galia
  await page.click('#b-end');await page.waitForTimeout(4500);
  assert.equal(await page.evaluate(()=>__on.S().nok),0);
});

test('NOK toujours compté si le module continue', async (t) => {
  const page=await local(t);await startInventory(page,{shop:'ABL'});await count(page,2);
  await typeScan(page,'S400111111');await page.evaluate(()=>window.__handle('F67DR50FA01_KZ'));await page.waitForTimeout(4500);
  assert.equal(await page.evaluate(()=>__on.S().nok),1);
});
