// v13.5 (Younes, 28 et 29/12/2026) : ① Fiabilité = un statut par shopstock (le plus faible de MII, RCSoft, SAP ; objectif 99 %), plus de PR20 / PR30 ;
// fichier missions de l'Excel V8.6 (colonnes SAP %, Net %, Qté +, Qté − dans la feuille Audit) ; ② classement : nom du compte, anciens noms reliés à un compte par l'admin.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');
const {emuUp,emuDown,app,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const OUT=path.join(__dirname,'out'),shot=async(p,n,s)=>{if(process.env.SHOT)await (s?p.locator(s):p).screenshot({path:`${process.env.SHOT}/v135_${n}.png`})};
const H=['Date','N° inventaire','Shopstock','Boxes','OK','Non déclaré','Transfert','Mauvais emplacement','Non booké','Introuvable','SAP %','Net %','Qté +','Qté -'],I18='INV-20261218-0731',I28='INV-20261228-0938-GLACAGE';
const A=[['2026-12-18',I18,'ABL',404,404,0,0,'','',0,100,0,0,0],['2026-12-18',I18,'Découpe',5663,5657,1,1,4,1,0,99.94,.02,45,-24],['2026-12-18',I18,'Glaçage',848,848,0,0,0,0,0,97.97,-2.03,0,-613],
  ['2026-12-18',I18,'AMS',2260,2257,0,0,2,1,0,97.03,2.97,1303,0],['2026-12-18',I18,'ZUND',133,126,0,0,0,7,0,99.56,.44,51,0],['2026-12-28',I28,'Glaçage',780,778,0,2,0,2,0,97.52,-2.48,0,-691]];
function mk(n,a){fs.mkdirSync(OUT,{recursive:true});const wb=XLSX.utils.book_new(),add=(k,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),k),p=path.join(OUT,n);
  add('Missions',[['N° Galia','Shopstock','Module','Action'],['014387151','Glaçage','GE2-E05','Transférer la boxe de PR10 à PR20 · Booker sur RCSoft : GE2-E05']]);add('Info',[['N° inventaire',I28]]);add('Audit',a);XLSX.writeFile(wb,p);return p}
const tx=(p,s)=>p.innerText(s).then(x=>x.replace(/\s+/g,' ').trim());
const load=async(p,f,re)=>{await p.evaluate(()=>window.__ck.page('mis'));await p.setInputFiles('#mi-file',[]);await p.setInputFiles('#mi-file',f);await p.waitForFunction(r=>new RegExp(r).test(document.getElementById('a-mis').innerText.replace(/\s+/g,' ')),re.source)};

test('pastille et cache v13.5', () => {
  assert.match(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),/id="ver">v1[3-9]\.\d+ · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[3-9]\.\d+/);
});

test('① fichier missions V8.6 → un statut par shopstock, cause, prochain comptage, détail, sauvegarde', {timeout:120000}, async (t) => {
  const adm=await adminLogin(t,{});await adm.setViewportSize({width:390,height:844});const errs=[];adm.on('pageerror',e=>errs.push(e.message));
  await adm.evaluate(()=>{window.__allPg=false;['inv_aud_v1','inv_fiab_v1','inv_syt'].forEach(k=>localStorage.removeItem(k))});
  await load(adm,mk('v135.xlsx',[H,...A]),/Fiabilité du 28\/12 enregistrée Glaçage 97,0 % \(objectif atteint\)/);assert.equal(await adm.locator('#mi-old').count(),0);
  await adm.click('#mi-fi');await adm.waitForSelector('#au-box .aur',{state:'visible'});
  assert.deepEqual(await adm.$$eval('[data-aus]',b=>b.map(x=>x.dataset.aus)),['ZUND','AMS','Glaçage','Découpe','ABL'],'le moins bon en haut');
  const R={};for(const s of ['ZUND','AMS','Glaçage','Découpe','ABL'])R[s]=await tx(adm,`[data-aus="${s}"]`);
  assert.equal(R.ZUND,'ZUND 18/12 · 133 boxes · 2× / semaine 94,3 % à cause de RCSoft MII 100 % RCSoft 94,7 % SAP 99,6 %');assert.match(R.AMS,/96,9 % à cause de SAP MII [\d,]+ % RCSoft [\d,]+ % SAP 97,0 %$/);assert.match(R['Glaçage'],/28\/12 · 780 boxes · 1× \/ semaine 97,0 % objectif atteint MII 99,7 % RCSoft 99,7 % SAP 97,5 %$/);
  assert.match(R['Découpe'],/99,8 % objectif atteint MII 99,9 % RCSoft 99,9 % SAP 99,9 %$/);assert.match(R.ABL,/100 % objectif atteint MII 100 % RCSoft — SAP 100 %$/);
  assert.doesNotMatch(await adm.innerText('#a-fiab'),/PR20|PR30|Total/);assert.equal(await adm.locator('#au-old').count(),0);
  // prochain comptage : trié par date, 3 jours (< 97 %) ou 7 jours (v14.6)
  assert.deepEqual(await adm.$$eval('#au-nx [data-nx]',b=>b.map(x=>x.dataset.nx)),['ZUND','AMS','Découpe','ABL','Glaçage']);assert.match(await tx(adm,'[data-nx="ABL"]'),/1× \/ semaine/);assert.match(await tx(adm,'[data-nx="Glaçage"]'),/1× \/ semaine/);
  await adm.evaluate(()=>scrollTo(0,0));await shot(adm,'fiab');
  await adm.click('[data-aus="Glaçage"]');const d=await tx(adm,'.aud');assert.match(d,/MII · 99,7 % 2 boxes NOK Non déclarées 0 Mauvais magasin 2 Introuvables 0 RCSoft · 99,7 % 2 boxes NOK Non bookées 2 Adresses erronées 0 Introuvables 0 SAP · 97,5 % 691 pièces d'écart Pièces en manque −691 Pièces en surplus 0/);
  assert.equal(await adm.locator('[data-auc="st"] svg').count(),1);assert.equal(await adm.locator('[data-auc="sp"] svg').count(),1);await adm.evaluate(()=>document.querySelector('[data-aus="Glaçage"]').scrollIntoView({block:'start'}));await shot(adm,'detail');
  assert.equal(await adm.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'pas de débordement');
  // un ancien fichier (sans SAP) n'efface pas SAP
  await load(adm,mk('v135b.xlsx',[H.slice(0,10),...A.map(r=>r.slice(0,10))]),/Fiabilité du 28\/12/);assert.equal(await adm.locator('#mi-old').count(),0,'SAP déjà connu');await adm.evaluate(()=>window.__ck.page('fiab'));assert.equal(await tx(adm,'[data-aus="ZUND"]'),R.ZUND);
  // sauvegarde → restauration identique
  const p=await downloadTo(adm,'#fi-xls','fiab135.xlsx'),X=readXlsx(p);assert.equal(X.Audit.length,7);assert.equal(X.Audit[0].length,16);assert.ok(!X['Fiabilité']);const b4=await adm.evaluate(()=>window.__aud.get());
  await adm.evaluate(()=>{localStorage.removeItem('inv_aud_v1');window.__aud.draw()});await adm.setInputFiles('#fi-in',p);await adm.waitForFunction(()=>window.__aud.get().length===6);assert.deepEqual(await adm.evaluate(()=>window.__aud.get()),b4);assert.deepEqual(errs,[]);
});

test('① règles du statut : cause, arrondi jamais vers un niveau pas atteint, SAP manquant', async (t) => {
  const {page}=await app(t);const r=await page.evaluate(()=>{const X=window.__aud,x=o=>({g:1000,ok:1000,nd:0,tr:0,me:0,nb:0,nf:0,...o}),s=o=>{const z=X.st(x(o));return [+z.s.toFixed(2),z.t,z.lv.k]};
    return {mii:s({ok:980,nd:15,tr:5,sp:99.5}),rc:s({ok:980,nb:10,nd:10,sp:99.5}),sap:s({sp:88}),ok:s({sp:99}),pres:s({sp:98.96}),sans:s({}),sans2:s({ok:950,me:50}),f:[98.96,99,99.96,100,89.97,97.52,96.97].map(X.f1),
      neg:X.rows([['Date','N° inventaire','Shopstock','Boxes','OK','Non déclaré','Transfert','Mauvais emplacement','Non booké','Introuvable','SAP %','Net %','Qté +','Qté −'],['2026-12-28','I','AMS',10,10,0,0,0,0,0,'97,5','-2,5',0,-30],['2026-12-28','J','AMS',10,10,0,0,0,0,0,'','','',''],['2026-12-28','K','AMS',10,10,0,0,0,0,0,140,0,0,0]])}});
  assert.deepEqual(r.mii,[97.51,'objectif atteint','g']);assert.deepEqual(r.rc,[97.52,'objectif atteint','g']);assert.deepEqual(r.sap,[88,'à cause de SAP','r']);assert.deepEqual(r.ok,[99,'objectif atteint','g']);assert.deepEqual(r.pres,[98.96,'objectif atteint','g']);
  assert.deepEqual(r.sans,[100,'SAP manquant','g']);assert.deepEqual(r.sans2,[95,'à cause de RCSoft, sans SAP','o']);assert.deepEqual(r.f,['98,9','99,0','99,9','100','89,9','97,5','96,9']);
  assert.deepEqual(r.neg.map(x=>[x.sp,x.sn,x.sq,x.sm]),[[97.5,-2.5,0,-30],[null,null,null,null],[null,null,null,null]].map(a=>a.map(v=>v??undefined)),'vide ou faux = pas comparé');
});

const DJ=864e5,NOW=Date.now(),hi=(t0,ops)=>({done:5,g:ops.reduce((a,o)=>a+o.g,0),du:3600e3,t0,ct:t0,sh:'AMS',ops:ops.map(o=>({op:o.nm,nm:o.nm,m:3,g:o.g,ec:0,d:o.s*o.g*1000}))});
test('② classement : nom du compte ; ancien nom relié une fois ; « pas de compte » ; même nom chez l\'opérateur', {timeout:120000}, async (t) => {
  const adm=await adminLogin(t,{});await adm.evaluate(()=>{window.__rkMin=1});/* v13.6 : ces données ont 1 à 3 inventaires par personne, minimum remis à 1 */await adm.setViewportSize({width:390,height:844});adm.on('dialog',d=>d.accept());
  await adm.evaluate(async()=>{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','ops'),{L:[{n:'AIT LAAZIZI Omar',h:'x',l:4},{n:'BENALI Said',h:'y',l:4},{n:'laazizi',h:'z',l:5}],t:1});for(const k of ['noms','rank'])await F.deleteDoc(F.doc(db,'pub',k)).catch(()=>{})});
  const H1=[hi(NOW-DJ,[{nm:'BENALI Said',g:200,s:5},{nm:'laazizi',g:200,s:4.5},{nm:'Said',g:300,s:6},{nm:'Paul',g:150,s:7}])];
  const run=()=>adm.evaluate(async H=>{window.__ck.page('rnk');window.__rk.HIST=H;await window.__rk.rkShow();return window.__RK.L.map(o=>o.n)},H1);
  assert.deepEqual(await run(),['laazizi','BENALI Said','Said','Paul'],'nom du compte, écrit comme dans le compte');
  // anciens noms : 1 seul compte ressemble → proposé
  assert.match(await tx(adm,'.rksq'),/2 noms sans compte/);assert.equal(await adm.inputValue('[data-rka="said"]'),'BENALI Said');assert.equal(await adm.inputValue('[data-rka="paul"]'),'');await shot(adm,'noms','#a-rnk');
  await adm.click('[data-rkb="paul"]');assert.equal(await adm.locator('[data-rka="paul"]').count(),1,'rien choisi = rien ne change');
  await adm.click('[data-rkb="said"]');await adm.waitForFunction(()=>!document.querySelector('[data-rka="said"]'));
  const L=await adm.evaluate(()=>window.__RK.L.map(o=>[o.n,o.g,o.s]));assert.deepEqual(L.map(x=>x[0]),['laazizi','BENALI Said','Paul']);assert.deepEqual(L[1],['BENALI Said',500,5.6],'inventaires réunis');
  await adm.selectOption('[data-rka="paul"]','-');await adm.click('[data-rkb="paul"]');await adm.waitForFunction(()=>!document.querySelector('[data-rka]'));assert.match(await tx(adm,'.rksim'),/Said → BENALI Said.*Sans compte : Paul/);
  // l'opérateur voit les mêmes noms, et sa place
  const {page:o}=await app(t);await o.evaluate(()=>window.__rk.me('BENALI Said'));await o.evaluate(()=>window.__rk.rkLoad());await o.waitForFunction(()=>window.__rk.RKO&&window.__rk.RKO.L);
  assert.deepEqual(await o.evaluate(()=>window.__rk.RKO.L.map(x=>x.n)),['laazizi','BENALI Said','Paul']);
  // séparer, puis sans aucun compte : comme avant
  await adm.click('[data-nmu="said"]');await adm.waitForFunction(()=>document.querySelector('[data-rka="said"]'));
  await adm.evaluate(async()=>{const {F,db}=__on.fx();await F.deleteDoc(F.doc(db,'pub','ops'));await window.__v111.accLoad()});assert.deepEqual(await run(),['Rachid','Benali Said','Said','Paul']);assert.equal(await adm.locator('[data-rka]').count(),0);
});
