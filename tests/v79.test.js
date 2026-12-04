// v7.9 : 2 liens : opérateurs (sans bouton « Mode admin ») et admin (?admin : code admin demandé tout de suite).
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
test('lien opérateur : pas de bouton admin ; lien ?admin : code admin tout de suite', async (t) => {
  const a=await openApp({});t.after(()=>a.browser.close());
  assert.ok(await a.page.isHidden('#b-admin'),'bouton admin masqué pour les opérateurs');assert.ok(await a.page.isHidden('#pinbox'));
  const b=await openApp({search:'?admin'});t.after(()=>b.browser.close());
  await b.page.waitForSelector('#pinbox:not(.hide)');assert.ok(await b.page.isVisible('#b-admin'));
  await b.page.click('#pin-no');assert.ok(await b.page.isVisible('#b-admin'),'retour à l\'accueil : bouton admin gardé');
  // admin déjà déverrouillé dans cet onglet : bouton visible même sans ?admin
  const c=await openApp({admin:true});t.after(()=>c.browser.close());assert.ok(await c.page.isVisible('#b-admin'));
});
