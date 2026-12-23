// v9.0 · nouvelle interface opérateur : 🏠 Home (pause), étapes ①②③④, comptage − / +, anneau, barre du bas, module libéré tout seul (✖ Quitter, ⏏ inactivité), 🏁 → 🔎 contrôle, 📊 Mon résultat + 🎓 fiche, arabe
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,app,adminLogin,publish,linkOf}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const SHOT=process.env.SHOT,shot=(p,n)=>SHOT?p.screenshot({path:`${SHOT}/v90_${n}.png`,fullPage:true}):null;
const lock=(id,m)=>fetch(`http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents/inv/${id}/m/${m}`,{headers:{Authorization:'Bearer owner'}}).then(r=>r.status);
async function op9(t,L,name,o={}){const {page}=await app(t,{hash:L,lang:o.lang||'fr'});await page.addInitScript(ms=>{window.__oldUI=0;window.__old12=1;/* v12.0 : logique vérifiée sur l'affichage v9 ; nouveau parcours = v120 */if(ms)window.__idleMs=ms},o.idle||0);await page.reload();page.on('dialog',d=>d.accept());
  await page.waitForFunction(()=>/INV/.test(document.getElementById('asg').textContent));await page.fill('#op',name);await page.click('#b-start');await page.waitForSelector('#pick-plan [data-m]');return page}
const stp=p=>p.evaluate(()=>document.getElementById('stp').dataset.k);
async function take(p,m,n){await p.click(`#pick-plan [data-m="${m}"]`);await p.waitForSelector('#pre:not(.hide)');await p.evaluate(()=>window.__cf&&window.__cf());
  for(let i=0;i<n;i++)await p.click('.pm9 .pmb:last-child');await p.click('#pre-ok');await p.waitForFunction(()=>document.getElementById('pre').classList.contains('hide'))}
async function scan9(p,g){if(!await p.isVisible('#scan'))await p.click('#b-man');await p.fill('#scan',g);await p.press('#scan','Enter')}
async function pub(t){await wipe();const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);return {adm,L:await linkOf(adm,'Libre (tous)')}}

test('étapes, − / +, anneau, 🏠 pause → Reprendre, ✖ Quitter libère le module', async (t) => {
  const {L}=await pub(t);const p=await op9(t,L,'Said');
  assert.equal(await p.isVisible('#b-home'),true,'🏠 en haut');assert.equal(await stp(p),'0');assert.equal(await p.isVisible('#live'),false,'bandeau LIVE caché pendant l\'inventaire');
  assert.equal(await p.isVisible('#setd'),false,'⚙️ Réglages retirés');await shot(p,'1_plan');
  await p.click('#pick-plan [data-m="ZZ-Z01"]');await p.waitForSelector('#pre:not(.hide)');await p.evaluate(()=>window.__cf&&window.__cf());assert.equal(await stp(p),'1');
  await p.click('.pm9 .pmb:last-child');await p.click('.pm9 .pmb:last-child');await p.click('.pm9 .pmb:last-child');await p.click('.pm9 .pmb:first-child');assert.equal(await p.inputValue('#precnt'),'2');await shot(p,'2_compter');
  await p.click('#pre-ok');await p.waitForFunction(()=>document.getElementById('pre').classList.contains('hide'));assert.equal(await stp(p),'2');
  await scan9(p,'S400900001');await p.waitForFunction(()=>/1 \/ 2 boxes/.test(document.getElementById('ring9').textContent));assert.match(await p.textContent('#ring9'),/ZZ-Z01[\s\S]*encore 1/);
  assert.equal(await p.locator('#topact #b-man').count(),1,'⌨️ dans la barre du bas');await shot(p,'3_scan');
  // 🏠 = pause
  await p.click('#b-home');await p.waitForSelector('#v-home:not(.hide)');assert.match(await p.textContent('#v-home'),/ZZ-Z01 en pause[\s\S]*1 \/ 2 boxes[\s\S]*Reprendre ZZ-Z01/);
  assert.match(await p.textContent('#v-home'),/Plan des modules[\s\S]*Mon résultat[\s\S]*Classement/);await shot(p,'4_home_pause');
  await p.click('#hm-go');await p.waitForSelector('#v-scan:not(.hide)');assert.equal(await stp(p),'2');
  await scan9(p,'S400900002');await p.waitForFunction(()=>/2 \/ 2/.test(document.getElementById('ring9').textContent));await p.click('#b-end');
  await p.waitForFunction(()=>__on.S().sess.mods.some(m=>m.id==='ZZ-Z01'&&m.st==='ok'));
  // module suivant puis ✖ Quitter au milieu → libéré tout seul
  if(await p.isVisible('#pick'))await take(p,'ZZ-Z02',3);else{await p.waitForSelector('#pre:not(.hide)');await p.evaluate(()=>window.__cf&&window.__cf());for(let i=0;i<3;i++)await p.click('.pm9 .pmb:last-child');await p.click('#pre-ok')}
  const cur=await p.evaluate(()=>{const s=__on.S().sess;return s.mods[s.cur].id});await scan9(p,'S400900003');await p.waitForFunction(()=>__on.S().scans.length===3);
  const id=await p.evaluate(()=>__on.S().sess.on.id);await p.waitForFunction(()=>true);
  await p.click('#b-quit');assert.match(await p.textContent('#i-quit'),new RegExp(cur+" n'est pas fini : il sera libéré tout seul"));
  await p.click('#b-quit-ok');await p.waitForFunction(()=>!__on.S().sess);
  for(let i=0;i<40&&await lock(id,cur)!==404;i++)await p.waitForTimeout(250);assert.equal(await lock(id,cur),404,'verrou du module en cours supprimé');assert.equal(await lock(id,'ZZ-Z01'),200,'module validé gardé');
});

test('⏏ inactivité : « Toujours là ? » puis module libéré et retour au Home', async (t) => {
  const {L}=await pub(t);const p=await op9(t,L,'Omar',{idle:5000});
  await take(p,'ZZ-Z03',2);await scan9(p,'S400900011');const id=await p.evaluate(()=>__on.S().sess.on.id);
  await p.waitForSelector('#m-idle:not(.hide)',{timeout:8000});assert.match(await p.textContent('#m-idle'),/Toujours là \?[\s\S]*ZZ-Z03 libéré dans/);await shot(p,'5_idle');
  await p.click('#b-idle');assert.equal(await p.isVisible('#m-idle'),false,'👍 Je continue');
  await p.waitForSelector('#v-home:not(.hide)',{timeout:12000});assert.match(await p.textContent('#fb'),/ZZ-Z03 libéré/);
  for(let i=0;i<40&&await lock(id,'ZZ-Z03')!==404;i++)await p.waitForTimeout(250);assert.equal(await lock(id,'ZZ-Z03'),404);
  assert.equal(await p.evaluate(()=>__on.S().scans.length),0);
});

test('📊 Mon résultat + 🎓 fiche, 🏆 classement dans le Home, 🏁 Terminer → 🔎 contrôle qualité', async (t) => {
  const {L}=await pub(t);const p=await op9(t,L,'Hamza');
  await take(p,'ZZ-Z04',1);await scan9(p,'S400900021');await p.waitForFunction(()=>/1 \/ 1/.test(document.getElementById('ring9').textContent));await p.click('#b-end');
  await p.waitForFunction(()=>__on.S().sess.mods.some(m=>m.id==='ZZ-Z04'&&m.st==='ok'));
  await p.click('#b-home');await p.click('#hm-res');await p.waitForSelector('#hm-fiche');assert.match(await p.textContent('#hm-out'),/Votre performance/);
  await p.click('#hm-fiche');await p.waitForSelector('#hm-fo img',{timeout:15000});assert.ok(await p.evaluate(()=>window.__myF.h>800));await shot(p,'6_resultat');
  await p.click('#hm-rk');await p.waitForSelector('#hm-out #rkw:not(.hide)');
  await p.click('#hm-go');await p.waitForSelector('#v-scan:not(.hide)');if(await p.isVisible('#pre'))await p.click('#b-chg');
  await p.waitForSelector('#pick:not(.hide)');await p.click('#pick-end');if(await p.isVisible('#pick-fwend'))await p.click('#pick-fwend');
  await p.waitForSelector('#v-rep:not(.hide)');assert.equal(await p.isVisible('#r-qc'),true);await shot(p,'7_fin');
  await p.click('#b-rqc');await p.waitForSelector('#pick-qw:not(.hide)');assert.match(await p.textContent('#pick-qw'),/pas encore lancé/);await shot(p,'8_cq');
});

test('عربية : Home, étapes, comptage, scan, pause, « Toujours là ? », fin et contrôle sans mot français', async (t) => {
  const {L}=await pub(t);const p=await op9(t,L,'Said',{lang:'ar',idle:6000});const OUT=new Set();
  const sc=async tag=>{await p.waitForTimeout(300);for(const x of await p.evaluate(()=>{window.__arNames=['Said','Younes'];return window.__arScan()}))OUT.add(tag+' : '+x)};
  await sc('plan');assert.match(await p.textContent('#stp'),/موديل/);
  await p.click('#pick-plan [data-m="ZZ-Z01"]');await p.waitForSelector('#pre:not(.hide)');await p.evaluate(()=>window.__cf&&window.__cf());await p.click('.pm9 .pmb:last-child');await sc('compter');
  await p.click('#pre-ok');await p.waitForFunction(()=>document.getElementById('pre').classList.contains('hide'));await scan9(p,'S400900001');await sc('scan');
  await p.click('#b-home');await p.waitForSelector('#v-home:not(.hide)');await sc('home');await shot(p,'9_home_ar');
  await p.click('#hm-go');await p.waitForSelector('#m-idle:not(.hide)',{timeout:15000});await sc('idle');await p.click('#b-idle');
  await p.click('#b-end');await p.waitForFunction(()=>__on.S().sess.mods.some(m=>m.st==='ok'));
  await p.waitForTimeout(500);if(await p.isVisible('#pre'))await p.click('#b-chg');
  await p.waitForSelector('#pick:not(.hide)');await p.click('#pick-end');if(await p.isVisible('#pick-fwend'))await p.click('#pick-fwend');
  await p.waitForSelector('#v-rep:not(.hide)');await sc('fin');await p.click('#b-rqc');await p.waitForSelector('#pick-qw:not(.hide)');await sc('contrôle');await shot(p,'10_cq_ar');
  assert.deepEqual([...OUT],[],'textes français restés en arabe');
});
