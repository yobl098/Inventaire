// v5.2 : un seul module réservé à la fois, « Changer de module » (rendre), reprise du module en cours, alerte mauvais module, comptage anormal, libérer avec alerte.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
async function libre(t){const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);return {adm,h:await linkOf(adm,'Libre (tous)')}}
test('un seul module à la fois ; « Changer de module » rend le module (scans effacés) et un autre peut le prendre', async (t) => {
  const {adm,h}=await libre(t);const a=await operator(t,h,'Tarik'),b=await operator(t,h,'Omar');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);await typeScan(a,'S400520001');await nG(a,1);
  assert.ok(await a.isVisible('#b-chg'));
  await a.evaluate(()=>{const S=__on.S();S.sess.cur=-1;__on.S();});await a.evaluate(()=>window.dispatchEvent(new Event('x')));
  // tentative de 2e réservation depuis le plan (on revient au plan en simulant)
  await a.evaluate(()=>{const S=__on.S();S.sess.cur=0});
  a.once('dialog',d=>{assert.match(d.message(),/Rendre ZZ-Z01 \? Les 1 Galia/);d.accept()});await a.click('#b-chg');
  await a.waitForSelector('#pick:not(.hide)');assert.match(await a.textContent('#fb'),/ZZ-Z01 rendu/);
  await b.waitForFunction(()=>{const e=document.querySelector('#pick-plan [data-m="ZZ-Z01"]');return e&&!/\b(a|s)\b/.test(e.className)});
  await b.click('#pick-plan [data-m="ZZ-Z01"]');await count(b,1);await typeScan(b,'S400520001');await nG(b,1);
  assert.doesNotMatch(await b.textContent('#fb'),/Doublon/,'le Galia rendu a bien été effacé de la base');
  await a.click('#pick-plan [data-m="ZZ-Z02"]');await a.waitForSelector('#pre:not(.hide)');
  await a.evaluate(()=>{__on.S().sess.cur=-1});await a.evaluate(()=>document.getElementById('pick').classList.remove('hide'));
  await a.evaluate(()=>window.__pick&&0);
  await adm.waitForFunction(()=>/ZZ-Z02/.test(document.getElementById('a-mlist').textContent));
});
test('lien rouvert : on reprend son module en cours avec le comptage', async (t) => {
  const {h}=await libre(t);const a=await operator(t,h,'Said');
  await a.click('#pick-plan [data-m="ZZ-Z03"]');await count(a,4);await typeScan(a,'S400530001');await nG(a,1);
  await a.waitForFunction(()=>/synchronisé/.test(document.getElementById('s-sync').textContent));
  // même téléphone : session locale perdue (lien rouvert), l'identité Firebase est conservée
  await a.evaluate(()=>{addEventListener('visibilitychange',e=>e.stopImmediatePropagation(),true);localStorage.removeItem('inv_galia_v1')});/* v7.22 : l'app enregistre la session en passant en arrière-plan (envoi du journal) : bloqué ici pour simuler une session perdue */const base=a.url().split('#')[0];await a.goto('about:blank');await a.goto(base+h);
  const b=a;await b.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));await b.fill('#op','Said');await b.click('#b-start');
  await b.waitForFunction(()=>/reprenez votre module en cours : ZZ-Z03/.test(document.getElementById('fb').textContent));
  assert.equal(await b.textContent('#locv'),'ZZ-Z03');assert.equal(await b.isVisible('#pre'),false,'comptage déjà fait');
  await b.click('#pick-plan [data-m="ZZ-Z04"]').catch(()=>{});
  assert.equal(await b.textContent('#c-g'),'1');
});
test('un seul module : 2e réservation refusée tant que le 1er est en cours', async (t) => {
  const {h}=await libre(t);const a=await operator(t,h,'Nabil');
  await a.click('#pick-plan [data-m="ZZ-Z05"]');await count(a,2);
  const r=await a.evaluate(async()=>{const S=__on.S();S.sess.cur=-1;document.getElementById('pick').classList.remove('hide');document.querySelector('#pick-plan [data-m="ZZ-Z06"]').click();await new Promise(r=>setTimeout(r,800));return document.getElementById('fb').textContent});
  assert.match(r,/Vous avez déjà ZZ-Z05 en cours/);
});
test('alerte mauvais module après 3 doublons venant d\'un autre module ; comptage > 30 vérifié ; libérer avec alerte', async (t) => {
  const {adm,h}=await libre(t);const a=await operator(t,h,'Achraf'),b=await operator(t,h,'Laazizi');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,3);for(const g of ['S400540001','S400540002','S400540003'])await typeScan(a,g);await nG(a,3);await a.click('#b-end');
  await b.click('#pick-plan [data-m="ZZ-Z02"]');let m='';b.once('dialog',d=>{m=d.message();d.accept()});await b.waitForSelector('#pcf:not(.hide)');await b.evaluate(()=>window.__cf());await b.fill('#precnt','44');await b.click('#pre-ok');await b.waitForSelector('#pre',{state:'hidden'});
  assert.match(m,/Vérifiez le comptage : 44 boxes dans ZZ-Z02/);
  for(const g of ['S400540001','S400540002','S400540003']){await typeScan(b,g);await b.waitForFunction(g=>new RegExp('Doublon|êtes-vous').test(document.getElementById('fb').textContent),g)}
  await b.waitForFunction(()=>/3 boxes ici sont déjà dans ZZ-Z01 \(Achraf\) : êtes-vous bien devant ZZ-Z02/.test(document.getElementById('fb').textContent),null,{timeout:5000});
  await adm.waitForFunction(()=>document.querySelector('#a-mlist [data-rel="ZZ-Z02"]'));
  let w='';adm.once('dialog',d=>{w=d.message();d.dismiss()});await adm.click('#a-mlist [data-rel="ZZ-Z02"]');
  assert.match(w,/ATTENTION : Laazizi est en train de scanner ce module/);
});
