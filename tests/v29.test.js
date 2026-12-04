// v2.9 → v7.11 : plus de code admin ; le lien ?admin ouvre l'admin directement (la protection = le compte Firebase admin).
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
test('lien ?admin : admin ouvert tout de suite, sans code', async (t) => {
  const {page} = await app(t,{search:'?admin'}); await page.waitForSelector('#v-admin:not(.hide)');
  assert.equal(await page.locator('#pinbox').count(),0,'plus de champ « Code admin »');
  assert.ok(await page.isVisible('#a-pass'),'connexion au compte Firebase admin demandée');
});
test('retour à l\'accueil puis « Mode admin » → admin directement', async (t) => {
  const {page} = await app(t,{search:'?admin'}); await page.waitForSelector('#v-admin:not(.hide)');
  await page.click('#a-back'); await page.waitForSelector('#v-start:not(.hide)');
  await page.click('#b-admin'); assert.ok(await page.isVisible('#v-admin'));
});
test('mode admin déjà ouvert dans cet onglet → accès direct', async (t) => {
  const {page} = await app(t,{admin:true}); await page.click('#b-admin');
  assert.ok(await page.isVisible('#v-admin'));
});
