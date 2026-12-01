const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}

test('mode léger : image réduite à 720 px seulement si plus de 400 ms par image', async (t) => {
  const {page} = await app(t);
  const r = await page.evaluate(()=>[window.__inv.analysisScale(775,1080),window.__inv.analysisScale(245,1080),window.__inv.analysisScale(775,640)]);
  assert.ok(Math.abs(r[0]-720/1080)<1e-9); assert.equal(r[1],1); assert.equal(r[2],1);
});
test("choix de l'objectif : celui qui a la mise au point automatique", async (t) => {
  const {page} = await app(t);
  const r = await page.evaluate(()=>[
    window.__inv.pickCam([{deviceId:'c2',focus:['manual']},{deviceId:'c0',focus:['manual','single-shot','continuous']}]),
    window.__inv.pickCam([{deviceId:'c2',focus:['manual']}])]);
  assert.deepEqual(r,['c0',null]);
});
test('mode léger visible dans le diagnostic du rapport', async (t) => {
  const {page} = await app(t,{camera:true}); await startInventory(page,{shop:'ABL'});
  await page.click('#b-cam'); await page.waitForFunction(()=>document.getElementById('c-g').textContent==='1',null,{timeout:15000});
  await page.click('#b-cam'); await page.click('#b-end'); await page.fill('#nman','1'); await page.click('#b-clo-ok');
  assert.match(await page.textContent('#rtab'), /Mode léger \(téléphone lent\)\s*non/);
});

test("pas de recherche d'objectif si le téléphone n'indique pas sa mise au point (iPhone)", async (t) => {
  const {page} = await app(t);
  const r = await page.evaluate(()=>[window.__inv.needProbe({}),window.__inv.needProbe({focusMode:['manual']}),window.__inv.needProbe({focusMode:['manual','continuous']})]);
  assert.deepEqual(r,[false,true,false]);
});

test('mode léger : une fois activé, il reste actif (pas d\'allers-retours autour de 400 ms)', async (t) => {
  const {page} = await app(t);
  const r = await page.evaluate(()=>{const f=window.__inv.nextLight;return [f(false,411),f(true,300),f(false,300)]});
  assert.deepEqual(r,[true,true,false]);
});
