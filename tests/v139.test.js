// v13.9 (Younes, 30/12/2026, choix B) : à la clôture, résumé d'analyse avec les noms dans pub/an-<n°> (jamais de N° Galia ni de clé), lu par lire.js ; bugs notés tout seuls dans bug/ ; renvoi si pas de réseau
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
const {emuUp,emuDown,app,adminLogin,publish,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const B='http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents',SC=path.join(__dirname,'..','.claude/skills/analyse-inventaire/scripts/');
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const node=(...a)=>execFileSync('node',a,{env:{...process.env,FB_BASE:B,NO_PROXY:'127.0.0.1'}}).toString();
const k=(p,x)=>p.waitForFunction(x=>__u12.k()===x,x,{timeout:20000}),A=(p,a)=>p.click(`[data-a12="${a}"]:visible`);
async function mod(p,m,G){await p.waitForSelector(`#pick-plan [data-m="${m}"]`,{state:'attached'});await p.evaluate(m=>document.querySelector(`#pick-plan [data-m="${m}"]`).click(),m);await k(p,'cf');await p.evaluate(m=>rackSeen(m,m),m);await k(p,'count');await p.click(`[data-k12="${G.length}"]`);await A(p,'go');await k(p,'scan');
  for(const g of G){await p.evaluate(g=>__handle('S'+g),g);await p.waitForFunction(g=>__on.S().scans.some(z=>z.g===g),g)}await A(p,'ok');await p.waitForFunction(m=>__on.S().sess.mods.some(x=>x.id===m&&x.st==='ok'),m)}

test('masquage : ni N° Galia, ni référence, ni clé d’inventaire', async t => {
  const {page:p}=await app(t);const r=await p.evaluate(()=>[__bg.tx('Erreur inv/INV-20261230-1151-ZUND-abcDEF123456/g/400123456 et S014323282 397398505TCJ_KD',200),__bg.tx('at foo (https://yobl098.github.io/Inventaire/?x=1#on=INV-20261230-AB-cle:4120:77)',200),__an.mask('box 400123456 cassée')]);
  assert.equal(r[0],'Erreur inv/… et # #');assert.equal(r[1],'at foo (app:4120:77)');assert.equal(r[2],'box # cassée');
});

test('clôture → résumé en ligne → lire.js → image ; bugs ; règles', {timeout:240000}, async t => {
  await wipe();const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const {page:p}=await app(t,{});await p.addInitScript(()=>{window.__oldUI=0;window.__oldEcart=0;window.__noKeep=0;window.__noAuto12=1});await p.reload();p.on('dialog',d=>d.accept());await p.waitForSelector('[data-lj]',{timeout:25000});await p.fill('#lv-nm','Said');await p.click('[data-lj]');await k(p,'plan');
  await mod(p,'ZZ-Z01',['400123401','400123402','014323282']);await mod(p,'ZZ-Z02',['400123404']);
  /* bug : 1 document, sans numéro ; le même n'est pas renvoyé ; une coupure réseau n'est pas un bug */
  await p.evaluate(()=>{setTimeout(()=>{throw new TypeError('x is undefined 400123401')},0)});await p.waitForFunction(()=>(__bg.get().vu||[]).length===1&&!(__bg.get().q||[]).length,null,{timeout:20000});
  await p.evaluate(()=>{__bg.add(Object.assign(new Error('Failed to fetch'),{code:'unavailable'}));Promise.reject(new Error('ResizeObserver loop'))});await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>(__bg.get().vu||[]).length),1);
  const bug=(await (await fetch(B+'/bug')).json()).documents;assert.equal(bug.length,1);const f=bug[0].fields;assert.match(f.m.stringValue,/^TypeError : x is undefined #$/);assert.match(f.w.stringValue,/^op /);assert.match(f.v.stringValue,/^v1[3-9]\./);assert.ok(!f.uid&&!/4001234|Said/.test(JSON.stringify(f)));
  /* règles : un opérateur ne peut ni écrire un résumé, ni ajouter un champ, ni effacer un bug */
  const ko=await p.evaluate(async()=>{const {F,db}=__on.fx(),no=async q=>{try{await q();return 0}catch(e){return e.code}},b={m:'a',s:'',v:'v',w:'',p:'',h:1,t:F.serverTimestamp()};return [await no(()=>F.setDoc(F.doc(db,'pub','an-X'),{a:1})),await no(()=>F.setDoc(F.doc(db,'bug','abcdefghijkl'),{...b,nom:'x'})),await no(()=>F.setDoc(F.doc(db,'bug','abcdefghijkl'),{...b,m:'a'.repeat(201)})),await no(()=>F.setDoc(F.doc(db,'bug','abcdefghijkl'),b)),await no(()=>F.setDoc(F.doc(db,'bug','abcdefghijkl'),b)),await no(()=>F.deleteDoc(F.doc(db,'bug','abcdefghijkl')))]});
  assert.deepEqual(ko,['permission-denied','permission-denied','permission-denied',0,'permission-denied','permission-denied']);
  /* clôture : le résumé part tout seul ; après une réouverture, il est remplacé */
  await adm.waitForFunction(()=>__on.S().adm.on);const id=await adm.evaluate(()=>__on.S().adm.on.id);await p.waitForTimeout(6000);await adm.evaluate(()=>document.getElementById('a-close').click());await adm.waitForFunction(id=>__an.st.ok===id&&!__an.q().length,id,{timeout:30000});
  const all=await (await fetch(B+'/pub')).text();for(const x of ['400123401','14323282',id])assert.ok(!all.includes(x),'absent : '+x);
  const L=JSON.parse(node(SC+'lire.js'));assert.equal(L.inventaires.length,1);assert.equal(L.inventaires[0].G,4);assert.ok(L.bugs.some(x=>/x is undefined/.test(x.m)));
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'an-'));node(SC+'lire.js','dernier','--dir',dir);const R=JSON.parse(node(SC+'rapport.js',dir+'/analyse.json'));
  assert.equal(R.G,4);assert.equal(R.faits,2);assert.equal(R.N,7);assert.equal(R.ops[0].nm,'Said');assert.ok(R.ops[0].s>0);assert.equal(R.phases.equipe!=null,true);assert.equal(R.modules.find(x=>x[0]==='ZZ-Z01')[2],3);assert.equal(R.tz,0-new Date().getTimezoneOffset());
  node(SC+'rapport.js',dir+'/analyse.json','--hist',dir+'/hist.json','--out',dir+'/r.png');assert.ok(fs.statSync(dir+'/r.png').size>20000);if(process.env.SHOT)fs.copyFileSync(dir+'/r.png',process.env.SHOT+'/v139_rapport.png');
  /* pas de réseau : gardé, puis envoyé */
  await adm.evaluate(id=>{Object.defineProperty(navigator,'onLine',{get:()=>window.__net!==0,configurable:true});window.__net=0;__an.add(id)},id);await adm.waitForTimeout(2500);assert.equal(await adm.evaluate(()=>__an.q().length),1);await adm.evaluate(()=>{window.__net=1;return __an.flush()});assert.equal(await adm.evaluate(()=>__an.q().length),0);
});

test('écran de fin de l’admin : « Analyse envoyée »', {timeout:120000}, async t => {
  assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[3-9]\./);
  await wipe();const {page:a,errors}=await app(t,{admin:true,v10:true,v102:true,v103:true,v13:true});a.on('dialog',d=>d.accept());await a.setViewportSize({width:390,height:664});const K=x=>a.waitForFunction(x=>__u13.k()===x,x,{timeout:20000}),C=x=>a.click(`#a13 [data-a13="${x}"]`);
  await a.click('#b-admin');await K('login');await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await K('prep');await a.click('#a13 [data-s="ZUND"]');await C('pub');await a.waitForSelector('#sh13 #by13');await a.fill('#by13','Younes');await a.click('#sh13 [data-a13="bys"]');await K('dep');
  const {page:p}=await app(t,{});await p.addInitScript(()=>{window.__oldUI=0;window.__oldEcart=0;window.__noKeep=0;window.__noAuto12=1});await p.reload();p.on('dialog',d=>d.accept());await p.waitForSelector('[data-lj]',{timeout:25000});await p.fill('#lv-nm','Said');await p.click('[data-lj]');
  await a.waitForSelector('#a13 [data-jok]',{timeout:20000});await a.click('#a13 [data-jok]');await a.waitForFunction(()=>!document.querySelector('#a13 [data-jok]'));await C('top');await K('dir');await k(p,'plan');await mod(p,'ZZ-Z01',['400123401']);await p.waitForTimeout(3000);
  await a.evaluate(()=>document.getElementById('a-close').click());await a.waitForFunction(()=>__on.S().adm.on&&__an.st.ok===__on.S().adm.on.id,null,{timeout:30000});await a.evaluate(()=>{const b=document.querySelector('#a13 [data-t="dir"]');if(b)b.click()});await K('fin');
  await a.waitForFunction(()=>/Analyse envoyée à Claude/.test((document.getElementById('an13')||{}).textContent),null,{timeout:10000});if(process.env.SHOT)await a.screenshot({path:process.env.SHOT+'/v139_fin.png'});assert.deepEqual(errors,[]);
});
