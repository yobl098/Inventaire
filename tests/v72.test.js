// v7.2 : panneaux QR de module (GB1-B03) : ABL reconnu ; pendant le scan des boxes, le panneau d'un module voisin est ignoré.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count,typeScan}=require('./harness');
test('panneau de module : ABL, alerte avant le 1er Galia, ignoré ensuite', async (t) => {
  const {browser,page}=await openApp({});t.after(()=>browser.close());
  assert.deepEqual(await page.evaluate(()=>['GB1-B03','ABL','abl','TABLE','S400111111'].map(v=>window.__rack(v))),['GB1-B03','ABL','ABL','','']);
  await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1'});await count(page,2);
  const cur=await page.evaluate(()=>{const s=window.__on.S().sess;return s.mods[s.cur].id}),other=cur==='GB1-B03'?'GB1-B02':'GB1-B03';
  await typeScan(page,other);
  assert.match(await page.textContent('#fb'),new RegExp(`${other}.*bon module`),'avant le 1er Galia : alerte');
  await typeScan(page,'S400720001');await page.waitForFunction(()=>document.getElementById('c-g').textContent==='1');
  await typeScan(page,other);
  assert.doesNotMatch(await page.textContent('#fb'),/bon module/,'pendant le scan : panneau voisin ignoré');
  const L=await page.evaluate(()=>window.__on.S().sess.la.filter(e=>e.k==='rackign').map(e=>e.e));
  assert.deepEqual(L,[other]);
});
