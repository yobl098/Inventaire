const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,typeScan,validateModule,downloadTo,readXlsx}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
async function assign(page,op,{shop,rack='',demi=''}){await page.fill('#a-op',op);await page.click(`#a-shops >> text=${shop}`);
  if(rack)await page.selectOption('#a-rk',rack);if(demi)await page.selectOption('#a-dr',demi);await page.click('#a-add')}
const hashOf=async(adm,op)=>{const l=await adm.getAttribute(`#a-list [data-op="${op}"]`,'data-link');return l.slice(l.indexOf('#'))};
async function operator(t,hash,galias,file){const {page}=await app(t,{hash});await page.click('#b-start');
  for(const g of galias){if(g)await typeScan(page,g);await validateModule(page,g?1:0)}
  return downloadTo(page,'#b-xls',file)}
async function prepare(t){const {page:adm}=await app(t,{admin:true});await adm.click('#b-admin');
  await assign(adm,'Tarik',{shop:'Glaçage',rack:'GA'});await assign(adm,'Achraf',{shop:'ABL'});return adm}

test('consolidation complète : 2 opérateurs → VALIDÉ + Excel consolidé', async (t) => {
  const adm = await prepare(t);
  const f1 = await operator(t,await hashOf(adm,'Tarik'),['S400100001','S400100002','S400100003','S400100004'],'tarik.xlsx');
  const f2 = await operator(t,await hashOf(adm,'Achraf'),['S400200001'],'achraf.xlsx');
  await adm.setInputFiles('#a-files',[f1,f2]); await adm.waitForFunction(()=>/VALIDÉ/.test(document.getElementById('a-cons').textContent));
  const txt = await adm.textContent('#a-cons');
  assert.match(txt,/5 \/ 5 modules/); assert.match(txt,/✓ INVENTAIRE VALIDÉ/);
  const x = readXlsx(await downloadTo(adm,'#a-cxls','cons.xlsx'));
  assert.deepEqual(Object.keys(x),['Synthèse','Modules','Galia','Anomalies']);
  assert.equal(x.Modules.length,6); assert.equal(x.Galia.length,6);
  assert.equal(x.Galia.find(r=>r[0]==='400200001')[2],'Achraf');
});
test('module non reçu → NON VALIDÉ avec anomalie', async (t) => {
  const adm = await prepare(t);
  const f1 = await operator(t,await hashOf(adm,'Tarik'),['S400100001','S400100002','S400100003','S400100004'],'tarik2.xlsx');
  await adm.setInputFiles('#a-files',[f1]); await adm.waitForFunction(()=>/VALIDÉ/.test(document.getElementById('a-cons').textContent));
  const txt = await adm.textContent('#a-cons');
  assert.match(txt,/NON VALIDÉ/); assert.match(txt,/ABL[^\n]*non reçu/);
});
test('même Galia dans 2 modules de 2 opérateurs → anomalie doublon', async (t) => {
  const adm = await prepare(t);
  const f1 = await operator(t,await hashOf(adm,'Tarik'),['S400100001','S400100002','S400100003','S400100004'],'tarik3.xlsx');
  const f2 = await operator(t,await hashOf(adm,'Achraf'),['S400100001'],'achraf3.xlsx');
  await adm.setInputFiles('#a-files',[f1,f2]); await adm.waitForFunction(()=>/VALIDÉ/.test(document.getElementById('a-cons').textContent));
  assert.match(await adm.textContent('#a-cons'),/400100001[^\n]*GA1-A01[^\n]*ABL/);
  assert.match(await adm.textContent('#a-cons'),/NON VALIDÉ/);
});
test("fichier d'un autre inventaire → refusé", async (t) => {
  const adm = await prepare(t);
  const f1 = await operator(t,await hashOf(adm,'Achraf'),['S400200001'],'achraf4.xlsx');
  adm.on('dialog',d=>d.accept()); await adm.click('#a-new');
  await assign(adm,'Achraf',{shop:'ABL'});
  await adm.setInputFiles('#a-files',[f1]); await adm.waitForFunction(()=>/refusé/.test(document.getElementById('a-cons').textContent));
  assert.match(await adm.textContent('#a-cons'),/achraf4\.xlsx[^\n]*refusé/);
});
test('fichiers importés un par un : ils s\'ajoutent', async (t) => {
  const adm = await prepare(t);
  const f1 = await operator(t,await hashOf(adm,'Tarik'),['S400100001','S400100002','S400100003','S400100004'],'tarik5.xlsx');
  const f2 = await operator(t,await hashOf(adm,'Achraf'),['S400200001'],'achraf5.xlsx');
  await adm.setInputFiles('#a-files',[f1]); await adm.waitForFunction(()=>/VALIDÉ/.test(document.getElementById('a-cons').textContent));
  await adm.setInputFiles('#a-files',[f2]); await adm.waitForFunction(()=>/5 \/ 5 modules/.test(document.getElementById('a-cons').textContent),null,{timeout:5000});
  assert.match(await adm.textContent('#a-cons'),/✓ INVENTAIRE VALIDÉ/);
});
