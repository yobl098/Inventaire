// v7.5 : un numéro lu sur le texte (OCR) n'est plus enregistré tout seul : l'opérateur confirme ou corrige (cas 014223119 lu 014223115).
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count}=require('./harness');
async function go(t,lang){const a=await openApp({lang});t.after(()=>a.browser.close());const p=a.page;
  await startInventory(p,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'});await count(p,2);return p}
const read=(p,g)=>p.evaluate(g=>{accept(g,'',null);accept(g,'',null)},g);
test('OCR : carte de confirmation, rien enregistré avant « C\'est bon »', async (t) => {
  const p=await go(t);await read(p,'014223115');
  assert.ok(await p.isVisible('#ocf'));assert.equal(await p.textContent('#ocf-g'),'014223115');
  assert.equal(await p.evaluate(()=>__on.S().scans.length),0);
  await p.evaluate(()=>accept('400999999','',null));await p.evaluate(()=>accept('400999999','',null));assert.equal(await p.textContent('#ocf-g'),'014223115');
  await p.click('#ocf-ok');assert.equal(await p.isVisible('#ocf'),false);
  const sc=await p.evaluate(()=>__on.S().scans);assert.equal(sc.length,1);assert.equal(sc[0].g,'014223115');assert.equal(sc[0].m,2);
  const L=await p.evaluate(()=>__on.S().sess.la.map(e=>e.k));assert.ok(L.includes('ocrask')&&L.includes('ocrok'));
});
test('OCR : « Corriger » ouvre la saisie pré-remplie, le bon numéro est enregistré (saisi)', async (t) => {
  const p=await go(t);await read(p,'014223115');await p.click('#ocf-ed');
  assert.ok(await p.isVisible('#ocrp'));assert.equal(await p.inputValue('#ocrv'),'014223115');
  await p.fill('#ocrv','014223119');await p.click('#ocr-ok');
  const sc=await p.evaluate(()=>__on.S().scans);assert.equal(sc.length,1);assert.equal(sc[0].g,'014223119');assert.equal(sc[0].m,1);
});
test('OCR : le QR lu pendant la confirmation remplace le texte (journal ocrwrong) ; pas de NOK', async (t) => {
  const p=await go(t);await p.evaluate(()=>handle('289124808TDS_KD'));await read(p,'014223115');
  await p.waitForTimeout(4300);assert.equal(await p.evaluate(()=>__on.S().nok),0);
  await p.evaluate(()=>handle('S014223119','289124808TDS_KD'));assert.equal(await p.isVisible('#ocf'),false);
  const sc=await p.evaluate(()=>__on.S().scans);assert.deepEqual(sc.map(s=>s.g),['014223119']);
  assert.ok(await p.evaluate(()=>__on.S().sess.la.some(e=>e.k==='ocrwrong'&&e.g==='014223115'&&e.qr==='014223119')));
});
test('OCR : textes en arabe', async (t) => {
  const p=await go(t,'ar');await read(p,'014223115');await p.waitForTimeout(200);
  assert.match(await p.textContent('#ocf'),/تأكد منو/);assert.match(await p.textContent('#ocf-ok'),/مزيان/);
  if(process.env.SHOT)await p.locator('#ocf').screenshot({path:process.env.SHOT+'/ocf_ar.png'});
});
