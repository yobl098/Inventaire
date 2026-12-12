const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,typeScan,validateModule,downloadXlsx,count}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
const cur=p=>p.textContent('#locv');

test('sélection shopstock › rack › demi-rack : 5 modules, on commence au 1er', async (t) => {
  const {page} = await app(t);
  await page.click('#shops >> text=Glaçage');
  await page.selectOption('#s-rk','GB'); await page.selectOption('#s-dr','GB1');
  assert.match(await page.textContent('#i-scope'), /5 modules/);
  await page.click('#b-start');
  assert.equal(await cur(page),'GB1-B01'); assert.match(await page.textContent('#s-prog'),/1\s*\/\s*5/);
});
test('tout le shopstock Glaçage = 58 modules ; Découpe CH2 = 13 ; Zund = ZZ-Z01…Z07', async (t) => {
  const {page} = await app(t);
  await page.click('#shops >> text=Glaçage'); assert.match(await page.textContent('#i-scope'), /58 modules/);
  await page.click('#shops >> text=Découpe'); await page.selectOption('#s-rk','CH'); await page.selectOption('#s-dr','CH2');
  assert.match(await page.textContent('#i-scope'), /13 modules/);
  await page.click('#shops >> text=ZUND'); assert.match(await page.textContent('#i-scope'), /7 modules/);
  const opts = await page.$$eval('#s-md option',o=>o.map(x=>x.value).filter(Boolean));
  assert.deepEqual([opts[0],opts.at(-1)],['ZZ-Z01','ZZ-Z07']);
});
test('ABL : pas de sélection, un seul module ABL', async (t) => {
  const {page} = await app(t);
  await page.click('#shops >> text=ABL');
  assert.equal(await page.isVisible('#s-rk'),false); assert.match(await page.textContent('#i-scope'), /1 module/);
  await page.click('#b-start'); assert.equal(await cur(page),'ABL');
});
test('module validé sans écart → module suivant', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});
  await typeScan(page,'S400111111'); await validateModule(page,1);
  assert.equal(await cur(page),'GB1-B02'); assert.match(await page.textContent('#s-prog'),/2\s*\/\s*5/);
});
test("écart : on reste sur le module, reprendre ou valider avec écart", async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});
  await count(page,3); await typeScan(page,'S400111111'); await validateModule(page);
  assert.equal(await cur(page),'GB1-B01'); assert.match(await page.textContent('#i-clo'),/1 scannés ≠ 3/);/* v10.3 : mot « écart » retiré */
  await page.click('#b-clo-redo'); assert.equal(await page.isVisible('#clo'),false);
  await typeScan(page,'S400111112'); await validateModule(page); assert.match(await page.textContent('#i-clo'),/2 scannés ≠ 3/);
  await page.click('#b-clo-force'); assert.equal(await cur(page),'GB1-B02');
});
test('Annuler ne retire que dans le module en cours', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});
  await typeScan(page,'S400111111'); await validateModule(page,1);
  await page.click('#b-undo'); assert.equal(await page.textContent('#c-g'),'1');
});
test('dernier module validé → rapport par module + Excel Modules', async (t) => {
  const {page,errors} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GA',demi:'GA1'});
  for(const [i,g] of ['S400100001','S400100002','S400100003','S400100004'].entries()){await typeScan(page,g);await validateModule(page,1)}
  assert.ok(await page.isVisible('#v-rep')); assert.match(await page.textContent('#verd'),/VALIDÉ/);
  assert.match(await page.textContent('#rtab'),/GA1-A04/);
  const x = await downloadXlsx(page);
  assert.ok(x.Modules,'feuille Modules absente'); assert.equal(x.Modules.length,5);
  assert.equal(x.Galia[1][x.Galia[0].indexOf('Module')],'GA1-A01');
  assert.deepEqual(errors,[]);
});
