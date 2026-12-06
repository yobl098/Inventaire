// v5.4 : bandeau LIVE (créé par, date) / hors ligne ; choix du module par le QR de la barre de rack (CH2-H04-N03 → CH2-H04).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,adminLogin,publish,linkOf,operator}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('lecture du QR de rack : module déduit, niveau ignoré, codes non reconnus refusés', async (t) => {
  const {page}=await app(t,{});
  const r=await page.evaluate(()=>['CH2-H04-N03','CK2-K02-N03','AF1-F05-N02','AA1-A01-N02','GC1-C01-N02','GB1-B03-N02','ch2 - h04 - n03','ZZ-Z03-N01','S400111111','F67DR50FA01_KZ','XX9-Q99-N01','014323282'].map(v=>window.__rack(v)));
  assert.deepEqual(r,['CH2-H04','CK2-K02','AF1-F05','AA1-A01','GC1-C01','GB1-B03','CH2-H04','ZZ-Z03','','','','']);
});
test('hors ligne : bandeau gris « Mode hors ligne » (v7.8 : sur l\'accueil, la carte des inventaires lancés le remplace)', async (t) => {
  const {page}=await app(t,{});
  await page.waitForSelector('#lv:not(.hide)');assert.ok(await page.isHidden('#live'),'accueil : bandeau masqué, carte #lv à la place');
  const {page:loc}=await app(t,{storage:{op:'Samir',scans:[],sess:{shop:'ZUND',rack:'ZZ',op:'Samir',start:Date.now(),end:null,man:null,mods:[{id:'ZZ-Z01',st:'todo',man:null}],cur:0}}});
  await loc.waitForSelector('#live.lv-off');assert.match(await loc.textContent('#live'),/Mode hors ligne/);
});
test('LIVE : « Créé par » obligatoire, bandeau vert avec n°, créateur et date ; module choisi par QR de rack', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  await adm.fill('#a-by','');await adm.click('#a-pub');await adm.waitForFunction(()=>/Créé par/.test(document.getElementById('a-pubi').textContent));
  await publish(adm,'Younes');const h=await linkOf(adm,'Libre (tous)');
  assert.equal(await adm.isVisible('#live'),false,'pas de bandeau dans l\'admin');
  const {page:p0}=await app(t,{hash:h});await p0.waitForSelector('#live.lv-on');
  const today=new Date().toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'});
  await p0.waitForFunction(()=>/Créé par Younes/.test(document.getElementById('live').textContent));
  const L=await p0.textContent('#live');assert.match(L,/LIVE · INV-\d{8}-\d{4}-ZUND/);/* v8.2 */assert.ok(L.includes(today),L);assert.match(L,/Mode Libre · ZUND/);
  const a=await operator(t,h,'Tarik');await a.waitForSelector('#pick:not(.hide)');
  assert.match(await a.textContent('#live'),/LIVE[\s\S]*Créé par Younes[\s\S]*synchronisé|LIVE[\s\S]*Créé par Younes/);
  // QR d'un module hors inventaire
  await a.evaluate(()=>window.__handle('GB1-B03-N02'));await a.waitForFunction(()=>/ne fait pas partie/.test(document.getElementById('fb').textContent));
  // QR du module ZZ-Z03, niveau N02
  await a.evaluate(()=>window.__handle('ZZ-Z03-N02'));await a.waitForSelector('#pick-qrr:not(.hide)');
  const q=await a.textContent('#pick-qrr');assert.match(q,/Module détecté : ZZ-Z03/);assert.match(q,/niveau N02 ignoré/);
  await a.click('#pick-qrok');await a.waitForSelector('#pre:not(.hide)');assert.equal(await a.textContent('#locv'),'ZZ-Z03');
  // pendant le module : QR d'un autre module → alerte
  await count(a,1);await typeScan(a,'ZZ-Z05-N01');await a.waitForFunction(()=>/Vous scannez ZZ-Z03 : êtes-vous devant le bon module/.test(document.getElementById('fb').textContent));
  assert.equal(await a.textContent('#c-g'),'0','un QR de rack n\'est pas compté comme Galia');
  // un module pris par un autre : signalé
  const b=await operator(t,h,'Omar');await b.waitForSelector('#pick:not(.hide)');
  await b.waitForFunction(()=>{const e=document.querySelector('#pick-plan [data-m="ZZ-Z03"]');return e&&e.classList.contains('a')});
  await b.evaluate(()=>window.__handle('ZZ-Z03-N01'));await b.waitForFunction(()=>/déjà pris par Tarik/.test(document.getElementById('pick-qrr').textContent));
  assert.equal(await b.isVisible('#pick-qrok'),false);
});
test('arabe : bandeau LIVE traduit', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ABL');await adm.click('#a-add');await publish(adm,'Younes');
  const h=await linkOf(adm,'Libre (tous)');const {page}=await app(t,{hash:h,lang:'ar'});
  await page.waitForFunction(()=>/دارو[\s\S]*Younes/.test(document.getElementById('live').textContent));
  assert.match(await page.textContent('#live'),/لانفونتير LIVE/);
});
test('v5.7 : texte du rack lu par OCR (QR coupés à l\'impression) : confusions corrigées, pas de faux module', async (t) => {
  const {page}=await app(t,{});
  const r=await page.evaluate(()=>["CKZ-KOZ-NO3 | 1 | BE","- | AF1-F05-NO2 | 18","GBT B03-N02 | 2251","CH2-H0A- N | OL10","4 | GGC1-C01NOZ | 1","I | YR | GD1-NG2 | I","ZZ-Z03-N01","400159448","F67DR50FA01 KZ"].map(v=>window.__rocr(v)));
  assert.deepEqual(r,['CK2-K02','AF1-F05','GB1-B03','CH2-H04','GC1-C01','','ZZ-Z03','','']);
  const q=await page.evaluate(()=>['SALE-GC2-C04-N02','GC2/C04/N02','GC2-C4-N2','LGC2C04N02'].map(v=>window.__rack(v)));
  assert.deepEqual(q,['GC2-C04','GC2-C04','GC2-C04','GC2-C04']);
});
