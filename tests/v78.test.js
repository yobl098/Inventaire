// v7.8 : inventaire live sur l'accueil (pub/live) + entrée acceptée par l'admin ; module suivant ; fin d'inventaire ; « C'est moi » ; corrections.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const txt=(p,sel,re,ms=15000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});
async function joinHome(t,name){const {page}=await app(t,{});await txt(page,'#lv',/Inventaire en cours maintenant/);
  if(name&&await page.isVisible('#lv-nm'))await page.fill('#lv-nm',name);await page.click('#lv [data-lj]');return page}

test('accueil : pas d\'inventaire → inventaire lancé → demande d\'entrée → accepté / refusé par l\'admin', async (t) => {
  await wipe();
  const {page:vide}=await app(t,{});await txt(vide,'#lv',/Pas d'inventaire lancé en ce moment/);
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm,'Younes',{appr:true});
  assert.match(await adm.textContent('#a-pubi'),/accueil des opérateurs/);
  // l'écran « vide » se met à jour tout seul (lecture toutes les 20 s)
  await txt(vide,'#lv',/ZUND/,30000);assert.match(await vide.textContent('#lv'),/lancé par Younes/);
  const said=await joinHome(t,'Said');await txt(said,'#asg',/En attente de l'accord de l'admin/);
  assert.ok(await said.isHidden('#b-start'));
  // tant qu'il n'est pas accepté, la base refuse ses réservations
  const err=await said.evaluate(async()=>{const FX=__on.fx(),S=__on.S();try{await FX.F.setDoc(FX.F.doc(FX.db,'inv',S.online.id,'m','ZZ-Z01'),{op:'Said',nm:'Said',uid:FX.auth.currentUser.uid,st:'encours'});return 'ok'}catch(e){return e.code||String(e)}});
  assert.equal(err,'permission-denied');
  await txt(adm,'#a-alerts',/Said veut rejoindre l'inventaire/);
  if(process.env.SHOT){await said.locator('#asg').screenshot({path:process.env.SHOT+'/wait.png'})}
  await adm.click('#a-alerts [data-jok]');
  await said.waitForSelector('#pick:not(.hide)',{timeout:15000});
  await said.click('#pick-plan [data-m="ZZ-Z01"]');await count(said,1);await typeScan(said,'S400780001');await nG(said,1);
  // 2e opérateur : refusé puis accepté avec « Accepter tout le monde »
  const omar=await joinHome(t,'Omar');await txt(adm,'#a-alerts',/Omar veut rejoindre/);
  adm.once('dialog',d=>d.accept());await adm.click('#a-alerts [data-jno]');
  await txt(omar,'#asg',/L'admin a refusé votre demande/);
  await omar.click('#jw-re');await txt(omar,'#asg',/En attente/);
  const tarik=await joinHome(t,'Tarik');await txt(adm,'#a-alerts',/Accepter tout le monde \(2\)/);
  await adm.click('#a-alerts [data-jall]');
  await omar.waitForSelector('#pick:not(.hide)',{timeout:15000});await tarik.waitForSelector('#pick:not(.hide)',{timeout:15000});
  await adm.waitForFunction(()=>!/rejoindre/.test(document.getElementById('a-alerts').textContent));
  // clôture → l'inventaire disparaît de l'accueil
  adm.once('dialog',d=>d.accept());await adm.click('#a-close');await txt(adm,'#a-err',/clôturé/);
  const {page:v2}=await app(t,{});await txt(v2,'#lv',/Pas d'inventaire lancé/);
});

test('mode Réparti depuis l\'accueil : choix de la place, nom affiché ; « C\'est moi · Commencer » par le lien', async (t) => {
  await wipe();
  const {page:ar}=await app(t,{lang:'ar'});await txt(ar,'#lv',/ماكاين حتى لانفونتير دابا/);
  const adm=await adminLogin(t);/* v8.2 : 2 shopstocks = 2 inventaires → User 1 et User 2 dans le même shopstock (ZUND) */await adm.click('#a-shops >> text=ZUND');await adm.selectOption('#a-md','ZZ-Z01');await adm.click('#a-add');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm,'Younes',{appr:true});
  const said=await joinHome(t,'Said');// 1er bouton = User 1
  await txt(adm,'#a-alerts',/Said \(User 1\) veut rejoindre/);await adm.click('#a-alerts [data-jok]');
  await said.waitForSelector('#pre:not(.hide)',{timeout:15000});
  const {page:p2}=await app(t,{});await txt(p2,'#lv',/User 1 · 👤 Said/,30000);assert.match(await p2.textContent('#lv'),/User 2 · libre/);
  // ③ lien ouvert sur un téléphone qui connaît déjà le nom
  const {page:op}=await app(t,{hash:await linkOf(adm,'User 2'),storage:{op:'Omar',scans:[]}});await txt(op,'#asg',/Omar/);
  assert.ok(await op.isVisible('#asg-go'));assert.ok(await op.isHidden('#b-start'));
  await op.click('#asg-go');await txt(op,'#asg',/En attente/);
  await adm.click('#a-alerts [data-jok]');await op.waitForSelector('#pre:not(.hide)',{timeout:15000});
  assert.equal(await op.evaluate(()=>__on.S().sess.op),'Omar (User 2)');
});

test('① module suivant proposé (le plus proche) + ② fin d\'inventaire (bandeau, Terminer, alerte admin)', async (t) => {
  const adm=await adminLogin(t);
  // ordre : même demi-rack (suivant puis précédent), puis l'autre côté du rack, puis le rack voisin
  const nx=(lm,fr)=>adm.evaluate(([a,b])=>window.__nx(a,b),[lm,fr]);
  assert.equal(await nx('CG1-G04',['CG1-G02','CG1-G05','CG2-G04','CH1-H04']),'CG1-G05');
  assert.equal(await nx('CG1-G04',['CG1-G02','CG2-G04','CH1-H04']),'CG1-G02');
  assert.equal(await nx('CG1-G04',['CG2-G09','CH1-H04','CA1-A01']),'CG2-G09');
  assert.equal(await nx('CG1-G04',['CH1-H04','CA1-A01']),'CH1-H04');
  await adm.evaluate(()=>window.__ALFIN=2000);
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const op=await operator(t,await linkOf(adm,'Libre (tous)'),'Said');
  assert.ok(await op.isHidden('#pick-nx'),'pas de proposition avant le 1er module');
  const one=async(n,g)=>{await count(op,1);await typeScan(op,g);await nG(op,n);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)')};
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await one(1,'S400781001');
  await op.waitForSelector('#pick-nx:not(.hide)');assert.match(await op.textContent('#pick-nx'),/ZZ-Z02/);assert.ok(await op.isHidden('#pick-f5'));
  assert.equal(await op.getAttribute('#pick-plan [data-m="ZZ-Z02"]','class').then(c=>/nxm/.test(c)),true);
  await op.click('#pick-nxok');await op.waitForSelector('#pre:not(.hide)');await one(2,'S400781002');
  await op.waitForSelector('#pick-f5:not(.hide)');assert.match(await op.textContent('#pick-f5'),/plus que 5 modules libres/);
  assert.match(await op.textContent('#live'),/plus que 5 modules libres/);
  if(process.env.SHOT){await op.locator('#pick').screenshot({path:process.env.SHOT+'/pick78.png'})}
  // « Choisir un autre » masque la proposition
  await op.click('#pick-nxno');assert.ok(await op.isHidden('#pick-nx'));
  // alerte admin : modules libres que personne ne prend
  await txt(adm,'#a-alerts',/Fin d'inventaire : 5 modules libres/,45000);
  // Terminer → avertissement
  await op.click('#pick-end');await op.waitForSelector('#pick-fw:not(.hide)');assert.match(await op.textContent('#pick-fw'),/Il reste 5 modules libres/);
  await op.click('#pick-fwend');op.once('dialog',d=>d.accept());await op.waitForSelector('#v-rep:not(.hide)');
});

test('③ QR du lien chez l\'admin ; ⑤ aide confirmée ; journal remis à zéro', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  await adm.click('#a-qlinks [data-act="qr"]');await adm.waitForSelector('#a-qr svg');
  assert.match(await adm.textContent('#a-qr'),/scannez avec l'appareil photo/);
  if(process.env.SHOT)await adm.locator('#a-qr').screenshot({path:process.env.SHOT+'/qr.png'});
  await adm.click('#a-qrx');assert.ok(await adm.isHidden('#a-qr'));
  // journal d'un ancien inventaire en attente : effacé au démarrage d'un nouvel inventaire
  const {page:op}=await app(t,{hash:await linkOf(adm,'Libre (tous)'),storage:{op:'Said',scans:[],lg:[{t:1,k:'scan',m:'XX'}]}});
  await op.waitForSelector('#asg-go');await op.click('#asg-go');await op.waitForSelector('#pick:not(.hide)');
  assert.ok(!(await op.evaluate(()=>(__on.S().lg||[]).some(e=>e.m==='XX'))),'journal ancien effacé');
  // aide : annuler la confirmation = rien n'est envoyé
  await op.click('#b-help');op.once('dialog',d=>d.dismiss());await op.click('[data-help="bloque"]');assert.ok(await op.isHidden('#help-s'));
  op.once('dialog',d=>d.accept());await op.click('[data-help="bloque"]');await op.waitForSelector('#help-s:not(.hide)');
});
