// v14.0 (Younes, 30/12/2026) : superviseur = compte opérateur existant + « Peut piloter » ; même lien, même PIN ; il pilote, clôture, prend l'Excel et donne les missions ; jamais les comptes, les noms ni la suppression ; droit retiré = dehors
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),XLSX=require('xlsx');
const {emuUp,emuDown,app,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const B='http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents',OW={Authorization:'Bearer owner'};
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const V={v10:true,v102:true,v103:true,v13:true},SHOT=process.env.SHOT,shot=async(p,n)=>{if(SHOT){await p.waitForTimeout(400);await p.screenshot({path:`${SHOT}/v140_${n}.png`})}};
const K=(p,x)=>p.waitForFunction(x=>typeof __u13!=='undefined'&&__u13.k()===x,x,{timeout:25000}).catch(async()=>{throw new Error('attendu '+x+' → '+await p.evaluate(()=>__u13.k()+' '+document.body.innerText.slice(0,300)))});
const C=(p,x,r='#a13')=>p.click(`${r} [data-a13="${x}"]`),A=(p,a)=>p.click(`[data-a12="${a}"]:visible`),k=(p,x)=>p.waitForFunction(x=>__u12.k()===x,x,{timeout:20000});
const fits=async(p,w)=>{const [h,d]=await p.evaluate(()=>[document.documentElement.scrollHeight,document.documentElement.scrollWidth]);assert.ok(d<=390,w+' largeur '+d);return h};
async function phone(t,lang='fr'){const {page:p,errors}=await app(t,{...V,lang});await p.addInitScript(()=>{window.__oldUI=0;window.__oldEcart=0;window.__noKeep=0;window.__noAuto12=1});await p.reload();await p.setViewportSize({width:390,height:664});p.on('dialog',d=>d.accept());p.err=errors;return p}
async function pilote(p,n,pin){await A(p,'pil');await p.waitForSelector('#pn-s');await p.selectOption('#pn-s',n);await p.fill('#pn-p',pin)}

test('superviseur : du compte aux missions, puis droit retiré', {timeout:280000}, async t => {
  await wipe();const {page:a,errors}=await app(t,{admin:true,...V});a.on('dialog',d=>d.accept());await a.setViewportSize({width:390,height:664});
  await a.click('#b-admin');await K(a,'login');await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await K(a,'prep');
  await C(a,'tab');await a.click('#a13 [data-p="acc"]');await a.waitForFunction(()=>__v111.acc());
  for(const [n,q] of [['Karim É','43210'],['Said','1111']]){await a.fill('#acc-n',n);await a.fill('#acc-p',q);await a.click('#acc-ok');await a.waitForFunction(n=>__v111.acc().L.some(x=>x.n===n),n)}
  /* sans interrupteur : pas de bouton chez les opérateurs */
  const p0=await phone(t);await p0.waitForFunction(()=>__acc.get()&&__acc.get().L.length===2,null,{timeout:20000});await p0.waitForTimeout(500);assert.equal(await p0.locator('[data-a12="pil"]').count(),0);
  const sw='[data-accs="Karim É"]';assert.equal(await a.getAttribute(sw,'aria-checked'),'false');await a.click(sw);await a.waitForFunction(s=>document.querySelector(s).getAttribute('aria-checked')==='true',sw);await shot(a,'comptes');await fits(a,'Comptes');
  assert.ok(!/43210/.test(await (await fetch(B+'/pub/ops')).text()));
  /* accueil : bouton, liste = superviseurs seulement, mauvais PIN refusé */
  const p=await phone(t);await p.waitForSelector('[data-a12="pil"]:visible',{timeout:20000});await shot(p,'accueil');await A(p,'pil');await p.waitForSelector('#pn-s');assert.deepEqual(await p.$$eval('#pn-s option',L=>L.map(x=>x.value||x.textContent).slice(1)),['Karim É']);
  await p.selectOption('#pn-s','Karim É');await p.fill('#pn-p','99999');await p.waitForFunction(()=>/PIN incorrect/.test(document.getElementById('pn-m').textContent));await shot(p,'pin');await p.fill('#pn-p','43210');
  await p.waitForURL(/\?admin$/);await K(p,'prep');assert.equal(await p.evaluate(()=>__pil.own()),false);
  const S=(await (await fetch(B+'/spv',{headers:OW})).json()).documents;assert.equal(S.length,1);assert.ok(!S[0].fields.p,'PIN effacé');
  assert.ok(!(await p.evaluate(()=>sessionStorage.getItem('inv_pilp')||'')));
  /* menu : pas de comptes, simulateur ni consolidation */
  await C(p,'tab');await K(p,'plus');const M=await p.innerText('#a13');assert.match(M,/Karim É/);assert.doesNotMatch(M,/Comptes et PIN|Simulateur|Consolidation/);assert.match(M,/Missions/);await shot(p,'plus');await C(p,'home');
  /* règles : ce qu'il ne peut pas faire */
  const no=await p.evaluate(async()=>{const {F,db}=__v109.get().FX,t=async q=>{try{await q();return 0}catch(e){return e.code}},d=(...x)=>F.doc(db,...x),u=__pil.get().uid;return [await t(()=>F.updateDoc(d('pub','ops'),{t:1})),await t(()=>F.setDoc(d('pub','noms'),{m:{}})),await t(()=>F.setDoc(d('spv',u+'x'),{n:'Karim É',h:'a',p:'1234'})),await t(()=>F.setDoc(d('spv',u),{n:'Karim É',h:'abc',p:'4321'})),await t(()=>F.getDocs(F.collection(db,'spv')))]});assert.deepEqual(no,Array(5).fill('permission-denied'));
  /* il publie sans retaper son nom, accepte, démarre */
  await p.click('#a13 [data-s="ZUND"]');await C(p,'pub');await K(p,'dep');const id=await p.evaluate(()=>__on.S().adm.on.id);
  assert.match(await (await fetch(B+'/pub/live')).text(),/Karim É/);
  await p0.reload();await p0.waitForSelector('[data-lj]',{timeout:25000});await p0.click('[data-lj]');await p0.waitForSelector('#pn-s');assert.equal(await p0.locator('#pn-s option').count(),3);await p0.selectOption('#pn-s','Said');await p0.fill('#pn-p','1111');
  await p.waitForSelector('#a13 [data-jok]',{timeout:20000});await p.click('#a13 [data-jok]');await p.waitForFunction(()=>!document.querySelector('#a13 [data-jok]'));await C(p,'top');await K(p,'dir');await k(p0,'plan');
  const mod=async(m,g,ok=1)=>{await p0.waitForSelector(`#pick-plan [data-m="${m}"]`,{state:'attached'});await p0.evaluate(m=>document.querySelector(`#pick-plan [data-m="${m}"]`).click(),m);await k(p0,'cf');await p0.evaluate(m=>rackSeen(m,m),m);await k(p0,'count');await p0.click('[data-k12="1"]');await A(p0,'go');await k(p0,'scan');await p0.evaluate(g=>__handle('S'+g),g);await p0.waitForFunction(g=>__on.S().scans.some(z=>z.g===g),g);if(ok){await A(p0,'ok');await p0.waitForFunction(m=>__on.S().sess.mods.some(x=>x.id===m&&x.st==='ok'),m)}};
  await mod('ZZ-Z01','400123401');await mod('ZZ-Z02','400123402',0);
  /* il libère un module en cours (verrou, scans, résumé du plan) */
  await p.waitForFunction(()=>__v109.get().ML.some(x=>x.id==='ZZ-Z02'),null,{timeout:20000});await p.evaluate(()=>{const b=document.createElement('button');b.dataset.rel='ZZ-Z02';document.getElementById('a-alerts').appendChild(b);return document.getElementById('a-alerts').onclick({target:b})});
  await p.waitForFunction(()=>!__v109.get().ML.some(x=>x.id==='ZZ-Z02'),null,{timeout:20000});await p0.waitForTimeout(1500);
  const G=(await (await fetch(`${B}/inv/${id}/g`,{headers:OW})).json()).documents.map(x=>x.fields.g.stringValue);assert.deepEqual(G,['400123401']);
  /* Younes voit le même inventaire et ne perd rien */
  assert.equal((await p.evaluate(async id=>{const {F,db}=__v109.get().FX;try{await F.deleteDoc(F.doc(db,'inv',id));return 0}catch(e){return e.code}},id)),'permission-denied');
  await shot(p,'direct');
  /* clôture : son nom, Excel, analyse */
  await p.evaluate(()=>document.getElementById('a-close').click());await p.waitForFunction(id=>__an.st.ok===id,id,{timeout:30000});await p.evaluate(()=>__u13.go('dir'));await K(p,'fin');await p.waitForFunction(()=>/Clôturé par Karim É/.test(document.getElementById('a13').innerText));await shot(p,'fin');
  const [dl]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.click('#a13 [data-i="a-oxls"]')]);assert.match(dl.suggestedFilename(),/\.xlsx$/);
  /* missions + fiabilité */
  const wb=XLSX.utils.book_new(),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),n),no1=await p.evaluate(()=>__on.S().adm.i);add('Missions',[['N° Galia','Shopstock','Module','Action'],['400123401','ZUND','ZZ-Z01','Déclarer sur MII']]);add('Info',[['N° inventaire',no1]]);
  const HA=['Date','N° inventaire','Shopstock','Boxes','OK','Non déclaré','Transfert','Mauvais emplacement','Non booké','Introuvable'];add('Audit',[HA,['30/12/2026',no1,'ZUND',10,9,1,0,0,0,0]]);const f=path.join(os.tmpdir(),'mis140.xlsx');XLSX.writeFile(wb,f);
  await p.evaluate(()=>__u13.go('pg','mis'));await p.waitForSelector('#mi-file',{state:'attached'});await p.setInputFiles('#mi-file',f);await p.waitForSelector('#mi-who',{timeout:20000});await p.selectOption('#mi-who','Said');await p.click('#mi-send');
  await p.waitForFunction(()=>/Said/.test(document.getElementById('a-mis').innerText)&&document.querySelector('[data-mie]'),null,{timeout:20000});await shot(p,'missions');
  await p.waitForFunction(()=>window.__sy&&window.__sy.pushed>0,null,{timeout:20000});await a.evaluate(()=>__v111.sync());await a.waitForFunction(()=>__aud.get().some(x=>x.sh==='ZUND'&&x.g===10),null,{timeout:20000});
  assert.notEqual(await a.evaluate(()=>localStorage.getItem('inv_by')),'Karim É');
  /* rechargement : toujours connecté ; PIN changé puis droit retiré = dehors, sans rien pouvoir écrire */
  await p.goto(p.url());await K(p,'fin');assert.equal(await p.evaluate(()=>__pil.get().n),'Karim É');assert.deepEqual(p.err,[]);
  await a.evaluate(()=>__u13.go('pg','acc'));await a.waitForSelector(sw);await a.click(sw);await a.waitForFunction(s=>document.querySelector(s).getAttribute('aria-checked')==='false',sw);
  const x=await p.evaluate(async id=>{const {F,db}=__v109.get().FX;try{await F.updateDoc(F.doc(db,'inv',id),{open:true});return 0}catch(e){return e.code}},id);assert.equal(x,'permission-denied');
  await p.evaluate(()=>__pil.chk());await K(p,'login');assert.match(await p.innerText('#a13'),/accès pour piloter a été retiré/);await shot(p,'retire');await C(p,'spv');await p.waitForSelector('#hm0',{state:'attached'});assert.ok(!/admin/.test(p.url()));assert.deepEqual(errors,[]);
});

test('PIN changé : superviseur sorti, nouveau PIN accepté ; compte supprimé : plus de droit ; arabe', {timeout:120000}, async t => {
  await wipe();const {page:a}=await app(t,{admin:true,...V});a.on('dialog',d=>d.accept(d.type()==='prompt'?'2222':undefined));await a.click('#b-admin');await K(a,'login');await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await K(a,'prep');await a.evaluate(()=>__u13.go('pg','acc'));await a.waitForFunction(()=>__v111.acc());
  await a.fill('#acc-n','Omar');await a.fill('#acc-p','1234');await a.click('#acc-ok');await a.waitForSelector('[data-accs="Omar"]');await a.click('[data-accs="Omar"]');await a.waitForFunction(()=>__v111.acc().sp.Omar);
  const p=await phone(t,'ar');await p.waitForSelector('[data-a12="pil"]:visible',{timeout:20000});assert.match(await p.innerText('[data-a12="pil"]'),/سيّر لانفونتير/);await pilote(p,'Omar','1234');await K(p,'prep');
  await a.click('[data-accp="Omar"]');await a.waitForFunction(()=>/Nouveau PIN/.test(document.getElementById('acc-m').textContent));assert.equal(await a.getAttribute('[data-accs="Omar"]','aria-checked'),'true');await p.evaluate(()=>__pil.chk());await K(p,'login');
  await C(p,'spv');await p.waitForSelector('[data-a12="pil"]:visible',{timeout:20000});await pilote(p,'Omar','2222');await K(p,'prep');
  await a.click('[data-accd="Omar"]');await a.waitForFunction(()=>!__v111.acc().L.length);assert.ok(!(await a.evaluate(()=>__v111.acc().sp.Omar)));await p.evaluate(()=>__pil.chk());await K(p,'login');
});
