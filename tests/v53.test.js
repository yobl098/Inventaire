// v5.3 : module dont toutes les boxes sont des doublons (déjà scannées ailleurs) : validation possible avec écart, doublons listés, pas « à refaire » chez l'admin.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('module 100 % doublons : pas bloqué, doublons listés, écart chez l\'admin (pas « à refaire »)', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Tarik'),b=await operator(t,h,'Omar');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);await typeScan(a,'S400530101');await typeScan(a,'S400530102');await nG(a,2);
  await a.waitForFunction(()=>/synchronisé/.test(document.getElementById('s-sync').textContent));await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  await b.click('#pick-plan [data-m="ZZ-Z02"]');await count(b,2);
  await typeScan(b,'S400530101');await b.waitForFunction(()=>/Doublon/.test(document.getElementById('fb').textContent));
  await typeScan(b,'S400530102');await b.waitForFunction(()=>document.getElementById('c-d').textContent==='2');
  await b.click('#b-end');await b.waitForSelector('#clo:not(.hide)');
  const txt=await b.textContent('#i-clo');
  assert.match(txt,/0 scannés ≠ 2 comptés/);assert.match(txt,/2 doublons dans ZZ-Z02/);assert.match(txt,/400530101 · par Tarik dans ZZ-Z01/);
  await b.click('#b-clo-force');await b.waitForSelector('#pick:not(.hide)');
  /* v10.3 : plus de compteur « écart » dans le statut : le module est bien validé dans la base */
  assert.ok(await adm.evaluate(async()=>{const {F,db}=__on.fx(),id=__on.S().adm.on.id;for(let i=0;i<40;i++){const d=(await F.getDoc(F.doc(db,'inv',id,'m','ZZ-Z02'))).data();if(d&&d.st!=='encours')return true;await new Promise(z=>setTimeout(z,250))}return false}));
  assert.doesNotMatch(await adm.textContent('#a-statut'),/sans aucun scan/);
});
test('0 scan et 0 doublon : toujours bloqué', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const a=await operator(t,await linkOf(adm,'Libre (tous)'),'Said');
  await a.click('#pick-plan [data-m="ZZ-Z03"]');await count(a,3);await a.click('#b-end');
  await a.waitForFunction(()=>/Aucun Galia scanné dans ZZ-Z03/.test(document.getElementById('fb').textContent));
  assert.equal(await a.isVisible('#clo'),false);
});
