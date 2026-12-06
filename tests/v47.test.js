// v4.7 : Statut inventaire (brouillon → publié → en cours → pause → terminé → clôturé / incomplet → rouvrir) et « Suivi live ».
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const badge=p=>p.textContent('#a-badge');
const waitB=(p,re)=>p.waitForFunction(r=>new RegExp(r).test(document.getElementById('a-badge').textContent),re.source);

test('cycle complet : brouillon, publié, en cours, pause, terminé, clôturé VALIDÉ, rouvrir ; écran opérateur clôturé', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');
  /* v7.27 : plus de Statut « Brouillon » (doublon du ☁️ Publier) */assert.equal(await adm.isVisible('#a-statut'),false);assert.equal(await adm.isVisible('#a-suivi'),false);
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-plan [data-m="ZZ-Z01"]');await adm.click('#a-add');await adm.click('#a-plan [data-m="ZZ-Z02"]');await adm.click('#a-add');
  await adm.fill('#a-by','Younes');await adm.setChecked('#a-appr',false);await adm.click('#a-pub');await adm.waitForFunction(()=>/publié/.test(document.getElementById('a-pubi').textContent));
  await waitB(adm,/Publié · en attente/);assert.match(await adm.textContent('h2:has(#a-sinv)'),/Statut inventaire/);assert.match(await adm.textContent('#a-suivi h2'),/Suivi live/);
  const hash=await linkOf(adm,'Libre (tous)');const op=await operator(t,hash,'Tarik');
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await count(op,1);await typeScan(op,'S400700001');await nG(op,1);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)');
  await waitB(adm,/En cours · 1 \/ 2 modules/);assert.match(await adm.textContent('#a-sbari'),/50 %/);
  // pause : on avance l'horloge de l'admin de 6 min
  await adm.evaluate(()=>{const n=Date.now;Date.now=()=>n()+6*60e3;window.__st().drawStatut();Date.now=n});
  assert.match(await badge(adm),/En pause depuis [56] min/);
  await op.click('#pick-plan [data-m="ZZ-Z02"]');await count(op,1);await typeScan(op,'S400700002');await nG(op,2);await op.click('#b-end');
  await waitB(adm,/Terminé · prêt à clôturer/);if(process.env.SHOT)await adm.locator('#a-statut').screenshot({path:process.env.SHOT+'/st_done.png'});assert.match(await adm.textContent('#a-smsg'),/Tous les modules sont faits/);
  assert.match(await adm.getAttribute('#a-close','class'),/pulse/);
  adm.once('dialog',d=>{assert.match(d.message(),/Plus aucun scan/);d.accept()});await adm.click('#a-close');
  await waitB(adm,/Clôturé le/);assert.match(await badge(adm),/✓ VALIDÉ/);
  assert.match(await badge(adm),/durée .*\(\d\d:\d\d → \d\d:\d\d\)/,'durée = début → dernier module (pas jusqu\'à la clôture)');
  assert.match(await adm.textContent('#a-ops'),/suivi figé/);assert.doesNotMatch(await adm.textContent('#a-ops'),/inactif/);assert.ok(await adm.isVisible('#a-reopen'));assert.equal(await adm.isVisible('#a-close'),false);
  if(process.env.SHOT){await adm.emulateMedia({colorScheme:'dark'});await adm.locator('#a-suivi').screenshot({path:process.env.SHOT+'/suivi_closed.png'});await adm.locator('#a-statut').screenshot({path:process.env.SHOT+'/st_closed.png'})}
  // opérateur qui ouvre le lien après clôture
  const {page:late}=await app(t,{hash});await late.waitForFunction(()=>/Inventaire clôturé/.test(document.getElementById('asg').textContent));
  assert.equal(await late.isVisible('#b-start'),false);
  adm.once('dialog',d=>d.accept());await adm.click('#a-reopen');await waitB(adm,/Terminé/);
});

test('clôture avec modules restants : avertissement puis « clôturé incomplet · NON VALIDÉ »', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const op=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await count(op,1);await typeScan(op,'S400710001');await nG(op,1);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)');
  await op.click('#pick-plan [data-m="ZZ-Z02"]');await op.waitForSelector('#pre:not(.hide)');
  await waitB(adm,/En cours · 1 \/ 7/);
  // v7.24 : attendre que l'admin ait reçu le module pris par Omar (course de vitesse dans le test)
  await adm.waitForFunction(()=>/1\s*en cours/.test(document.getElementById('a-stat').textContent),null,{timeout:15000});
  let msg='';adm.once('dialog',d=>{msg=d.message();d.accept()});await adm.click('#a-close');
  assert.match(msg,/1 module en cours et 5 modules à faire[\s\S]*INCOMPLET/);
  await waitB(adm,/Clôturé le .* incomplet/);assert.match(await badge(adm),/1 \/ 7 modules · 6 non faits/);assert.match(await badge(adm),/NON VALIDÉ/);
});
