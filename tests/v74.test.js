// v7.4 : rapport de fin de l'opérateur = l'essentiel (performance, convergence, temps par phase) ; ancien tableau dans « Détails » replié.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count,typeScan}=require('./harness');
async function go(t,lang,hist){const a=await openApp({lang});t.after(()=>a.browser.close());const p=a.page;
  await startInventory(p,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'});
  const who=await p.evaluate(()=>String(__on.S().sess.nm||__on.S().sess.op||'?').trim().toLowerCase());
  await p.evaluate(([w,h])=>localStorage.setItem('inv_rythme',JSON.stringify(h?{[w]:{h}}:{})),[who,hist]);
  await count(p,2);await p.evaluate(()=>{const m=__on.S().sess.mods[__on.S().sess.cur];m.ts=Date.now()-14000});
  await typeScan(p,'S400740001');await typeScan(p,'S400740002');await p.click('#b-end');
  await p.waitForSelector('#v-rep:not(.hide)');await p.waitForTimeout(300);return p}
const H=[{inv:'A',s:10.8,d:Date.parse('2026-12-01T08:00')},{inv:'B',s:8.4,d:Date.parse('2026-12-02T08:00')},{inv:'C',s:7.2,d:Date.parse('2026-12-03T08:00')}];
test('rapport : performance, convergence, où part le temps ; détails repliés', async (t) => {
  const p=await go(t,'fr',H);const r=await p.evaluate(()=>window.__rsum);
  assert.equal(r.G,2);assert.ok(r.avg>5&&r.avg<10,String(r.avg));assert.deepEqual(r.h.slice(0,3),[10.8,8.4,7.2]);assert.equal(r.h.length,4);
  const tx=await p.textContent('#rsum');
  assert.match(tx,/⏱ Votre performance/);assert.match(tx,/\d+,\d s\s*par Galia/);assert.match(tx,/2\s*Galia/);
  assert.match(tx,/📈 Votre convergence/);assert.match(tx,/[▼▲=] .*dernier inventaire/);assert.match(tx,/% depuis le 1er inventaire/);
  assert.ok(await p.isVisible('#rsum svg'));
  assert.match(tx,/🔍 Où part votre temps/);assert.match(tx,/💡 À améliorer : .+ \(\d+ % de votre temps\) →/);
  assert.equal(await p.evaluate(()=>document.getElementById('rdet').open),false);
  assert.equal(await p.isVisible('#rtab'),false);assert.match(await p.textContent('#rtab'),/GB1-B01/);
  await p.click('#rdet > summary');assert.ok(await p.isVisible('#rtab'));
  assert.match(await p.textContent('#verd'),/VALIDÉ/);
  const st=JSON.parse(await p.evaluate(()=>localStorage.getItem('inv_rythme')));assert.equal(Object.values(st)[0].h.length,4);
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/rep74.png',fullPage:true});
});
test('premier inventaire : pas de courbe, message ; textes en arabe', async (t) => {
  const p=await go(t,'ar',null);const tx=await p.textContent('#rsum');
  assert.match(tx,/⏱ الأداء ديالك/);assert.match(tx,/أول لانفونتير محسوب/);assert.equal(await p.locator('#rsum svg').count(),0);
  assert.match(tx,/💡 خاصك تحسّن/);
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/rep74_ar.png',fullPage:true});
});
