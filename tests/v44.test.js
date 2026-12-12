// v4.4 : journal d'analyse (base + feuille Excel « Journal »), fichier d'analyse admin, liste des Galia en écart, « Rapprochez-vous ».
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const fs=require('fs');
const {openApp,startInventory,count,typeScan,downloadXlsx,downloadTo}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
async function local(t){const a=await openApp();t.after(()=>a.browser.close());return a.page}

test('écart : la liste des Galia du module s\'affiche', async (t) => {
  const page=await local(t);await startInventory(page,{shop:'ABL'});await count(page,3);
  await typeScan(page,'S400111111');await typeScan(page,'S400111112');await page.click('#b-end');
  assert.ok(await page.isVisible('#clo-l'));const txt=await page.textContent('#clo-l');
  assert.match(txt,/Les 2 Galia scannés dans ABL/);assert.match(txt,/400111111[\s\S]*400111112/);
});

test('Excel opérateur : feuille Journal (comptage, scans, doublon, écart, validation)', async (t) => {
  const page=await local(t);await startInventory(page,{shop:'ABL'});await count(page,2);
  await typeScan(page,'S400111111');await typeScan(page,'S400111111');await page.click('#b-end');await page.click('#b-clo-force');
  const x=await downloadXlsx(page);assert.ok(x.Journal,'feuille Journal absente');
  const ev=x.Journal.slice(1).map(r=>r[2]);
  for(const k of ['Module affiché','Comptage saisi','Scan','Doublon','Scannés ≠ comptés','Module validé']/* v10.3 */)assert.ok(ev.includes(k),k+' absent');
  const sc=x.Journal.find(r=>r[2]==='Scan');assert.equal(sc[3],'ABL');assert.equal(sc[4],'400111111');
});

test('« Rapprochez-vous » quand le QR lu est petit à l\'écran', async (t) => {
  const page=await local(t);await startInventory(page,{shop:'ABL'});await count(page,1);
  // simule une lecture caméra : on renseigne la dernière taille de QR puis on passe par handle() via la saisie (source caméra)
  const r=await page.evaluate(()=>{window.__D.lq=50;window.__D.lw=720;window.__D.lz='d';window.__D.lt=performance.now();window.__handle('S400999999');return document.getElementById('fb').textContent});
  assert.match(r,/Rapprochez-vous/);
  const r2=await page.evaluate(()=>{window.__D.lq=110;window.__D.lt=performance.now();window.__handle('S400999998');return document.getElementById('fb').textContent});
  assert.doesNotMatch(r2,/Rapprochez-vous/);
  const la=await page.evaluate(()=>__on.S().sess.la.filter(e=>e.k==='scan'));
  assert.equal(la[0].q,50);assert.equal(la[0].small,1);assert.equal(la[1].small,undefined);
});

test('en ligne : journaux envoyés dans la base et « 🧪 Fichier d\'analyse » chez l\'admin ; un opérateur ne peut pas lire les journaux', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="reparti"]');await adm.click('#a-shops >> text=ZUND');
  await adm.click('#a-plan [data-m="ZZ-Z01"]');await adm.click('#a-plan [data-m="ZZ-Z02"]');await adm.click('#a-add');await publish(adm);
  const op=await operator(t,await linkOf(adm,'User 1'),'Tarik');
  await count(op,1);await typeScan(op,'S400410001');await nG(op,1);await op.click('#b-end');
  await count(op,1);await typeScan(op,'S400410002');await nG(op,2);await typeScan(op,'S400410002');await op.click('#b-end');
  await op.waitForFunction(()=>/synchronisé/.test(document.getElementById('s-sync').textContent));
  const denied=await op.evaluate(async()=>{const FX=__on.fx(),S=__on.S();try{await FX.F.getDocs(FX.F.collection(FX.db,'inv',S.sess.on.id,'d'));return 'ok'}catch(e){return e.code}});
  assert.equal(denied,'permission-denied');
  const f=await downloadTo(adm,'#a-ojson','analyse.json');const j=JSON.parse(fs.readFileSync(f,'utf8'));
  assert.match(j.app,/v\d+\.\d/);assert.equal(j.inventaire.mode,'reparti');assert.equal(j.galia.length,2);assert.equal(j.modules.length,2);
  assert.ok(j.journaux.length>=2,'au moins 2 lots (un par module)');assert.equal(j.journaux[0].nm,'Tarik');assert.equal(typeof j.journaux[0].decalageHorloge_s,'number');
  const evs=j.journaux.flatMap(l=>l.ev).map(e=>e.k);for(const k of ['show','pre','scan','dup','end'])assert.ok(evs.includes(k),k+' absent');
  assert.ok(j.journaux[0].dv&&j.journaux[0].dv.dev,'diagnostic téléphone absent');
});
