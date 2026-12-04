const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
test('mode admin : le code est demandé', async (t) => {
  const {page} = await app(t,{search:'?admin'}); await page.waitForSelector('#pinbox:not(.hide)');
  assert.ok(await page.isVisible('#pinbox')); assert.equal(await page.isVisible('#v-admin'),false);
});
test('mode admin : un mauvais code est refusé', async (t) => {
  const {page} = await app(t,{search:'?admin'}); await page.waitForSelector('#pinbox:not(.hide)');
  await page.fill('#pin','0000'); await page.click('#pin-ok'); await page.waitForTimeout(200);
  assert.match(await page.textContent('#i-pin'),/incorrect/i); assert.equal(await page.isVisible('#v-admin'),false);
});
test('mode admin : bloqué 1 minute après 5 erreurs', async (t) => {
  const {page} = await app(t,{search:'?admin'}); await page.waitForSelector('#pinbox:not(.hide)');
  for(let i=0;i<5;i++){await page.fill('#pin','000'+i); await page.click('#pin-ok'); await page.waitForTimeout(100)}
  assert.match(await page.textContent('#i-pin'),/1 minute/);
  await page.fill('#pin','9999'); await page.click('#pin-ok'); await page.waitForTimeout(100);
  assert.match(await page.textContent('#i-pin'),/attendez|minute/i);
});
test('mode admin : déjà déverrouillé dans cette session → accès direct', async (t) => {
  const {page} = await app(t,{admin:true}); await page.click('#b-admin');
  assert.ok(await page.isVisible('#v-admin'));
});
