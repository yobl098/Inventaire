// v8.11 · bloc « Créé par / Finir avant / Options » réorganisé (choix A) : 3 options de même forme avec interrupteur et phrase d'aide ; 🚦 et 🔎 seulement en Libre.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);

test('options de publication : liste avec interrupteurs', async (t) => {
  const adm=await adminLogin(t);
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  await adm.waitForSelector('#a-pubc:not(.hide)');
  assert.equal(await adm.locator('#a-opts .opt:visible').count(),3);
  const txt=await adm.textContent('#a-opts');for(const w of ['Valider les entrées','Top départ groupé','Contrôle qualité d\'office','Vous acceptez chaque opérateur'])assert.ok(txt.includes(w),w);
  assert.equal(await adm.locator('#a-appri').count(),0,'plus de ⓘ');
  assert.equal(await adm.isChecked('#a-appr'),true);
  await adm.click('#a-o-go b');assert.equal(await adm.isChecked('#a-go'),true,'toucher la ligne = interrupteur');
  await adm.click('#a-o-cq b');assert.equal(await adm.isChecked('#a-cqo'),true);
  assert.equal(await adm.inputValue('#a-cqop'),'5');
  if(process.env.SHOT)await adm.locator('#a-pubc').screenshot({path:process.env.SHOT+'/v811_opts.png'});
  adm.on('dialog',d=>d.accept());await adm.click('#a-mode [data-v="reparti"]');
  assert.equal(await adm.isVisible('#a-o-go'),false);assert.equal(await adm.isVisible('#a-o-cq'),false);assert.equal(await adm.isVisible('#a-o-appr'),true);
});
