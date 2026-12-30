// v11.1 : équipe (Younes, 20/12/2026, 3e des 3 versions « next level ») :
// ⑩ comptes opérateurs + PIN (pub/ops, empreinte seulement ; PIN à l'entrée et après une pause) ; ⑨ synchro des appareils admin (adm/) ; ⑫ 🎓 mode entraînement.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {openApp}=require('./harness');
const {emuUp,emuDown,app,adminLogin,publish,linkOf}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const libre=async(adm,shops=['ZUND'])=>{await adm.click('#a-mode [data-v="libre"]');for(const s of shops)await adm.click(`#a-shops >> text=${s}`);await adm.click('#a-add')};

test('pastille, cache, règles adm/ et pub/ops', () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),r=fs.readFileSync(path.join(__dirname,'..','firestore.rules'),'utf8');
  assert.match(h,/id="ver">v1[1-9]\.\d+ · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[1-9]\.\d+/); // v11.2 : version suivante
  assert.match(r,/match \/adm\/\{d\} \{\s*allow delete: if admin\(\);\s*allow read, create, update: if admin\(\) \|\| pilot\(\);/);
  for(const t of ['👷 Comptes opérateurs','Votre PIN (4 ou 5 chiffres)', /* v11.2 */'❌ PIN incorrect.','Tapez votre PIN pour reprendre.','🎓 ENTRAÎNEMENT','الكود غالط','تدريب','⬇ Copier les Galia de l\'historique sur cet appareil'])assert.ok(h.includes(t),t);
});

test('⑩ comptes : l\'admin ajoute Omar (PIN 1234) → l\'opérateur choisit son nom, mauvais PIN refusé, bon PIN accepté ; pause > 1 min → 🔒 PIN', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.evaluate(()=>window.__ck.page('acc'));await adm.waitForFunction(()=>/Aucun compte/.test(document.getElementById('acc-l').textContent));
  await adm.fill('#acc-n','Omar');await adm.fill('#acc-p','12a');await adm.click('#acc-ok');assert.match(await adm.textContent('#acc-m'),/4 ou 5 chiffres/); /* v11.2 */
  await adm.fill('#acc-p','1234');await adm.click('#acc-ok');await adm.waitForFunction(()=>/Omar ajouté/.test(document.getElementById('acc-m').textContent));
  await adm.fill('#acc-n','Said');await adm.fill('#acc-p','5678');await adm.click('#acc-ok');await adm.waitForFunction(()=>/Said ajouté/.test(document.getElementById('acc-m').textContent));
  const L=await adm.evaluate(async()=>{const {F,db}=__on.fx();return (await F.getDoc(F.doc(db,'pub','ops'))).data().L});
  assert.deepEqual(L.map(x=>x.n),['Omar','Said']);assert.ok(L.every(x=>/^[0-9a-f]{24}$/.test(x.h)&&!JSON.stringify(x).includes('1234')),'jamais le PIN en clair');
  await libre(adm);await publish(adm);const link=await linkOf(adm,'Libre (tous)');
  const {page:o}=await app(t,{hash:link});await o.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));
  await o.evaluate(()=>window.__acc.load());await o.waitForSelector('#accw:not(.hide)');assert.equal(await o.isVisible('#op'),false,'plus de nom libre');
  assert.deepEqual(await o.$$eval('#op-sel option',x=>x.map(y=>y.textContent)),['— Choisissez votre nom —','Omar','Said']);
  await o.click('#b-start');assert.match(await o.textContent('#i-start'),/Choisissez votre nom/);
  await o.selectOption('#op-sel','Omar');await o.fill('#op-pin','1111');await o.click('#b-start');await o.waitForFunction(()=>/PIN incorrect/.test(document.getElementById('i-start').textContent));
  await o.fill('#op-pin','1234');await o.click('#b-start');
  await o.waitForFunction(()=>!document.getElementById('pick').classList.contains('hide'),null,{timeout:15000});
  assert.equal(await o.evaluate(()=>__on.S().op),'Omar');
  // pause (🏠) puis reprise → 🔒 PIN
  await o.evaluate(()=>{window.__pinPz=-1;__acc.gate('home');__acc.gate('scan')});await o.waitForSelector('#pinlk');/* ancienne interface dans les tests : passage 🏠 → scan simulé */
  await o.fill('#pinlk-i','9999');await o.waitForFunction(()=>/PIN incorrect/.test(document.getElementById('pinlk-m').textContent));assert.ok(await o.isVisible('#pinlk'));
  if(process.env.SHOT)await o.screenshot({path:process.env.SHOT+'/v111_lock.png'});
  await o.fill('#pinlk-i','1234');await o.waitForSelector('#pinlk',{state:'detached'});
  // un opérateur ne peut pas écrire la liste
  assert.equal(await o.evaluate(async()=>{try{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','ops'),{L:[]});return 'écrit'}catch(e){return e.code}}),'permission-denied');
  assert.equal(await o.evaluate(async()=>{try{const {F,db}=__on.fx();await F.getDoc(F.doc(db,'adm','cfg'));return 'lu'}catch(e){return e.code}}),'permission-denied','adm/ : admin seulement');
  // 🗑 supprimer un compte
  await adm.evaluate(()=>window.__ck.page('acc'));await adm.waitForSelector('[data-accd="Said"]');await adm.click('[data-accd="Said"]');await adm.waitForFunction(()=>/Said supprimé/.test(document.getElementById('acc-m').textContent));
  await adm.evaluate(async()=>{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','ops'),{L:[],t:Date.now()})}); /* v11.2 : liste vide pour les tests suivants */
});

test('⑨ synchro admin : réglages, fiabilité et résumé de l\'historique passent d\'un appareil admin à l\'autre ', async (t) => {
  const a=await adminLogin(t);
  await a.evaluate(async()=>{localStorage.setItem('inv_fiab_v1','{"PR20":[{"d":"2026-12-20","f":97.5}]}');localStorage.setItem('inv_by','Younes');
    localStorage.setItem('inv_hc',JSON.stringify({'INV-X':{c:'1',m:[{id:'ZZ-Z01',st:'ok',n:3}]}}));await window.__v111.sync()});
  /* v13.0 : on vérifie ce qui est arrivé en ligne (la synchro automatique, 4 s après l'ouverture, peut avoir tout envoyé juste avant) */
  const C=await a.evaluate(async()=>{const X=__on.fx();const g=async(...p)=>(await X.F.getDocFromServer(X.F.doc(X.db,...p))).data();return {c:await g('adm','cfg'),h:await g('adm','hc-INV-X')}});
  assert.equal(C.c.k.inv_by.v,'Younes');assert.match(C.c.k.inv_fiab_v1.v,/97\.5/);assert.deepEqual(C.c.hc,['INV-X']);assert.match(C.h.d,/ZZ-Z01/);
  const b=await adminLogin(t);
  assert.equal(await b.evaluate(()=>localStorage.getItem('inv_fiab_v1')),null);
  await b.evaluate(()=>window.__v111.sync());
  assert.deepEqual(await b.evaluate(()=>[localStorage.getItem('inv_fiab_v1'),localStorage.getItem('inv_by'),Object.keys(JSON.parse(localStorage.getItem('inv_hc')||'{}'))]),['{"PR20":[{"d":"2026-12-20","f":97.5}]}','Younes',['INV-X']]);
  assert.match(await b.textContent('#sy-m'),/Synchro admin/);
  // changement sur b → repris par a
  await b.evaluate(async()=>{localStorage.setItem('inv_by','Hamza');await window.__v111.sync()});await a.evaluate(()=>window.__v111.sync());
  assert.equal(await a.evaluate(()=>localStorage.getItem('inv_by')),'Hamza');
});

test('⑫ 🎓 entraînement : tuile, bandeau, session locale marquée, rien dans « Mon résultat »', async () => {
  const {page:p,browser}=await openApp({});
  try{await p.addInitScript(()=>{window.__oldUI=0});await p.reload();await p.waitForSelector('#h0-tr');assert.match(await p.textContent('#h0-tr'),/Entraînement[\s\S]*rien n'est envoyé ni compté/);
    await p.click('#h0-tr');assert.ok(await p.evaluate(()=>document.body.classList.contains('trn')));
    await p.click('#shops >> text=ZUND');await p.click('#b-start');
    assert.equal(await p.evaluate(()=>__on.S().sess.tr),1);assert.ok(await p.evaluate(()=>document.body.classList.contains('trn')&&/ENTRAÎNEMENT/.test(document.body.dataset.trt)));
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/v111_tr.png'});
    assert.match(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),/if\(!s\.tr\)\{H\[who\]=r;/);
  }finally{await browser.close()}
});
