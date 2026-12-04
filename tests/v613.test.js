// v6.13 : historique des inventaires (admin).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('historique : inventaire publié + module validé → ligne, graphique, détail opérateur', async (t) => {
  const adm=await adminLogin(t);
  assert.ok(await adm.isVisible('#a-hist'));
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Amar');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);for(const g of ['S400613001','S400613002'])await typeScan(a,g);await nG(a,2);
  await a.waitForTimeout(1200);await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  await adm.waitForFunction(()=>/validé/.test(document.getElementById('a-mlist').textContent),null,{timeout:15000});
  await adm.click('#a-hload');await adm.waitForSelector('#a-hres table',{timeout:20000});
  const tx=await adm.textContent('#a-hres');
  assert.match(tx,/1\s*inventaires/);assert.match(tx,/ZUND/);assert.match(tx,/Galia \/ min de l'équipe/);
  const row=await adm.textContent('#a-hres tr[data-hi]');assert.match(row,/1\/7/);assert.match(row,/ZUND/);
  await adm.click('#a-hres tr[data-hi]');await adm.waitForSelector('#a-hres tr.hdet');
  assert.match(await adm.textContent('#a-hres tr.hdet'),/👤 Amar : 1 module · 2 Galia/);
  assert.ok(await adm.isVisible('#a-hxls'));
  if(process.env.SHOT)await adm.locator('#a-hist').screenshot({path:process.env.SHOT+'/hist.png'});
});
