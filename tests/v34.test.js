const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,typeScan,count,downloadXlsx}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
test('comptage avant le scan : scan refusé tant que le nombre n\'est pas saisi', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});
  assert.ok(await page.isVisible('#pre')); assert.equal(await page.isVisible('#b-cam'),false);
  assert.match(await page.textContent('#l-pre'),/GB1-B01/);
  await page.click('#v-scan details:not(#mgl) > summary'); await page.fill('#scan','S400111111'); await page.press('#scan','Enter');
  assert.equal(await page.textContent('#c-g'),'0'); assert.match(await page.textContent('#fb'),/nombre de boxes/);
  await page.fill('#precnt','abc'); await page.click('#pre-ok'); assert.ok(await page.isVisible('#pre'));
  await count(page,2); assert.equal(await page.isVisible('#pre'),false); assert.ok(await page.isVisible('#b-cam'));
});
test('validation sans nouvelle saisie : égal → module suivant, qui redemande le comptage', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});
  await count(page,2); await typeScan(page,'S400111111'); await typeScan(page,'S400111112');
  await page.click('#b-end');
  assert.equal(await page.textContent('#locv'),'GB1-B02'); assert.ok(await page.isVisible('#pre'));
  assert.equal(await page.locator('#nman').count(),0,'plus de saisie à la fin');
});
test('écart : nombre compté avant le scan affiché, non modifiable', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'ABL'});
  await count(page,3); await typeScan(page,'S400111111'); await page.click('#b-end');
  assert.match(await page.textContent('#i-clo'),/1 scannés ≠ 3 comptés avant le scan \(2 manquants\)/);
  await page.click('#b-clo-force');
  const x = await downloadXlsx(page); const m=x.Modules[1]; assert.deepEqual([m[0],m[2],m[3]],['ABL',1,3]);/* v10.3 : colonne « Écart » retirée */
});
test('« Envoyer le rapport » à la place de « Exporter Excel »', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'ABL'});
  await page.click('#b-quit'); assert.match(await page.textContent('#b-quit-xls'),/Envoyer le rapport/);
  await page.click('#b-quit-no'); await count(page,1); await typeScan(page,'S400111111'); await page.click('#b-end');
  assert.match(await page.textContent('#b-xls'),/📤 Envoyer le rapport/);
  assert.doesNotMatch(await page.textContent('#v-rep'),/Exporter Excel/);
});
