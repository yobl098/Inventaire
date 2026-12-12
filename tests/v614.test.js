// v6.14 : son + vibreur + titre de l'onglet quand une nouvelle alerte apparaît chez l'admin.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('nouvelle alerte → 1 sonnerie et titre « (n) 🚨 » ; pas de nouvelle sonnerie au redessin ; bouton son', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  assert.match(await adm.textContent('#a-alsnd'),/🔔 Son des alertes : activé/);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Amar');
  const G=['S400614001','S400614002','S400614003'];
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,3);for(const g of G)await typeScan(a,g);await nG(a,3);await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  await a.click('#pick-plan [data-m="ZZ-Z02"]');await count(a,3);for(const g of G)await typeScan(a,g);
  await adm.waitForSelector('#a-alerts:not(.hide)',{timeout:15000});
  assert.equal(await adm.evaluate(()=>window.__alarms),1);
  assert.match(await adm.title(),/^\(1\) 🚨 Upstream Cycle Count/ /* v10.2 : app renommée */);
  await adm.evaluate(()=>{drawOps();drawOps()});assert.equal(await adm.evaluate(()=>window.__alarms),1);
  // couper le son, nouvelle alerte (3 écarts) → comptée mais muette, titre (2)
  await adm.click('#a-alsnd');assert.match(await adm.textContent('#a-alsnd'),/🔕 Son des alertes : coupé/);
  for(let i=0;i<3;i++){await a.click('#b-end');await a.waitForSelector('#clo:not(.hide)');await a.click('#b-clo-no')}
  await adm.waitForFunction(()=>window.__alarms===2,null,{timeout:15000});
  assert.match(await adm.title(),/^\(2\) 🚨/);
  assert.equal(await adm.evaluate(()=>localStorage.getItem('inv_alsnd')),'0');
  if(process.env.SHOT)await adm.locator('#a-suivi').screenshot({path:process.env.SHOT+'/alsnd.png'});
});
