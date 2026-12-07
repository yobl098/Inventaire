// v8.7 🔋 économie de batterie : veille, OCR plein écran seulement si une étiquette a été vue, pause après 60 s, écran sombre
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
async function cam(page){await startInventory(page,{shop:'ABL'});await count(page,2);await page.click('#b-cam');await page.waitForFunction(()=>window.__inv.D.n>3,null,{timeout:20000})}
test('veille : rien vu → 3 analyses / s, pas d\'OCR ; écran sombre pendant le scan', async (t) => {
  const {page}=await app(t,{camera:true});
  assert.notEqual(await page.evaluate(()=>document.documentElement.dataset.theme),'dark');
  await cam(page);
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark','⑤ écran sombre');
  // QR visible : pas de veille
  await page.waitForTimeout(800);assert.equal(await page.evaluate(()=>window.__inv.D.eco),false);
  // caméra qui ne voit plus rien
  await page.evaluate(()=>{window.__eco.blind=true;window.__eco.idle=500;});
  await page.waitForTimeout(1200);
  await page.evaluate(()=>{window.__eco.o=0});
  assert.equal(await page.evaluate(()=>window.__inv.D.eco),true,'① veille');
  const n0=await page.evaluate(()=>window.__inv.D.n);await page.waitForTimeout(2000);const n1=await page.evaluate(()=>window.__inv.D.n);
  assert.ok(n1-n0<=8,`≤ 4 analyses / s en veille (${n1-n0} en 2 s)`);
  assert.equal(await page.evaluate(()=>window.__eco.o),0,'② pas d\'OCR en veille');
  // contrôle : hors veille et sans étiquette, l'OCR plein écran est bien tenté
  await page.evaluate(()=>{window.__eco.idle=60e3;window.__eco.o=0});await page.waitForTimeout(1000);
  assert.ok(await page.evaluate(()=>window.__eco.o)>0,'OCR tenté hors veille');
  // l'étiquette revient : pleine vitesse
  await page.evaluate(()=>{window.__eco.blind=false});await page.waitForTimeout(800);
  assert.equal(await page.evaluate(()=>window.__inv.D.eco),false,'reprise');
  const m0=await page.evaluate(()=>window.__inv.D.n);await page.waitForTimeout(2000);const m1=await page.evaluate(()=>window.__inv.D.n);
  assert.ok(m1-m0>n1-n0,`plus rapide hors veille (${m1-m0} contre ${n1-n0})`);
  await page.click('#b-cam');
  assert.notEqual(await page.evaluate(()=>document.documentElement.dataset.theme),'dark','thème rendu à l\'arrêt');
});
test('pause automatique après 60 s sans étiquette → ▶ Reprendre', async (t) => {
  const {page}=await app(t,{camera:true});await cam(page);
  await page.evaluate(()=>{window.__eco.blind=true;window.__eco.pause=1500});
  await page.waitForSelector('#campause',{state:'visible',timeout:8000});
  assert.match(await page.textContent('#b-cam'),/Démarrer le scan/);assert.equal(await page.isVisible('#camw'),false);
  assert.match(await page.textContent('#fb'),/Caméra en pause/);
  assert.equal(await page.evaluate(()=>window.__eco.p),1);
  await page.evaluate(()=>{window.__eco.blind=false;window.__eco.pause=60e3});
  await page.click('#b-camres');await page.waitForSelector('#camw',{state:'visible',timeout:15000});
  assert.equal(await page.isVisible('#campause'),false);assert.match(await page.textContent('#b-cam'),/Arrêter/);
});
test('pause en arabe', async (t) => {
  const {page}=await app(t,{camera:true,lang:'ar'});await cam(page);
  await page.evaluate(()=>{window.__eco.blind=true;window.__eco.pause=1000});
  await page.waitForSelector('#campause',{state:'visible',timeout:8000});
  assert.match(await page.textContent('#campause'),/الكاميرا واقفة/);assert.match(await page.textContent('#b-camres'),/كمل/);
});
