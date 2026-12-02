const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,typeScan,downloadXlsx}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
async function done(page){await startInventory(page,{shop:'ABL'});await typeScan(page,'S400111111');await page.click('#b-end')}
test('sans partage de fichier (Android) : carte Téléchargements + Gmail / WhatsApp préremplis', async (t) => {
  const {page} = await app(t); await done(page);
  const x = await downloadXlsx(page); assert.equal(x.Galia[1][0],'400111111');
  assert.ok(await page.isVisible('#m-sent')); assert.match(await page.textContent('#m-sent'),/Téléchargements/);
  const mail = decodeURIComponent(await page.getAttribute('#b-mail','href'));
  assert.match(mail,/^mailto:\?subject=Rapport d'inventaire/); assert.match(mail,/VALIDÉ · ABL · 1\/1 modules · 1 Galia/);
  assert.match(decodeURIComponent(await page.getAttribute('#b-wa','href')),/^https:\/\/wa\.me\/\?text=Rapport d'inventaire/);
});
test('2e appui : pas de nouveau téléchargement', async (t) => {
  const {page} = await app(t); await done(page);
  await downloadXlsx(page); let n=0; page.on('download',()=>n++);
  await page.click('#b-xls'); await page.waitForTimeout(500);
  assert.equal(n,0); assert.match(await page.textContent('#i-sent'),/déjà enregistré/);
  await page.click('#b-redl'); await page.waitForTimeout(500); assert.equal(n,1,'« Enregistrer à nouveau » retélécharge');
});
test('iPhone (partage possible) : menu Partager, pas de carte', async (t) => {
  const {page} = await app(t);
  await page.evaluate(()=>{navigator.canShare=()=>true;navigator.share=async o=>{window.__shared=o}});
  await done(page); await page.click('#b-xls'); await page.waitForFunction(()=>window.__shared);
  const o = await page.evaluate(()=>({n:window.__shared.files[0].name,t:window.__shared.text}));
  assert.match(o.n,/\.xlsx$/); assert.match(o.t,/VALIDÉ/); assert.equal(await page.isVisible('#m-sent'),false);
});
