const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
async function adm(t){const {page}=await app(t,{admin:true});await page.click('#b-admin');return page}
test('après affectation : sélection remise à zéro, « Tous » = modules libres seulement', async (t) => {
  const page = await adm(t);
  await page.fill('#a-op','Hassan'); await page.click('#a-shops >> text=ZUND');
  for(const z of ['Z02','Z03','Z04','Z05','Z06','Z07'])await page.click(`#a-plan [data-m="ZZ-${z}"]`);
  assert.match(await page.textContent('#a-n'),/6 modules libres/);
  await page.click('#a-add');
  assert.equal(await page.inputValue('#a-op'),'','nom effacé pour le suivant');
  assert.match(await page.textContent('#a-n'),/→ 1 module libre · 6 déjà affectés/);
  assert.equal(await page.locator('#a-plan .m.s').count(),1); assert.equal(await page.locator('#a-plan .m.a').count(),6);
  await page.fill('#a-op','Tarik'); await page.click('#a-add');
  assert.match(await page.textContent('#a-list'),/Tarik · 1 module[\s\S]*ZZ-Z01/);
  assert.match(await page.textContent('#a-n'),/aucun module libre ici · 7 déjà affectés/);
});
test('toucher un rack en partie affecté : seuls les modules libres sont pris', async (t) => {
  const page = await adm(t);
  await page.fill('#a-op','Tarik'); await page.click('#a-shops >> text=Glaçage'); await page.selectOption('#a-rk','GB'); await page.selectOption('#a-dr','GB1'); await page.click('#a-add');
  await page.fill('#a-op','Achraf'); await page.click('#a-shops >> text=Glaçage');
  await page.click('#a-plan [data-r="GC"]'); await page.click('#a-plan [data-r="GC"]'); // vide la sélection
  await page.click('#a-plan [data-r="GB"]');
  assert.match(await page.textContent('#a-n'),/5 modules libres/);
  await page.click('#a-plan [data-d="GB1"]'); assert.match(await page.textContent('#a-err'),/déjà affectés/);
});
