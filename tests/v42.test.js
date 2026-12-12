// v4.2 : Excel consolidé depuis la base, plan en direct dans le suivi, envoi des liens bloqué avant publication.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan,readXlsx,downloadTo}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);

test('envoi du lien bloqué tant que l\'inventaire n\'est pas publié / mis à jour', async (t) => {
  // v7.26 : boutons 📤 Lien dans l'étape « Lancer » (#a-plinks en Réparti)
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="reparti"]');
  await adm.click('#a-shops >> text=ABL');await adm.click('#a-add');
  await adm.click('#a-plinks [data-act="send"] >> nth=0');assert.match(await adm.textContent('#a-err'),/Publier l'inventaire en ligne », puis envoyez/);
  await publish(adm);assert.equal(await adm.isVisible('#a-prepc'),false,'préparation repliée après publication');
  await adm.click('#a-prept');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  await adm.click('#a-plinks [data-act="send"] >> nth=0');assert.match(await adm.textContent('#a-err'),/Mettre à jour/);
  await publish(adm);assert.ok(await adm.isVisible('#a-qlinks [data-act="send"]'),'boutons d\'envoi visibles');await adm.click('#a-qlinks [data-act="send"]');assert.doesNotMatch(await adm.textContent('#a-err'),/Touchez d'abord/);
});

test('suivi : plan en direct + Excel consolidé depuis la base (noms, statuts, anomalies) ; rapport opérateur : envoi facultatif', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="reparti"]');
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-plan [data-m="ZZ-Z01"]');await adm.click('#a-plan [data-m="ZZ-Z02"]');await adm.click('#a-add');
  await adm.click('#a-plan [data-m="ZZ-Z03"]');await adm.click('#a-add');
  await publish(adm);
  const u1=await operator(t,await linkOf(adm,'User 1'),'Tarik'),u2=await operator(t,await linkOf(adm,'User 2'),'Omar');
  await count(u1,2);await typeScan(u1,'S400100001');await typeScan(u1,'S400100002');await nG(u1,2);await u1.click('#b-end');
  await count(u1,1);await typeScan(u1,'S400100003');await nG(u1,3);await u1.click('#b-end');
  await u1.waitForSelector('#v-rep:not(.hide)');assert.ok(await u1.isVisible('#r-on'));assert.match(await u1.textContent('#b-xls'),/facultatif/);
  await count(u2,2);await typeScan(u2,'S400200001');await nG(u2,1);await u2.click('#b-end');await u2.click('#b-clo-force');
  await adm.waitForFunction(()=>{const q=s=>document.querySelector(`#a-splan [data-m="${s}"]`);return q('ZZ-Z01')&&q('ZZ-Z01').classList.contains('ok')&&q('ZZ-Z02').classList.contains('ok')&&q('ZZ-Z03').classList.contains('ko')});
  assert.match(await adm.getAttribute('#a-splan [data-m="ZZ-Z04"]','class'),/\bx\b/);
  const x=readXlsx(await downloadTo(adm,'#a-oxls','consolide_en_ligne.xlsx'));
  const v=k=>(x['Synthèse'].find(r=>r[0]===k)||[])[1];
  assert.equal(v('Source'),'Base en ligne (temps réel)');assert.equal(v('Modules attendus'),3);assert.equal(v('Modules validés'),3);/* v10.3 : « écart » retiré */
  assert.equal(v('Galia scannés'),4);assert.equal(v('Résultat'),'NON VALIDÉ');assert.match(v('Opérateurs'),/User 1 \(Tarik\)/);
  assert.deepEqual(x.Modules[1].slice(0,6),['ZZ-Z01','User 1 (Tarik)','User 1 (Tarik)','validé',2,2]/* v10.3 : colonne Écart retirée */);
  assert.deepEqual(x.Modules[3].slice(0,6),['ZZ-Z03','User 2 (Omar)','User 2 (Omar)','validé (accord admin)',1,2]);/* v10.3 */
  assert.equal(x.Galia.length,5);assert.equal(x.Galia[1][0],'400100001');assert.equal(x.Galia[1][2],'User 1 (Tarik)');
  assert.match(x.Anomalies.map(r=>r.join(' ')).join('\n'),/Accord admin \(ancien\) Module ZZ-Z03 \(User 2 \(Omar\)\) : 1 scannés \/ 2 comptés/);
});
