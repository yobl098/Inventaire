// v7.7 : module validé touché sur le plan → carte avec ses Galia + « demander la libération » ; alerte admin Libérer / Refuser ; plus de « Derniers scans ».
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
async function mod(op,m,G){await op.click(`#pick-plan [data-m="${m}"]`);await count(op,G.length);for(const g of G)await typeScan(op,g);await nG(op,G.length);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)')}
test('module validé : Galia visibles, demande de libération → refus puis libération', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const op=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');
  assert.equal(await op.locator('#last').count(),0,'liste « Derniers scans » retirée');
  await mod(op,'ZZ-Z01',['S400770001','S400770002']);
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await op.waitForSelector('#pick-mine:not(.hide)');
  const tx=await op.textContent('#pick-mine');
  assert.match(tx,/ZZ-Z01 · validé par vous/);assert.match(tx,/2 Galia scannés = 2 comptées/);assert.match(tx,/400770001/);assert.match(tx,/400770002/);
  // 1re demande → l'admin refuse
  op.once('dialog',d=>d.accept());await op.click('#pmn-rq');await op.waitForSelector('#pmn-s');
  await adm.waitForFunction(()=>/demande la libération de ZZ-Z01/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  assert.match(await adm.textContent('#a-alerts'),/2 Galia · « erreur de module »/);
  if(process.env.SHOT){await op.locator('#pick-mine').screenshot({path:process.env.SHOT+'/mine.png'});await adm.locator('#a-alerts').screenshot({path:process.env.SHOT+'/lib_adm.png'})}
  await op.waitForTimeout(3200);
  adm.once('dialog',d=>d.accept());await adm.click('#a-alerts [data-hno="ZZ-Z01"]');await adm.waitForSelector('#a-alerts.hide',{state:'attached',timeout:15000});
  await op.waitForFunction(()=>/refusé de libérer ZZ-Z01/.test(document.getElementById('fb').textContent),null,{timeout:15000});
  await op.waitForSelector('#pmn-rq');
  // 2e demande → l'admin libère : le module redevient libre et les Galia sont effacés du téléphone
  op.once('dialog',d=>d.accept());await op.click('#pmn-rq');
  await adm.waitForFunction(()=>/demande la libération de ZZ-Z01/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  adm.once('dialog',d=>d.accept());await adm.click('#a-alerts [data-rel="ZZ-Z01"]');
  await op.waitForFunction(()=>/ZZ-Z01 libéré par l'admin/.test(document.getElementById('fb').textContent),null,{timeout:15000});
  assert.ok(await op.isHidden('#pick-mine'));
  assert.equal(await op.evaluate(()=>JSON.parse(localStorage.getItem('inv_galia_v1')).scans.filter(s=>s.e==='ZZ-Z01').length),0);
  const L=await op.evaluate(()=>JSON.parse(localStorage.getItem('inv_galia_v1')).sess.la.filter(e=>e.k==='aide').map(e=>[e.h,e.r||'']));
  assert.deepEqual(L,[['liberer',''],[null,'refus'],['liberer','']]);
});
test('2 modules à moi en cours (coupure réseau) : toucher l\'un le reprend ; aide toujours visible, sans module', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const op=await operator(t,await linkOf(adm,'Libre (tous)'),'Oussama');
  // aide visible sur le plan de choix (aucun module)
  await op.waitForSelector('#b-help:visible');
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await count(op,2);await typeScan(op,'S400771001');await nG(op,1);
  // 2e verrou « encours » créé pendant la coupure (comme Oussama) puis retour au plan
  await op.evaluate(async()=>{const {F,db}=window.__on.fx(),S=window.__on.S(),id=S.sess.on.id;const d=(await F.getDoc(F.doc(db,'inv',id,'m','ZZ-Z01'))).data();
    await F.setDoc(F.doc(db,'inv',id,'m','ZZ-Z02'),{op:d.op,nm:d.nm,uid:d.uid,st:'encours',t0:F.serverTimestamp()});
    S.sess.cur=-1;localStorage.setItem('inv_galia_v1',JSON.stringify(S))});
  await op.reload();await op.waitForSelector('#pick:not(.hide)');
  await op.click('#pick-plan [data-m="ZZ-Z02"]');await op.waitForFunction(()=>/Module ZZ-Z02 repris/.test(document.getElementById('fb').textContent),null,{timeout:10000});
  assert.ok(await op.isVisible('#pre'),'comptage demandé pour ZZ-Z02');
  await count(op,1);await typeScan(op,'S400771002');await nG(op,2);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)');
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await op.waitForFunction(()=>/Module ZZ-Z01 repris \(comptage : 2\)/.test(document.getElementById('fb').textContent),null,{timeout:10000});
  await op.waitForFunction(()=>document.getElementById('locn').textContent==='1',null,{timeout:10000});
  // retour au plan sans module : demande d'aide → alerte admin → Traité
  await op.evaluate(()=>{const S=window.__on.S();S.sess.cur=-1;localStorage.setItem('inv_galia_v1',JSON.stringify(S))});await op.reload();await op.waitForSelector('#pick:not(.hide)');
  await op.click('#b-help');op.once('dialog',d=>d.accept());await op.click('[data-help="bloque"]');await op.waitForSelector('#help-s:not(.hide)');
  await adm.waitForFunction(()=>/Oussama[\s\S]*demande d'aide[\s\S]*🔒 Module bloqué/ /* v7.25 */.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  if(process.env.SHOT){await op.locator('#help').screenshot({path:process.env.SHOT+'/help_pick.png'});await adm.locator('#a-alerts').screenshot({path:process.env.SHOT+'/help_u_adm.png'})}
  await op.waitForTimeout(1500);
  await adm.click('#a-alerts [data-hoku]');await adm.waitForFunction(()=>!/Module bloqué/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  await op.waitForFunction(()=>/L'admin a traité votre demande d'aide/.test(document.getElementById('fb').textContent),null,{timeout:15000});
  await op.waitForSelector('#b-help:visible');
});
test('cas Said / Omar : 2 doublons d\'un autre opérateur → alerte même après validation ; libérer → Omar garde son module en cours', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const om=await operator(t,h,'Omar'),sa=await operator(t,h,'Said');
  // Omar scanne les boxes de ZZ-Z02 en étant sur ZZ-Z01, puis commence ZZ-Z03
  await mod(om,'ZZ-Z01',['S400772001','S400772002']);
  await om.click('#pick-plan [data-m="ZZ-Z03"]');await count(om,1);await typeScan(om,'S400772009');await nG(om,3);
  // Said sur ZZ-Z02 : ses 2 boxes sont « déjà scannées par Omar dans ZZ-Z01 »
  await sa.click('#pick-plan [data-m="ZZ-Z02"]');await count(sa,2);
  // comme Said le 04/12 : 1 doublon → « Changer de module » → reprend le module → 2e doublon : l'alerte part quand même (compteur gardé)
  await typeScan(sa,'S400772001');await sa.waitForFunction(()=>document.getElementById('c-d').textContent==='1',null,{timeout:10000});
  sa.once('dialog',d=>d.accept());await sa.click('#b-chg');await sa.waitForSelector('#pick:not(.hide)');
  await sa.click('#pick-plan [data-m="ZZ-Z02"]');await count(sa,2);
  await typeScan(sa,'S400772002');await sa.waitForFunction(()=>document.getElementById('c-d').textContent==='2',null,{timeout:10000});
  await adm.waitForFunction(()=>/2 boxes déjà scannées par Omar dans ZZ-Z01/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  // Said valide avec écart : l'alerte reste, avec Libérer ZZ-Z01 et ZZ-Z02
  await sa.click('#b-end');await sa.click('#b-clo-force');await sa.waitForSelector('#pick:not(.hide)');
  await adm.waitForFunction(()=>/ZZ-Z02 \(validé avec écart\)/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  assert.ok(await adm.isVisible('#a-alerts [data-rel="ZZ-Z01"]'));assert.ok(await adm.isVisible('#a-alerts [data-rel="ZZ-Z02"]'));
  if(process.env.SHOT)await adm.locator('#a-alerts').screenshot({path:process.env.SHOT+'/dup_adm.png'});
  // l'admin libère ZZ-Z01 : Omar reste sur ZZ-Z03 (avant : module vide, téléphone bloqué)
  adm.once('dialog',d=>d.accept());await adm.click('#a-alerts [data-rel="ZZ-Z01"]');
  await om.waitForFunction(()=>/ZZ-Z01 libéré par l'admin/.test(document.getElementById('fb').textContent),null,{timeout:15000});
  assert.equal(await om.textContent('#locv'),'ZZ-Z03');assert.equal(await om.textContent('#locn'),'1');
  await adm.waitForFunction(()=>!/boxes déjà scannées/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
});
test('admin connecté + opérateur dans le même navigateur : comptes séparés ; Valider / Terminer marchent même si l\'admin se déconnecte', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const op=await adm.context().newPage();op.setDefaultTimeout(5000);
  await op.goto(adm.url().split('#')[0]+h);await op.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));
  await op.fill('#op','Younes');await op.click('#b-start');await op.waitForSelector('#pick:not(.hide)');
  const who=p=>p.evaluate(()=>{const u=window.__on.fx().auth.currentUser;return u&&{uid:u.uid,anon:u.isAnonymous}});
  const [a,o]=[await who(adm),await who(op)];assert.equal(a.anon,false);assert.equal(o.anon,true,'opérateur = compte anonyme, pas le compte admin');assert.notEqual(a.uid,o.uid);
  await mod(op,'ZZ-Z01',['S400773001']);
  // l'admin se déconnecte puis se reconnecte : l'opérateur garde son identité et son module validé
  await adm.click('#a-out');await adm.waitForSelector('#a-in:visible');
  assert.equal((await who(op)).uid,o.uid);
  await op.waitForTimeout(1500);assert.equal(await op.evaluate(()=>window.__on.S().sess.mods.filter(m=>m.st==='ok').length),1,'module toujours validé');
  op.once('dialog',d=>d.accept());await op.click('#pick-end');if(await op.isVisible('#pick-fw')){op.removeAllListeners('dialog');await op.click('#pick-fwend')}/* v7.8 : modules libres restants */await op.waitForSelector('#v-rep:not(.hide)');
});
