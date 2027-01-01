// v9.1 · Home dès l'ouverture (maquette ①) : 🏠 en haut, LIVE puis tuiles ; formulaire « Nouvel inventaire » caché derrière 📝 Inventaire sans admin ; 🗺 Plan = rejoindre ; arabe
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,app,adminLogin,publish}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const SHOT=process.env.SHOT,shot=(p,n)=>SHOT?p.screenshot({path:`${SHOT}/v91_${n}.png`,fullPage:true}):null;
async function op0(t,lang){const {page}=await app(t,{lang:lang||'fr'});await page.addInitScript(()=>{window.__oldUI=0;window.__old12=1/* v12.0 : affichage v9 ; nouveau parcours = v120 */});await page.reload();page.on('dialog',d=>d.accept());await page.waitForSelector('#hm0:not(.hide)');return page}

test('Home à l\'ouverture : 🏠, tuiles, formulaire caché, 📝 l\'ouvre, 🗺 Plan rejoint l\'inventaire', async (t) => {
  await wipe();let p=await op0(t);
  assert.equal(await p.isVisible('#b-home'),true,'🏠 visible avant de rejoindre');assert.equal(await p.isVisible('#nvc'),false,'ancien formulaire caché');assert.equal(await p.isVisible('#b-rank'),false);
  assert.match(await p.textContent('#hm0'),/Plan des modules[\s\S]*Contrôle qualité[\s\S]*Mon résultat[\s\S]*Classement[\s\S]*Entraînement/);assert.doesNotMatch(await p.textContent('#hm0'),/Inventaire sans admin/,'v14.7 : tuile retirée');
  await p.waitForFunction(()=>/Pas d'inventaire lancé/.test(document.getElementById('lv').textContent));await shot(p,'1_home_vide');
  await p.click('#h0-plan');assert.match(await p.textContent('#h0-out'),/Pas d'inventaire lancé/);
  await p.click('#h0-rk');await p.waitForSelector('#hm0 #rkw:not(.hide)');
  await p.click('#h0-tr');assert.equal(await p.isVisible('#nvc'),true,'🎓 ouvre le formulaire (v14.7 : 📝 Inventaire sans admin retiré)');await p.click('#b-home');assert.equal(await p.isVisible('#nvc'),false,'🏠 le referme');
  await p.click('#h0-res');assert.match(await p.textContent('#h0-out'),/Pas encore de résultat/);
  // un inventaire Libre est lancé → 🗺 Plan = rejoindre
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  await p.reload();await p.waitForFunction(()=>document.querySelector('#lv [data-lj]'));await p.waitForFunction(()=>/Rejoignez/.test(document.getElementById('hm0').textContent));await shot(p,'2_home_live');
  if(await p.isVisible('#lv-nm'))await p.fill('#lv-nm','Said');await p.click('#h0-plan');
  await p.waitForSelector('#pick-plan [data-m]',{timeout:15000});assert.equal(await p.isVisible('#hm0'),false);assert.equal(await p.isVisible('#b-home'),true);
  await p.click('#b-home');await p.waitForSelector('#v-home:not(.hide)');await p.click('#hm-rk');await p.waitForSelector('#v-home #rkw:not(.hide)');
  await p.click('#b-home');await p.click('#b-home');await p.click('#hm-rk');await p.waitForSelector('#v-home #rkw:not(.hide)');
});

test('عربية : Home à l\'ouverture sans mot français', async (t) => {
  await wipe();const p=await op0(t,'ar');await p.waitForFunction(()=>/لانفونتير|💤/.test(document.getElementById('lv').textContent));await p.waitForTimeout(500);
  const out=await p.evaluate(()=>{window.__arNames=['Younes'];return window.__arScan()});await shot(p,'3_home_ar');
  assert.match(await p.textContent('#hm0'),/بلان ديال الموديلات/);assert.deepEqual(out,[]);
});
