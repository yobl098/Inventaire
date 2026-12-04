const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count,typeScan}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
test('« Valider le module » à côté de « Démarrer/Arrêter le scan », validation juste en dessous', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'ABL'}); await count(page,2);
  const [c,v] = await Promise.all([page.locator('#b-cam').boundingBox(),page.locator('#b-end').boundingBox()]);
  assert.ok(Math.abs(c.y-v.y)<5,'pas sur la même ligne'); assert.ok(v.x>c.x);
  await typeScan(page,'S400111111');await page.click('#b-end');
  const [k,v2] = await Promise.all([page.locator('#clo').boundingBox(),page.locator('#b-end').boundingBox()]); assert.ok(k.y>v2.y && k.y-v2.y<150,'validation pas juste en dessous');
});
test('« Annuler » à côté de « Saisir le n° à la main »', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'ABL'});
  const [m,u] = await Promise.all([page.locator('#b-man').boundingBox(),page.locator('#b-undo').boundingBox()]);
  assert.ok(Math.abs(m.y-u.y)<5);
});
