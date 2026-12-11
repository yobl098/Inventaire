// V5.0 : écrans opérateur en arabe (mix, لانفونتير), admin en français, bouton FR | ع.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count,typeScan}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
test('arabe par défaut côté opérateur : accueil, comptage, scan, écart, rapport', async (t) => {
  const {page,errors}=await app(t,{lang:'ar'});
  assert.equal(await page.getAttribute('#v-start','dir'),'rtl');assert.equal(await page.textContent('#lang'),'FR');
  assert.match(await page.textContent('#b-start'),/ابدأ لانفونتير/);assert.equal(await page.getAttribute('#op','placeholder'),'اكتب سميتك');
  assert.match(await page.textContent('#b-admin'),/Mode admin/,'bouton admin reste en français');
  await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});
  assert.match(await page.textContent('#l-pre'),/احسب البوكسات ديال الموديل GB1-B01/);
  await count(page,2);assert.match(await page.textContent('#b-cam'),/شغّل السكان/);assert.match(await page.textContent('#b-end'),/أكّد الموديل/);
  await typeScan(page,'S400111111');assert.match(await page.textContent('#fb'),/✓ مزيان 400111111/);
  await typeScan(page,'S400111111');assert.match(await page.textContent('#fb'),/مكرر: 400111111/);
  await page.click('#b-end');assert.match(await page.textContent('#i-clo'),/فرق فالموديل GB1-B01: 1 تسكانو ≠ 2 تحسبو \(1 ناقصين\)/);
  assert.equal(await page.getAttribute('#plan','dir'),null);
  assert.deepEqual(errors,[]);
});
test('message traduit, bouton FR → français après rechargement', async (t) => {
  const {page}=await app(t,{lang:'ar'});await startInventory(page,{shop:'ABL'});await count(page,3);
  await page.click('#b-end');assert.match(await page.textContent('#fb'),/حتى Galia ما تسكانا ف ABL/);
  /* v9.6 : pendant un module, FR demande confirmation → OK */page.once('dialog',d=>d.accept());
  await page.click('#lang');await page.waitForLoadState();await page.waitForFunction(()=>document.getElementById('lang').textContent==='ع');
  assert.match(await page.textContent('#b-end'),/Valider le module/);assert.equal(await page.getAttribute('#v-scan','dir'),null);
});
test('admin reste en français même en arabe', async (t) => {
  const {page}=await app(t,{lang:'ar',admin:true});await page.click('#b-admin');
  // v7.26 : la carte s'appelle « 🆕 Nouvel inventaire »
  assert.match(await page.textContent('#v-admin'),/Nouvel inventaire/);assert.equal(await page.getAttribute('#v-admin','dir'),null);
});
