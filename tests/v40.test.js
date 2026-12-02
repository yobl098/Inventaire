// v4.0 : inventaire en ligne, testé contre l'émulateur Firebase (Auth + Firestore) avec les vraies règles (../firestore.rules).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {spawn}=require('child_process'),fs=require('fs'),path=require('path');
const {openApp,count,typeScan}=require('./harness');
const ADMIN_UID='lbQJ1uPwDudOvtSn7WO5BsUlWbe2',ADMIN_MAIL='inventaire.galia.sale@gmail.com',TEST_PASS='mot-de-passe-de-test';
let emu=null;
const up=async u=>{try{await fetch(u);return true}catch(e){return false}};
before(async()=>{
  fs.copyFileSync(path.join(__dirname,'..','firestore.rules'),path.join(__dirname,'firestore.rules'));
  if(!(await up('http://127.0.0.1:8080/')&&await up('http://127.0.0.1:9099/'))){
    emu=spawn('npx',['firebase','emulators:start','--only','firestore,auth','--project','inventaire-galia','--config','firebase.json'],{cwd:__dirname,stdio:'ignore',detached:true});
    for(let i=0;i<120&&!(await up('http://127.0.0.1:8080/')&&await up('http://127.0.0.1:9099/'));i++)await new Promise(r=>setTimeout(r,500));
  }
  await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/inventaire-galia/accounts',{method:'POST',headers:{authorization:'Bearer owner','content-type':'application/json'},body:JSON.stringify({localId:ADMIN_UID,email:ADMIN_MAIL,password:TEST_PASS})});
},{timeout:90000});
after(()=>{if(emu)try{process.kill(-emu.pid)}catch(e){}});
async function app(t,o){const a=await openApp({emu:true,...o});t.after(()=>a.browser.close());a.page.setDefaultTimeout(10000);return a}
async function adminLogin(t){const {page}=await app(t,{admin:true});await page.click('#b-admin');await page.fill('#a-pass',TEST_PASS);await page.click('#a-in');await page.waitForSelector('#a-logged:not(.hide)');return page}
async function publish(page){await page.click('#a-pub');await page.waitForFunction(()=>/publié/.test(document.getElementById('a-pubi').textContent))}
const linkOf=async(page,op)=>{const l=await page.getAttribute(`#a-list [data-op="${op}"]`,'data-link');return l.slice(l.indexOf('#'))};
async function operator(t,hash,name){const {page}=await app(t,{hash});await page.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));
  if(name)await page.fill('#op',name);await page.click('#b-start');return page}
const nG=(page,n)=>page.waitForFunction(n=>document.getElementById('c-g').textContent===String(n),n);
const cls=(page,id)=>page.getAttribute(`#pick-plan [data-m="${id}"]`,'class');
const waitCls=(page,id,c)=>page.waitForFunction(([id,c])=>{const e=document.querySelector(`#pick-plan [data-m="${id}"]`);return e&&e.classList.contains(c)},[id,c]);

test('admin : mauvais mot de passe refusé, puis connexion', async (t) => {
  const {page}=await app(t,{admin:true});await page.click('#b-admin');
  assert.equal(await page.inputValue('#a-mail'),ADMIN_MAIL);
  await page.fill('#a-pass','faux');await page.click('#a-in');
  await page.waitForFunction(()=>/incorrect/.test(document.getElementById('a-onerr').textContent));
  await page.fill('#a-pass',TEST_PASS);await page.click('#a-in');await page.waitForSelector('#a-logged:not(.hide)');
  assert.match(await page.textContent('#a-who'),/inventaire\.galia\.sale@gmail\.com/);
});

test('mode Libre : verrou en direct, doublon entre téléphones, suivi admin, libérer, clôturer', async (t) => {
  const adm=await adminLogin(t);
  await adm.click('#a-mode [data-v="libre"]');assert.equal(await adm.isVisible('#a-op'),false);
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const hash=await linkOf(adm,'Libre (tous)');assert.match(hash,/^#o=INV-\d{8}-\w{3}-[a-z2-9]{12}$/);
  const tarik=await operator(t,hash,'Tarik'),achraf=await operator(t,hash,'Achraf');
  await tarik.waitForSelector('#pick:not(.hide)');assert.equal(await tarik.isVisible('#b-cam'),false);
  await tarik.click('#pick-plan [data-m="ZZ-Z01"]');await tarik.waitForSelector('#pre:not(.hide)');
  assert.equal(await tarik.textContent('#locv'),'ZZ-Z01');
  // Achraf voit Z01 pris et ne peut pas le prendre
  await waitCls(achraf,'ZZ-Z01','a');await achraf.click('#pick-plan [data-m="ZZ-Z01"]');
  await achraf.waitForFunction(()=>/déjà pris par Tarik/.test(document.getElementById('fb').textContent));
  // Tarik scanne 2 Galia et valide
  await count(tarik,2);await typeScan(tarik,'S400111111');await typeScan(tarik,'S400111112');await nG(tarik,2);
  await tarik.waitForFunction(()=>/synchronisé/.test(document.getElementById('s-sync').textContent));
  await tarik.click('#b-end');await tarik.waitForSelector('#pick:not(.hide)');
  await waitCls(achraf,'ZZ-Z01','ok');
  // Achraf : Z02, doublon d'un Galia de Tarik
  await achraf.click('#pick-plan [data-m="ZZ-Z02"]');await count(achraf,1);
  await typeScan(achraf,'S400111111');
  await achraf.waitForFunction(()=>/Doublon : 400111111 déjà scanné par Tarik \(ZZ-Z01\)/.test(document.getElementById('fb').textContent));
  assert.equal(await achraf.textContent('#c-g'),'0');assert.equal(await achraf.textContent('#c-d'),'1');
  await typeScan(achraf,'S400222222');await nG(achraf,1);await achraf.click('#b-end');await achraf.waitForSelector('#pick:not(.hide)');
  // Achraf prend Z03 et le laisse en cours : l'admin le libère
  await achraf.click('#pick-plan [data-m="ZZ-Z03"]');await count(achraf,1);await typeScan(achraf,'S400333333');await nG(achraf,2);
  await achraf.waitForFunction(()=>/synchronisé/.test(document.getElementById('s-sync').textContent));
  await adm.waitForFunction(()=>/2 validés[\s\S]*1 en cours|1 en cours[\s\S]*2 validés/.test(document.getElementById('a-stat').textContent));
  assert.match(await adm.textContent('#a-stat'),/⬜ 4 à faire/);assert.match(await adm.textContent('#a-stat'),/3 Galia/);
  adm.once('dialog',d=>d.accept());await adm.click('#a-mlist [data-rel="ZZ-Z03"]');
  await adm.waitForFunction(()=>/ZZ-Z03 libéré/.test(document.getElementById('a-err').textContent));
  await tarik.waitForFunction(()=>{const e=document.querySelector('#pick-plan [data-m="ZZ-Z03"]');return e&&!/\b(a|s|ok|ko)\b/.test(e.className)});
  // le Galia de Z03 a été effacé : Tarik peut prendre Z03 et le scanner
  await tarik.click('#pick-plan [data-m="ZZ-Z03"]');await count(tarik,1);await typeScan(tarik,'S400333333');await nG(tarik,3);
  // clôture : plus de réservation possible
  adm.once('dialog',d=>d.accept());await adm.click('#a-close');await adm.waitForFunction(()=>/clôturé/.test(document.getElementById('a-err').textContent));
  await achraf.click('#pick-plan [data-m="ZZ-Z05"]');await achraf.waitForFunction(()=>/refusé/.test(document.getElementById('fb').textContent));
  // Tarik termine : rapport local avec ses modules
  await tarik.click('#b-end');tarik.once('dialog',d=>d.accept());await tarik.click('#pick-end');
  await tarik.waitForSelector('#v-rep:not(.hide)');assert.match(await tarik.textContent('#rtab'),/ZZ-Z01[\s\S]*ZZ-Z03/);
});

test('mode Réparti : User 1 / User 2, nom tapé par l\'opérateur visible chez l\'admin, verrou au démarrage du module, règles d\'accès', async (t) => {
  const adm=await adminLogin(t);
  await adm.click('#a-mode [data-v="reparti"]');
  assert.equal(await adm.inputValue('#a-op'),'User 1');
  await adm.click('#a-shops >> text=Glaçage');await adm.selectOption('#a-rk','GB');await adm.selectOption('#a-dr','GB1');await adm.click('#a-add');
  assert.equal(await adm.inputValue('#a-op'),'User 2');
  await adm.selectOption('#a-rk','GC');await adm.click('#a-add');
  await publish(adm);
  const ht=await linkOf(adm,'User 1'),ha=await linkOf(adm,'User 2');assert.match(ht,/~/);
  assert.match(await adm.textContent('#a-list'),/User 1 · en attente du nom/);
  const tarik=await operator(t,ht,'Tarik'),achraf=await operator(t,ha,'Achraf');
  assert.equal(await tarik.textContent('#locv'),'GB1-B01');assert.match(await tarik.textContent('#s-prog'),/1\s*\/\s*5/);
  assert.match(await tarik.textContent('#s-op'),/Tarik \(User 1\)/);
  assert.equal(await achraf.textContent('#locv'),'GC1-C01');
  await adm.waitForFunction(()=>/User 1 · 👤 Tarik[\s\S]*User 2 · 👤 Achraf/.test(document.getElementById('a-list').textContent));
  await count(tarik,1);await typeScan(tarik,'S400555555');await nG(tarik,1);await tarik.click('#b-end');
  assert.equal(await tarik.textContent('#locv'),'GB1-B02');
  await adm.waitForFunction(()=>/1 validé/.test(document.getElementById('a-stat').textContent));
  assert.match(await adm.textContent('#a-mlist'),/GB1-B01 · User 1 \(Tarik\) · validé/);
  // Achraf : doublon d'un Galia de Tarik, affiché avec son nom
  await count(achraf,1);await typeScan(achraf,'S400555555');
  await achraf.waitForFunction(()=>/déjà scanné par Tarik \(GB1-B01\)/.test(document.getElementById('fb').textContent));
  // le nom est obligatoire
  const {page:p3}=await app(t,{hash:ht});await p3.waitForFunction(()=>/Vous êtes User 1/.test(document.getElementById('asg').textContent));
  await p3.click('#b-start');await p3.waitForFunction(()=>/Tapez votre nom/.test(document.getElementById('i-start').textContent));
  // règles : Achraf ne peut pas réserver un module de Tarik, ni lister / créer des inventaires, ni modifier le Galia de Tarik
  const r=await achraf.evaluate(async()=>{const FX=__on.fx(),S=__on.S(),{F,db}=FX,id=S.sess.on.id,uid=FX.auth.currentUser.uid,out={};
    const tryit=async(k,p)=>{try{await p;out[k]='ok'}catch(e){out[k]=e.code}};
    await tryit('lockOther',F.setDoc(F.doc(db,'inv',id,'m','GB1-B03'),{op:'User 2',uid,st:'encours'}));
    await tryit('presOther',F.setDoc(F.doc(db,'inv',id,'u','autre-uid'),{op:'User 1',nm:'X'}));
    await tryit('lockOtherAsTarik',F.setDoc(F.doc(db,'inv',id,'m','GB1-B03'),{op:'User 1',uid,st:'encours'}).then(()=>F.getDoc(F.doc(db,'inv',id,'m','GB1-B03'))));
    await tryit('list',F.getDocs(F.collection(db,'inv')));
    await tryit('create',F.setDoc(F.doc(db,'inv','pirate'),{open:true}));
    await tryit('overwrite',F.setDoc(F.doc(db,'inv',id,'g','400555555'),{g:'400555555',e:'GC1-C01',op:'Achraf',uid}));
    await tryit('close',F.updateDoc(F.doc(db,'inv',id),{open:false}));
    return out});
  assert.equal(r.lockOther,'permission-denied');assert.equal(r.list,'permission-denied');assert.equal(r.create,'permission-denied');
  assert.equal(r.overwrite,'permission-denied');assert.equal(r.close,'permission-denied');assert.equal(r.presOther,'permission-denied');
  // limite connue : un opérateur peut se faire passer pour un autre nom (pas de compte par opérateur)
  assert.equal(r.lockOtherAsTarik,'ok');
});

test('lien en ligne introuvable : message clair', async (t) => {
  const {page}=await app(t,{hash:'#o=INV-20260101-XXX-aaaaaaaaaaaa'});
  await page.waitForFunction(()=>/introuvable/.test(document.getElementById('asg').textContent));
  await page.click('#asg-x');assert.equal(await page.isVisible('#free'),true);
});

test('hors ligne : scans gardés sur le téléphone puis envoyés au retour du réseau ; réservation impossible sans réseau', async (t) => {
  const adm=await adminLogin(t);
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ABL');await adm.click('#a-add');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const hash=await linkOf(adm,'Libre (tous)');const {page,browser}=await app(t,{hash});
  await page.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));await page.fill('#op','Samir');await page.click('#b-start');
  await page.click('#pick-plan [data-m="ABL"]');await count(page,2);
  await browser.contexts()[0].setOffline(true);
  await typeScan(page,'S400777771');await nG(page,1);await typeScan(page,'S400777772');await nG(page,2);
  await page.waitForFunction(()=>/2 en attente/.test(document.getElementById('s-sync').textContent));
  await page.click('#b-end');await page.waitForSelector('#pick:not(.hide)');
  await page.click('#pick-plan [data-m="ZZ-Z01"]');await page.waitForFunction(()=>/Pas de réseau/.test(document.getElementById('fb').textContent),null,{timeout:20000});
  await browser.contexts()[0].setOffline(false);
  await page.waitForFunction(()=>/synchronisé/.test(document.getElementById('s-sync').textContent),null,{timeout:30000});
  await adm.waitForFunction(()=>/1 validé[\s\S]*2 Galia/.test(document.getElementById('a-stat').textContent),null,{timeout:20000});
});
