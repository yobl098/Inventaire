// v6.0 : hors ligne, entre deux modules, l'étiquette d'un module (QR PTO… ou texte) fait passer directement à ce module.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,typeScan,count}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
const fbt=p=>p.textContent('#fb');
test('hors ligne : saut au module scanné avant le comptage, refus hors liste / déjà validé, alerte pendant un module', async (t) => {
  const {page:p}=await app(t);await startInventory(p,{shop:'Glaçage',rack:'GB',demi:'GB1'});
  assert.equal(await p.textContent('#locv'),'GB1-B01');assert.ok(await p.isVisible('#pre-qr'));
  await p.evaluate(()=>__handle('PTOGB1-B03-N01'));
  assert.equal(await p.textContent('#locv'),'GB1-B03');assert.match(await fbt(p),/Module GB1-B03 : comptez les boxes/);assert.match(await p.textContent('#l-pre'),/GB1-B03/);
  await p.evaluate(()=>__handle('PTOAD2-D04-N01'));assert.match(await fbt(p),/AD2-D04 ne fait pas partie de votre inventaire/);
  await count(p,1);await typeScan(p,'S400600001');await p.click('#b-end');
  // après validation de B03 : prochain module à faire proposé, B03 refusé car validé
  assert.ok(await p.isVisible('#pre'));const nx=await p.textContent('#locv');assert.notEqual(nx,'GB1-B03');
  await p.evaluate(()=>__handle('GB1-B03-N02'));assert.match(await fbt(p),/GB1-B03 est déjà validé/);
  await p.evaluate(()=>__handle('PTOGB1-B01-N01'));assert.equal(await p.textContent('#locv'),'GB1-B01');
  await count(p,1);await p.evaluate(()=>__handle('PTOGB1-B02-N01'));
  assert.equal(await p.textContent('#locv'),'GB1-B01','module commencé : pas de saut');assert.match(await fbt(p),/êtes-vous devant le bon module/);
  const S=await p.evaluate(()=>__on.S().sess.la.filter(e=>e.k==='saut').map(e=>e.vers));assert.deepEqual(S,['GB1-B03','GB1-B01']);
});
test('module unique : pas de bouton « Scanner l\'étiquette du module »', async (t) => {
  const {page:p}=await app(t);await startInventory(p,{shop:'ABL'});assert.equal(await p.isVisible('#pre-qr'),false);
});
