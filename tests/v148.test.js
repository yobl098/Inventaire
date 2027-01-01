// v14.8 (Younes, 01/01/2027) : l'admin s'ouvre sur l'Accueil : le direct, 2 raccourcis (Nouvel inventaire, Classement) et la fiabilité par shopstock
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {emuUp,emuDown,app,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const V={v10:true,v102:true,v103:true,v13:true,v148:true};
const K=(p,k)=>p.waitForFunction(k=>window.__u13&&__u13.k()===k,k,{timeout:25000}),C=(p,a,r='#a13')=>p.click(`${r} [data-a13="${a}"]`),T=(p,t)=>p.click(`#a13 .tb13 [data-t="${t}"]`);
const sees=(p,re)=>p.waitForFunction(r=>new RegExp(r).test(document.querySelector('#a13').innerText.replace(/\s+/g,' ')),re.source,{timeout:25000});
const shot=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(400);await p.screenshot({path:`${process.env.SHOT}/v148_${n}.png`})}};
const wide=async(p,n)=>{for(const w of [360,390]){await p.setViewportSize({width:w,height:780});assert.deepEqual(await p.evaluate(()=>[document.documentElement.scrollWidth<=innerWidth,[...document.querySelectorAll('.ho13 b,.ho13 small,.ho13 strong,.ho13 .k i,.ho13 .sc13 button')].filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent)]),[true,[]],n+' '+w);}
  assert.equal(await p.evaluate(()=>(document.querySelector('#a13').innerText.match(/\p{Extended_Pictographic}/gu)||[]).join('')),'','sans emoji')};
const A=[{d:'2026-12-29',no:'I29',sh:'ZUND',g:165,ok:154,nd:1,tr:1,me:0,nb:9,nf:1,nm:3,nr:10,sp:84.1432},{d:'2026-12-29',no:'I29',sh:'AMS',g:1572,ok:1545,nd:0,tr:1,me:10,nb:16,nf:0,nm:1,nr:26,sp:97.54},{d:'2026-12-30',no:'I30A',sh:'ABL',g:286,ok:286,nd:0,tr:0,me:null,nb:null,nf:0,nm:0,sp:97.9452},{d:'2026-12-30',no:'I30D',sh:'Découpe',g:5213,ok:5198,nd:0,tr:1,me:3,nb:12,nf:0,nm:1,nr:15,sp:99.71},{d:'2026-12-31',no:'I31',sh:'Glaçage',g:766,ok:733,nd:0,tr:3,me:0,nb:31,nf:0,nm:3,nr:31,sp:97.293}];
async function admin(t,aud){const {page:a,errors}=await app(t,{admin:true,...V});a.on('dialog',d=>d.accept());await a.setViewportSize({width:390,height:780});await a.evaluate(A=>A?localStorage.setItem('inv_aud_v1',JSON.stringify(A)):0,aud);await a.click('#b-admin');await K(a,'login');await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await K(a,'acc');a.err=errors;return a}
test('pastille et cache v14.8',()=>{assert.match(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),/id="ver">v1[4-9]\.\d+ · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[4-9]\.\d+/)});
test('accueil : sans inventaire, raccourcis, fiabilité, puis prêt, direct, 2e appareil, clôture',{timeout:200000},async t=>{
  await wipe();const a=await admin(t,A);await sees(a,/Aucun inventaire en cours Dernier : Glaçage, 31\/12/);
  assert.deepEqual(await a.$$eval('.fa13 b',b=>b.map(x=>x.textContent)),['ZUND','Glaçage','AMS','ABL','Découpe']);assert.match((await a.innerText('.fa13 >> nth=1')).replace(/\s+/g,' '),/Glaçage 31\/12 · 2× \/ semaine MII 99,6 RCSoft 96,0 SAP 97,3 93,0 %/);assert.match((await a.innerText('.fa13 >> nth=3')).replace(/\s+/g,' '),/RCSoft — SAP 97,9 97,9 %/);
  assert.deepEqual(await a.$$eval('.tb13 button',b=>b.map(x=>[x.dataset.t,x.disabled])),[['acc',false],['dir',true],['eq',true],['map',true],['plus',false]]);await wide(a,'repos');await shot(a,'repos');
  /* un shopstock → sa fiche ouverte ; retour ; classement ; retour ; Plus */
  await a.click('[data-s="Glaçage"]');await K(a,'pg');await a.waitForSelector('#au-box .aud',{state:'visible'});assert.equal(await a.getAttribute('[data-aus="Glaçage"]','aria-expanded'),'true');await C(a,'back');await K(a,'acc');
  await a.click('.sc13 [data-p="rnk"]');await K(a,'pg');await sees(a,/Classement/);await C(a,'back');await K(a,'acc');await T(a,'plus');await K(a,'plus');await T(a,'acc');await K(a,'acc');
  /* nouvel inventaire : préparer, revenir, publier */
  await C(a,'nou');await K(a,'prep');await C(a,'acc');await K(a,'acc');await C(a,'nou');await a.click('#a13 [data-s="ZUND"]');await C(a,'pub');await a.fill('#by13','Younes');await C(a,'bys','#sh13');await K(a,'dep');
  const link=await a.getAttribute('#a-list [data-op="Libre (tous)"]','data-link');await a.click('#a13 .qs13[data-t="acc"]');await K(a,'acc');await sees(a,/Prêt à partir · ZUND .*0 personne prête 7 modules Donner le top départ/);
  const {page:o}=await app(t,{hash:link.slice(link.indexOf('#'))});await o.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));await o.fill('#op','Said');await o.click('#b-start');
  await sees(a,/Said demande à entrer/);await wide(a,'pret');await shot(a,'pret');await a.click('.lv13');await K(a,'dep');await a.click('#a13 [data-jok]');await a.waitForFunction(()=>!document.querySelector('#a13 [data-jok]'));await C(a,'top');
  await o.waitForFunction(()=>!document.getElementById('pick').classList.contains('hide')&&__on.S().sess,null,{timeout:20000});
  const id=await a.evaluate(()=>__on.S().adm.on.id);
  await o.evaluate(async id=>{const {F,db,auth}=__on.fx(),u=auth.currentUser.uid,D=m=>F.doc(db,'inv',id,'m',m),n=Date.now(),b={op:'Libre (tous)',nm:'Said',uid:u,pre:5};for(let i=1;i<5;i++){const t0=new Date(n-60e3*(6-i));await F.setDoc(D('ZZ-Z0'+i),{...b,st:'encours',t0});await F.updateDoc(D('ZZ-Z0'+i),{...b,st:'ok',n:5,t0,t1:new Date(+t0+50e3)})}await F.setDoc(D('ZZ-Z05'),{...b,st:'encours',t0:new Date(n-20e3)})},id);
  await K(a,'dir');await T(a,'acc');await K(a,'acc');await sees(a,/En direct · ZUND .*57 % 4 \/ 7 modules validés 1 personne \d\d:\d\d fin prévue/);assert.equal(await a.locator('.sc13 .y').count(),0,'un inventaire tourne : bouton blanc');await wide(a,'direct');await shot(a,'direct');
  await a.click('.lv13');await K(a,'dir');
  /* rechargement : toujours l'accueil, avec le direct ; une alerte prend tout l'écran, même ici */
  await a.reload();await a.click('#b-admin');await K(a,'acc');await sees(a,/En direct · ZUND/);
  await o.evaluate(async id=>{const {F,db}=__on.fx();await F.updateDoc(F.doc(db,'inv',id,'m','ZZ-Z05'),{help:{k:'nogalia',t:Date.now()}})},id);await K(a,'al');await a.click('#a13 [data-hok]');await K(a,'acc');
  /* 2e appareil admin : l'inventaire est proposé, « Ouvrir » mène au direct ; l'onglet Accueil reste */
  const b=await admin(t);await sees(b,/ZUND Créé par Younes à \d\d:\d\d Ouvrir/);await sees(b,/Pas encore de résultat/);assert.equal(await b.locator('.sc13 .y').count(),0,'un seul bouton jaune : Ouvrir');await wide(b,'autre');await shot(b,'autre');await b.click('.lo13[data-opo]');await K(b,'dir');await T(b,'acc');await sees(b,/En direct · ZUND/);
  /* clôture : l'accueil le dit ; un nouvel inventaire se prépare sans question */
  await a.evaluate(()=>document.getElementById('a-close').click());await a.waitForFunction(()=>__v109.get().INVD&&__v109.get().INVD.open===false,null,{timeout:20000});await K(a,'fin');await a.waitForTimeout(1000);await a.evaluate(()=>__u13.go('acc'));await sees(a,/Aucun inventaire en cours Dernier : ZUND, \d\d\/\d\d à \d\d:\d\d/);await C(a,'nou');await K(a,'prep');
  assert.deepEqual(a.err,[]);assert.deepEqual(b.err,[]);assert.equal(await a.evaluate(()=>window.__e13?String(__e13.stack):''),'')});
