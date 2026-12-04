// v7.3 : liste repliable des Galia du module en cours : retirer un Galia précis sans refaire le module (local + en ligne).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
test('local : liste cachée, ouverte au toucher, retrait d\'un Galia, le module se valide', async (t) => {
  const {browser,page}=await openApp({});t.after(()=>browser.close());
  await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});
  assert.ok(await page.isHidden('#mgl'),'pas de liste avant le comptage');
  await count(page,2);for(const g of ['S400730001','S400730002','S400730003'])await typeScan(page,g);
  await page.waitForFunction(()=>document.getElementById('c-g').textContent==='3');
  assert.ok(await page.isVisible('#mgl'));assert.equal(await page.evaluate(()=>document.getElementById('mgl').open),false,'repliée par défaut');
  assert.match(await page.textContent('#mgl-s'),/Galia scannés dans \S+ \(3\) : retirer un Galia/);
  await page.click('#mgl-s');assert.ok(await page.isVisible('[data-mg="400730002"]'));
  if(process.env.SHOT)await page.locator('#mgl').screenshot({path:process.env.SHOT+'/mgl.png'});
  page.once('dialog',d=>d.accept());await page.click('[data-mg="400730002"]');
  await page.waitForFunction(()=>document.getElementById('c-g').textContent==='2');
  assert.match(await page.textContent('#mgl-s'),/\(2\)/);assert.equal(await page.evaluate(()=>document.getElementById('mgl').open),true,'reste ouverte');
  const L=await page.evaluate(()=>window.__on.S().sess.la.filter(e=>e.k==='undo').map(e=>[e.g,e.via]));assert.deepEqual(L,[['400730002','gestion']]);
  await page.click('#b-end');await page.waitForFunction(()=>window.__on.S().sess.mods[0].st==='ok');
  assert.ok(await page.isHidden('#mgl'),'module suivant : liste vide cachée');
});
test('arabe : titre et aide traduits', async (t) => {
  const {browser,page}=await openApp({lang:'ar'});t.after(()=>browser.close());
  await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});await count(page,1);await typeScan(page,'S400730009');
  await page.waitForSelector('#mgl:not(.hide)');assert.match(await page.textContent('#mgl-s'),/حيد شي Galia/);
});
describe_online();
function describe_online(){
  before(emuUp,{timeout:90000});after(emuDown);
  test('en ligne : le Galia retiré est effacé de la base (un collègue peut le scanner)', async (t) => {
    const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
    const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Amar'),b=await operator(t,h,'Said');
    await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);for(const g of ['S400731001','S400731002'])await typeScan(a,g);await nG(a,2);
    await a.click('#mgl-s');a.once('dialog',d=>d.accept());await a.click('[data-mg="400731002"]');await a.waitForFunction(()=>document.getElementById('c-g').textContent==='1');
    await b.click('#pick-plan [data-m="ZZ-Z02"]');await count(b,1);await typeScan(b,'S400731002');await nG(b,1);
    assert.equal(await b.textContent('#c-d'),'0','pas de doublon : retiré de la base');
  });
}
