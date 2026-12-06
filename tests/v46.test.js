// v4.6 : suivi compact (préparation repliée, opérateurs, en cours + 3 derniers validés), zoom auto, confirmation à 0 scan.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
async function local(t){const a=await openApp();t.after(()=>a.browser.close());return a.page}

test('valider un module sans aucun scan est refusé (v5.2)', async (t) => {
  const page=await local(t);await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});await count(page,3);
  await page.click('#b-end');assert.match(await page.textContent('#fb'),/Aucun Galia scanné dans GB1-B01 : scannez le module/);
  assert.equal(await page.textContent('#locv'),'GB1-B01');assert.equal(await page.isVisible('#clo'),false);
});

test('zoom automatique ×2 après 2 QR petits de suite', async (t) => {
  const page=await local(t);await startInventory(page,{shop:'ABL'});await count(page,5);
  const r=await page.evaluate(()=>{const D=window.__D;D.zmax=10;D.zc=1;const go=(g,q)=>{D.lq=q;D.lw=720;D.lz='d';D.lt=performance.now();window.__handle(g);return document.getElementById('fb').textContent};
    return [go('S400100001',50),go('S400100002',50)]});
  assert.doesNotMatch(r[0],/Zoom/);assert.match(r[1],/Zoom ×2 activé/);
  assert.ok(await page.evaluate(()=>__on.S().sess.la.some(e=>e.k==='zoom'&&e.z===2)));
});

test('admin : préparation repliée après publication, tableau des opérateurs, en cours + 3 derniers validés, reste replié', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  assert.equal(await adm.isVisible('#a-prepc'),false);assert.equal(await adm.isVisible('#a-repc'),false);assert.ok(await adm.isVisible('#a-qlinks'));
  const sv=await adm.locator('#a-suivi').boundingBox(),bar=await adm.locator('#a-prepbar').boundingBox();assert.ok(sv.y<bar.y,'suivi au-dessus de la préparation');
  const op=await operator(t,await linkOf(adm,'Libre (tous)'),'Tarik');
  for(const [i,z] of ['Z01','Z02','Z03','Z04','Z05'].entries()){await op.click(`#pick-plan [data-m="ZZ-${z}"]`);await count(op,1);await typeScan(op,`S40050000${i}`);await nG(op,i+1);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)')}
  await op.click('#pick-plan [data-m="ZZ-Z06"]');await op.waitForSelector('#pre:not(.hide)');
  await adm.waitForFunction(()=>/5 validés/.test(document.getElementById('a-stat').textContent)&&/1 en cours/.test(document.getElementById('a-stat').textContent));
  if(process.env.SHOT){await adm.locator('#a-suivi').screenshot({path:process.env.SHOT+'/suivi_run.png'})}const ops=await adm.textContent('#a-ops');assert.match(ops,/1\s*opérateur · 1\s*actif/);/* v7.25 : ligne opérateur = où il est + s / Galia + rang ; liste « Tous les modules » repliée (plus de « 3 derniers validés ») */assert.match(ops,/Tarik[\s\S]*📍 ZZ-Z06[\s\S]*1er/);
  const ml=await adm.textContent('#a-mlist');assert.match(ml,/Tous les modules \(6\) · 1 en cours/);assert.doesNotMatch(ml,/Derniers validés/);
  assert.equal(await adm.evaluate(()=>document.getElementById('a-mall').tagName),'DETAILS','liste repliable');
  await adm.click('#a-prept');assert.ok(await adm.isVisible('#a-prepc'));
});
