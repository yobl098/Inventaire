// v11.4 (Younes, 23/12/2026) : le fichier missions de l'Excel V8.2 contient aussi l'audit : 📈 Fiabilité remplie sans rien taper, par shopstock
// (boxes OK, non déclaré, transfert, mauvais emplacement, non booké) avec la courbe de chaque KPI ; PR20 / PR30 vs SAP remplis aussi.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');
const {emuUp,emuDown,app,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const OUT=path.join(__dirname,'out'),shot=async(p,n)=>{if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/v114_${n}.png`,fullPage:true})};
const HA=['Date','N° inventaire','Shopstock','Boxes','OK','Non déclaré','Transfert','Mauvais emplacement','Non booké','Introuvable'],HF=['Date','SL','Fiabilité %','Écart net %','Qté +','Qté −'];
const I12='INV-20261212-1124',I18='INV-20261218-0731';
const A18=[['18/12/2026',I18,'ABL',404,404,0,0,'','',0],['18/12/2026',I18,'Découpe',5663,5657,1,1,4,1,0],['18/12/2026',I18,'Glaçage',848,848,0,0,0,0,0],['18/12/2026',I18,'AMS',2260,2257,0,0,2,1,0],['18/12/2026',I18,'ZUND',133,126,0,0,0,7,0]];
const A12=[['12/12/2026',I12,'ABL',400,398,2,0,'','',0],['12/12/2026',I12,'Découpe',4600,4500,20,30,40,20,2],['12/12/2026',I12,'Glaçage',800,790,5,0,5,0,0],['12/12/2026',I12,'AMS',1900,1880,0,10,5,5,0],['12/12/2026',I12,'ZUND',110,108,0,0,0,2,0]];
const F=[['12/12/2026','PR20',93.54,-2,100,-300],['18/12/2026','PR20',99.64,-0.31,45,-637],['18/12/2026','PR30',97.56,2.44,1354,0]];
const M=[['012463257','Découpe','CC2-C01','Déclarer le HU dans MES'],['400111222','ZUND','ZZ-Z01','Booker au module ZZ-Z01']];
function mk(name,{m=M,a=null,f=null}={}){fs.mkdirSync(OUT,{recursive:true});const wb=XLSX.utils.book_new(),p=path.join(OUT,name),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),n);
  add('Missions',[['N° Galia','Shopstock','Module','Action'],...m]);add('Info',[['N° inventaire',I18]]);if(a)add('Audit',[HA,...a]);if(f)add('Fiabilité',[HF,...f]);XLSX.writeFile(wb,p);return p}
const load=async(adm,file,re)=>{await adm.evaluate(()=>window.__ck.page('mis'));await adm.setInputFiles('#mi-file',[]);await adm.setInputFiles('#mi-file',file);await adm.waitForFunction(r=>new RegExp(r).test(document.getElementById('a-mis').innerText),re.source)};
const clean=adm=>adm.evaluate(()=>{['inv_aud_v1','inv_fiab_v1','inv_syt'].forEach(k=>localStorage.removeItem(k));window.__fiab.draw()});

test('pastille, cache, page admin seulement', () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  assert.match(h,/id="ver">v1[1-9]\.\d+ · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[1-9]\.\d+/);
  assert.doesNotMatch(h,/gardés sur ce téléphone seulement \(rien dans Firebase\)/,'texte faux depuis la v11.1');
});

test('lecture de la feuille Audit : lignes fausses ignorées, total seulement si les 5 stocks y sont', async (t) => {
  const {page}=await app(t);const r=await page.evaluate(([H,A])=>{const X=window.__aud,ok=X.rows([H,...A]);
    return {ok,bad:X.rows([H,['18/12/2026','I','ABL',10,12,0,0,'','',0],['x','I','ABL',10,9,1,0,'','',0],['18/12/2026','','ABL',10,9,1,0,'','',0],['18/12/2026','I','Autre',10,9,1,0,'','',0],['18/12/2026','I','ZUND',10,9,'a',0,0,0,0],['18/12/2026','I','ZUND',0,0,0,0,0,0,0]]),
      none:X.rows([['a','b'],[1,2]]),vide:X.rows([]),part:X.tot(ok.slice(0,3)).length,tot:X.tot(ok),serial:X.rows([H,[46374,'I','ZUND',10,9,1,0,0,0,0]])}},[HA,A18]);
  assert.equal(r.serial[0].d,'2026-12-18','date Excel en nombre');
  const fo=await page.evaluate(()=>{const R=window.__fiab,H=['Date','SL','F','N','+','-'];R.restore([H,['2026-12-12','PR20',93.54,'','','']]);const a=R.get()[0];R.add({d:'2026-12-12',sl:'PR20',f:93.5,n:-2,p:10,m:20});const n=R.restore([H,['2026-12-12','PR20',93.54,'','','']]);return [a.fo,n,R.get().length,R.get()[0].p]});
  assert.deepEqual(fo,[1,0,1,10],'fiabilité seule : jamais à la place d\'un résultat complet');
  assert.equal(r.ok.length,5);assert.deepEqual(r.ok[0],{d:'2026-12-18',no:I18,sh:'ABL',g:404,ok:404,nd:0,tr:0,me:null,nb:null,nf:0});
  assert.deepEqual([r.bad,r.none,r.vide,r.part],[[],[],[],0]);assert.deepEqual(r.tot,[{d:'2026-12-18',no:I18,sh:'Total',g:9308,ok:9292,nd:1,tr:1,me:6,nb:9,nf:0}]);
});

test('fichier missions → fiabilité remplie, tableau, courbes, même fichier 2 fois, sans mission, sauvegarde', {timeout:120000}, async (t) => {
  const adm=await adminLogin(t,{});await adm.setViewportSize({width:390,height:844});await adm.evaluate(()=>{window.__allPg=false;window.__ck.page('mis')});await clean(adm);
  const errs=[];adm.on('pageerror',e=>errs.push(e.message));
  // ancien fichier (V8.1) : missions seulement, rien d'autre ne change
  await load(adm,mk('a0.xlsx'),/2 missions/);assert.equal(await adm.locator('.miau:not(.no)').count(),0);assert.equal((await adm.evaluate(()=>window.__aud.get())).length,0);
  // V8.2 : 1er inventaire
  await load(adm,mk('a1.xlsx',{a:A18,f:F.slice(1)}),/Fiabilité du 18\/12 enregistrée/);assert.match(await adm.innerText('.miau'),/5 shopstocks · PR20 \/ PR30 comparés à SAP/);assert.match(await adm.innerText('#mi-new'),/2 missions/);await shot(adm,'mis');
  await adm.click('#mi-fi');await adm.waitForSelector('#au-box .aur',{state:'visible'});
  const row=s=>adm.innerText(`[data-aus="${s}"]`).then(x=>x.replace(/\s+/g,' '));
  assert.deepEqual(await adm.$$eval('[data-aus]',b=>b.map(x=>x.dataset.aus)),['ZUND','AMS','Découpe','ABL','Glaçage','Total'],'le moins bon en haut');
  assert.match(await row('ZUND'),/133 boxes 94,7 % 0 0 0 5,26 % 7/);assert.match(await row('Découpe'),/99,9 % 0,02 % 1 0,02 % 1 0,07 % 4 0,02 % 1/);
  assert.match(await row('ABL'),/404 boxes 100 % 0 0 hors RCSoft hors RCSoft/);assert.match(await row('Total'),/9308 boxes 99,8 %/);
  await adm.click('[data-aus="ZUND"]');assert.match(await adm.innerText('.aud'),/1er résultat/);assert.match(await adm.textContent('#fi-cards [data-fsl="PR20"]'),/99,6/);
  // tout l'historique : 2 inventaires, l'ancien lu après le nouveau
  await load(adm,mk('a2.xlsx',{a:[...A18,...A12],f:F}),/Fiabilité du 18\/12/);await adm.click('#mi-fi');
  assert.equal((await adm.evaluate(()=>window.__aud.get())).length,10,'remplacé, jamais doublé');assert.equal((await adm.evaluate(()=>window.__fiab.get())).length,3);
  assert.match(await row('ZUND'),/94,7 % ▼ 3,4/);assert.match(await row('Découpe'),/99,9 % ▲ 2,1/);assert.match(await row('Découpe'),/0,02 % 1 ▼/);
  assert.equal(await adm.$eval('[data-aus="Découpe"] small .up:last-child',e=>e.textContent),'▲');
  if(!await adm.locator('.aud').count())await adm.click('[data-aus="ZUND"]');
  assert.match(await adm.$eval('[data-auc="nb"]',e=>e.innerText),/▲ 3,44 pt depuis 12\/12/);assert.equal(await adm.$eval('[data-auc="nb"] b:last-child',e=>e.className),'dn','un défaut qui monte = rouge');
  assert.match(await adm.$eval('[data-auc="nd"]',e=>e.innerText),/0 % aux 2 inventaires/);await shot(adm,'zund');
  await adm.click('[data-aus="Découpe"]');assert.equal(await adm.locator('.aud').count(),1);assert.equal(await adm.$eval('[data-auc="nd"] b:last-child',e=>e.className),'up','un défaut qui baisse = vert');assert.equal(await adm.locator('[data-auc="nf"]').count(),1);await shot(adm,'dec');
  await adm.click('[data-aus="Total"]');assert.equal(await adm.locator('.auc').count(),6);await adm.click('[data-aus="ABL"]');assert.match(await adm.innerText('.aud'),/Non booké RCSoft\s*hors RCSoft/);
  assert.equal(await adm.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'pas de débordement');
  // rien à corriger : le fichier sert quand même à la fiabilité
  await load(adm,mk('a3.xlsx',{m:[],a:A18}),/Aucun HU à corriger : rien à envoyer/);assert.match(await adm.innerText('.miau'),/pas comparés à SAP ce jour-là/);assert.equal(await adm.locator('#mi-send').count(),0);
  await load(adm,mk('a4.xlsx',{m:[]}),/Aucune anomalie à corriger/);assert.match(await adm.innerText('.miau'),/ne contient pas la fiabilité/);/* v13.2 : message clair */
  // sauvegarde puis restauration
  await adm.evaluate(()=>window.__ck.page('fiab'));const p=await downloadTo(adm,'#fi-xls','fiab.xlsx'),X=readXlsx(p);assert.equal(X.Audit.length,11);assert.equal(X['Fiabilité'].length,4);
  const b4=await adm.evaluate(()=>window.__aud.get());await clean(adm);await adm.setInputFiles('#fi-in',p);await adm.waitForFunction(()=>window.__aud.get().length===10);assert.deepEqual(await adm.evaluate(()=>window.__aud.get()),b4);assert.equal((await adm.evaluate(()=>window.__fiab.get())).length,3);
  assert.deepEqual(errs,[]);
});

test('synchro : un 2e appareil admin reçoit les courbes, un opérateur ne peut pas les lire', {timeout:120000}, async (t) => {
  const a=await adminLogin(t,{});await clean(a);await load(a,mk('s1.xlsx',{a:[...A12,...A18],f:F}),/enregistrée/);await a.evaluate(()=>window.__v111.sync());
  const b=await adminLogin(t,{});await clean(b);await b.evaluate(()=>window.__v111.sync());assert.equal((await b.evaluate(()=>window.__aud.get())).length,10);
  const {page:o}=await app(t,{v10:true});assert.equal(await o.evaluate(()=>window.__aud.get().length),0);
  const v=await a.evaluate(async()=>{const {F,db}=__on.fx();return JSON.stringify((await F.getDoc(F.doc(db,'adm','cfg'))).data().k.inv_aud_v1)});assert.ok(!/PN|F67|\d{9}/.test(v.replace(/"t":\d+/,'')),'ni PN ni N° Galia');
});
