// v4.3 : reprise d'un inventaire en ligne (modules déjà validés relus dans la base), reprise d'un module en cours depuis un autre navigateur, réservation sans réseau en Réparti.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
async function reparti(t,sel){const adm=await adminLogin(t);await adm.click('#a-mode [data-v="reparti"]');await adm.click('#a-shops >> text=ZUND');
  for(const m of sel)await adm.click(`#a-plan [data-m="${m}"]`);await adm.click('#a-add');await publish(adm);return {adm,hash:await linkOf(adm,'User 1')}}

test('Réparti : rouvert sur un autre téléphone, les modules déjà validés sont sautés et leurs Galia restaurés', async (t) => {
  const {adm,hash}=await reparti(t,['ZZ-Z01','ZZ-Z02','ZZ-Z03']);
  const a=await operator(t,hash,'Tarik');
  await count(a,1);await typeScan(a,'S400310001');await nG(a,1);await a.click('#b-end');
  await count(a,1);await typeScan(a,'S400310002');await nG(a,2);await a.click('#b-end');
  await a.waitForFunction(()=>/synchronisé/.test(document.getElementById('s-sync').textContent));
  const b=await operator(t,hash,'Tarik');
  await b.waitForFunction(()=>/2 modules déjà validés retrouvés/.test(document.getElementById('fb').textContent));
  assert.equal(await b.textContent('#locv'),'ZZ-Z03');assert.equal(await b.textContent('#c-g'),'2');
  await count(b,1);await typeScan(b,'S400310001');await b.waitForFunction(()=>/Doublon : 400310001 déjà scanné/.test(document.getElementById('fb').textContent));
  await typeScan(b,'S400310003');await nG(b,3);await b.click('#b-end');
  await b.waitForSelector('#v-rep:not(.hide)');assert.match(await b.textContent('#verd'),/VALIDÉ/);
  await adm.waitForFunction(()=>/3 validés/.test(document.getElementById('a-stat').textContent));
});

test('Réparti : module en cours repris depuis un autre navigateur (même lien) sans « déjà pris »', async (t) => {
  const {adm,hash}=await reparti(t,['ZZ-Z04','ZZ-Z05']);
  const a=await operator(t,hash,'Omar');await count(a,2);await typeScan(a,'S400320001');await nG(a,1);
  await a.waitForFunction(()=>/synchronisé/.test(document.getElementById('s-sync').textContent));
  const b=await operator(t,hash,'Omar');await b.waitForFunction(()=>document.getElementById('locv').textContent==='ZZ-Z04'&&!document.getElementById('pre').classList.contains('hide'));assert.equal(await b.textContent('#c-g'),'1');
  await count(b,2);assert.doesNotMatch(await b.textContent('#fb'),/déjà pris/);
  await typeScan(b,'S400320002');await nG(b,2);await b.click('#b-end');assert.equal(await b.textContent('#locv'),'ZZ-Z05');
  await adm.waitForFunction(()=>/ZZ-Z04 · User 1 \(Omar\) · validé · 📦 2\/2/.test(document.getElementById('a-mlist').textContent));
});

test('Réparti sans réseau : on peut commencer le module, la réservation part au retour du réseau', async (t) => {
  const {adm,hash}=await reparti(t,['ZZ-Z06','ZZ-Z07']);
  const {page,browser}=await app(t,{hash});await page.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));
  await page.fill('#op','Samir');await page.click('#b-start');await page.waitForSelector('#pre:not(.hide)');
  await browser.contexts()[0].setOffline(true);
  await page.evaluate(()=>window.__cf());await page.fill('#precnt','1');await page.click('#pre-ok');await page.waitForSelector('#pre',{state:'hidden',timeout:20000});
  assert.match(await page.textContent('#fb'),/réservation de ZZ-Z06 envoyée dès le retour du réseau/);
  await typeScan(page,'S400330001');await nG(page,1);await page.click('#b-end');assert.equal(await page.textContent('#locv'),'ZZ-Z07');
  await browser.contexts()[0].setOffline(false);
  await adm.waitForFunction(()=>/ZZ-Z06 · User 1 \(Samir\) · validé · 📦 1\/1/.test(document.getElementById('a-mlist').textContent),null,{timeout:30000});
});
