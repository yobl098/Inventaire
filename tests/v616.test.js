// v6.16 : bouton « J'ai besoin d'aide » → alerte 🙋 chez l'admin (avec sonnerie), « ✔ Traité » l'efface.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('demande d\'aide → alerte admin + sonnerie ; annuler ; Traité', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Amar');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');
  assert.ok(await a.isVisible('#b-help'),'v7.7 : bouton visible même avant le comptage');
  await count(a,3);await a.waitForSelector('#b-help:visible');
  await a.click('#b-help');a.once('dialog',d=>d.accept());await a.click('[data-help="comptage"]');
  assert.match(await a.textContent('#help-t'),/Demande envoyée à l'admin : 🔢 Comptage faux/);
  await adm.waitForFunction(()=>/demande d'aide[\s\S]*🔢 Comptage faux/ /* v7.25 : carte d'aide */.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  assert.equal(await adm.evaluate(()=>window.__alarms),1);
  if(process.env.SHOT){await a.locator('#help').screenshot({path:process.env.SHOT+'/help_op.png'});await adm.locator('#a-alerts').screenshot({path:process.env.SHOT+'/help_adm.png'})}
  // annuler côté opérateur → alerte disparaît
  await a.click('#b-help-c');await adm.waitForSelector('#a-alerts.hide',{state:'attached',timeout:15000});
  // nouvelle demande → nouvelle sonnerie ; l'admin la traite
  await a.click('#b-help');a.once('dialog',d=>d.accept());await a.click('[data-help="module"]');
  await adm.waitForFunction(()=>/Mauvais module/.test(document.getElementById('a-alerts').textContent)&&window.__alarms===2,null,{timeout:15000});
  await a.waitForTimeout(5200);await adm.click('#a-alerts [data-hok="ZZ-Z01"]');await adm.waitForSelector('#a-alerts.hide',{state:'attached',timeout:15000});
  await a.waitForSelector('#b-help:visible',{timeout:15000});assert.match(await a.textContent('#fb'),/L'admin a traité votre demande d'aide/);
  // l'opérateur termine le module sans problème
  for(const g of ['S400616001','S400616002','S400616003'])await typeScan(a,g);await nG(a,3);await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  assert.ok(await a.isVisible('#b-help'),'v7.7 : aide toujours visible, plus de demande en cours');assert.ok(await a.isHidden('#help-s'));
  // v7.1 : journal « aide » : type d'événement gardé, demande dans h
  const L=await a.evaluate(()=>JSON.parse(localStorage.getItem('inv_galia_v1')).sess.la.filter(e=>e.k==='aide').map(e=>[e.h,e.by||'']));
  assert.deepEqual(L,[['comptage',''],[null,''],['module',''],[null,'admin']]);
});
