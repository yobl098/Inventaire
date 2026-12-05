// v7.16 : connexion admin refusée → la vraie raison est affichée (mot de passe incorrect, trop d'essais…)
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,app}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('mot de passe faux : raison + code affichés ; trop d\'essais et e-mail mal écrit reconnus', async (t) => {
  const {page}=await app(t,{admin:true});await page.click('#b-admin');
  await page.fill('#a-pass','mauvais-mot-de-passe');await page.click('#a-in');
  await page.waitForFunction(()=>/Mot de passe incorrect/.test(document.getElementById('a-onerr').textContent));
  assert.match(await page.textContent('#a-onerr'),/code : (invalid-credential|wrong-password|invalid-login-credentials)/);
  const m=await page.evaluate(()=>[loginErr({code:'auth/too-many-requests'}),loginErr({code:'auth/invalid-email'}),loginErr({code:'auth/network-request-failed'})]);
  assert.match(m[0],/Trop d'essais.*code : too-many-requests/);assert.match(m[1],/E-mail mal écrit/);assert.match(m[2],/Pas de réseau/);
});
