// v11.2 : PIN de 4 ou 5 chiffres (Younes, 21/12/2026, choix A) ; l = longueur gardée à côté de l'empreinte, ancien compte sans l = 4.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {emuUp,emuDown,app,adminLogin,publish,linkOf}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const libre=async(adm,shops=['ZUND'])=>{await adm.click('#a-mode [data-v="libre"]');for(const s of shops)await adm.click(`#a-shops >> text=${s}`);await adm.click('#a-add')};

test('pastille, cache, textes', () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  assert.match(h,/id="ver">v1[1-9]\.\d+ · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[1-9]\.\d+/); // v11.3 : version suivante
  for(const t of ['Votre PIN (4 ou 5 chiffres)','4 ولا 5 أرقام','Le PIN = 4 ou 5 chiffres.'])assert.ok(h.includes(t),t);
  assert.ok(!/\\d\{4\}\$/.test(h.slice(h.indexOf('v11.1 ⑩'),h.indexOf('v11.1 ⑨'))),'plus de PIN à 4 chiffres seulement');
});

test('PIN 5 chiffres (Omar) et 4 chiffres (Said, ancien compte sans longueur) : accueil + 🔒 vérifiés au bon nombre', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.evaluate(()=>window.__ck.page('acc'));await adm.waitForSelector('#acc-l');
  await adm.fill('#acc-n','Omar');await adm.fill('#acc-p','123456');assert.equal(await adm.inputValue('#acc-p'),'12345','6e chiffre bloqué');
  await adm.fill('#acc-p','123');await adm.click('#acc-ok');assert.match(await adm.textContent('#acc-m'),/4 ou 5 chiffres/);
  await adm.fill('#acc-p','12345');await adm.click('#acc-ok');await adm.waitForFunction(()=>/Omar ajouté/.test(document.getElementById('acc-m').textContent));
  // ancien compte v11.1 (sans l) écrit directement
  const h=await adm.evaluate(()=>__acc.h('Said','5678'));
  await adm.evaluate(async h=>{const {F,db}=__on.fx();const L=(await F.getDoc(F.doc(db,'pub','ops'))).data().L;await F.setDoc(F.doc(db,'pub','ops'),{L:[...L,{n:'Said',h}],t:Date.now()})},h);
  await adm.evaluate(()=>window.__v111.accLoad());await adm.waitForFunction(()=>/Omar.*PIN 5 chiffres/.test(document.getElementById('acc-l').textContent)&&/Said.*PIN 4 chiffres/.test(document.getElementById('acc-l').textContent));
  const L=await adm.evaluate(async()=>{const {F,db}=__on.fx();return (await F.getDoc(F.doc(db,'pub','ops'))).data().L});
  assert.equal(L.find(x=>x.n==='Omar').l,5);assert.ok(!JSON.stringify(L).includes('12345'),'jamais le PIN en clair');
  await libre(adm);await publish(adm);const link=await linkOf(adm,'Libre (tous)');
  const {page:o}=await app(t,{hash:link});await o.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));
  await o.evaluate(()=>window.__acc.load());await o.waitForSelector('#accw:not(.hide)');
  await o.selectOption('#op-sel','Said');assert.equal(await o.getAttribute('#op-pin','maxlength'),'4');
  await o.selectOption('#op-sel','Omar');assert.equal(await o.getAttribute('#op-pin','maxlength'),'5');
  await o.fill('#op-pin','1234');await o.click('#b-start');await o.waitForFunction(()=>/PIN incorrect/.test(document.getElementById('i-start').textContent));
  await o.fill('#op-pin','12345');await o.click('#b-start');
  await o.waitForFunction(()=>!document.getElementById('pick').classList.contains('hide'),null,{timeout:15000});
  assert.equal(await o.evaluate(()=>__on.S().op),'Omar');
  // 🔒 après pause : pas de vérification à 4 chiffres, vérifié tout seul au 5e
  await o.evaluate(()=>{window.__pinPz=-1;__acc.gate('home');__acc.gate('scan')});await o.waitForSelector('#pinlk');
  assert.equal(await o.getAttribute('#pinlk-i','maxlength'),'5');
  await o.type('#pinlk-i','1234');await o.waitForTimeout(400);assert.equal(await o.textContent('#pinlk-m'),'','rien vérifié à 4 chiffres');
  await o.type('#pinlk-i','5');await o.waitForSelector('#pinlk',{state:'detached'});
  // Said (ancien compte) : 🔒 vérifié au 4e chiffre
  await o.evaluate(()=>{const s=__on.S().sess;s.nm='Said';__acc.gate('home');__acc.gate('scan')});await o.waitForSelector('#pinlk');
  assert.equal(await o.getAttribute('#pinlk-i','maxlength'),'4');await o.type('#pinlk-i','5678');await o.waitForSelector('#pinlk',{state:'detached'});
  await adm.evaluate(async()=>{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','ops'),{L:[],t:Date.now()})}); /* v11.2 : liste vide pour les tests suivants */
});
