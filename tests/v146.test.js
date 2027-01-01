// v14.6 (Younes, 01/01/2027) : 1 KPI par système (MII, RCSoft en boxes, SAP en pièces), KPI global = les 3 multipliés ; objectif 99 % par système, 97 % global ; Excel V9.6
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');const {emuUp,emuDown,app,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const V={v10:true,v102:true,v103:true,v13:true},K=(p,x)=>p.waitForFunction(x=>__u13.k()===x,x,{timeout:25000}),shot=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(400);await p.screenshot({path:`${process.env.SHOT}/v146_${n}.png`})}};
const H=['Date','N° inventaire','Shopstock','Boxes','OK','Non déclaré','Transfert','Mauvais emplacement','Non booké','Introuvable','SAP %','Net %','Qté +','Qté −','NOK MII','NOK RCSoft'];
const A=[['2026-12-18','I18','Glaçage',848,848,0,0,0,0,0,97.97,-2.03,0,-613,0,0],['2026-12-29','I29','ZUND',165,154,1,1,0,9,1,84.14,-13.46,168,-2052,3,10],['2026-12-30','I30','ABL',286,286,0,0,'','',0,97.95,-2.05,0,-600,0,''],['2026-12-31','I31','Glaçage',766,733,0,3,0,31,0,97.29,-2.71,0,-736,3,31]];
test('pastille et cache v14.6',()=>{assert.match(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),/id="ver">v1[4-9]\.\d+ · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[4-9]\.\d+/)});
test('calcul : KPI par système, global, ABL hors RCSoft, ancien fichier sans NOK, seuils 90 / 97',async t=>{const {page}=await app(t);
  const r=await page.evaluate(([H,A])=>{const X=window.__aud,L=X.rows([H,...A]),f=x=>{const z=X.st(x);return [+z.mi.toFixed(1),z.rc==null?null:+z.rc.toFixed(1),z.sp==null?null:+z.sp.toFixed(1),+z.s.toFixed(1),z.lv.k,z.c]},b={g:1000,ok:1000,nd:0,tr:0,me:0,nb:0,nf:0};
    return {L:L.map(f),old:X.rows([H.slice(0,14),...A.map(r=>r.slice(0,14))]).map(f),faux:X.rows([H,['2026-12-31','J','AMS',10,9,1,0,0,0,0,99,0,0,0,11,'x']]).map(x=>[x.nm,x.nr]),
      nf:f({...b,ok:990,nf:10}),deux:f({...b,ok:990,nd:10,tr:5,nm:10,nr:0}),lv:[89.99,90,96.99,97].map(sp=>X.st({...b,sp}).lv.k)}},[H,A]);
  assert.deepEqual(r.L,[[100,100,98,98,'g','SAP'],[98.2,93.9,84.1,77.6,'r','SAP'],[100,null,98,98,'g','SAP'],[99.6,96,97.3,93,'o','RCSoft']]);
  assert.deepEqual(r.old,r.L,'mêmes KPI avec un fichier d\'avant la V9.6');assert.deepEqual(r.faux,[[undefined,undefined]].map(a=>a.map(v=>v??undefined)));
  assert.deepEqual(r.nf.slice(0,4),[99,99,null,98],'introuvable : compte dans MII et dans RCSoft');assert.equal(r.deux[0],99,'une box avec 2 défauts MII compte une fois');assert.deepEqual(r.lv,['r','o','o','g'])});
test('page Fiabilité : le plus faible en haut, 3 KPI, détail, sauvegarde, pas de débordement',{timeout:120000},async t=>{
  const {page:a,errors}=await app(t,{admin:true,...V});a.on('dialog',d=>d.accept());await a.setViewportSize({width:390,height:844});await a.click('#b-admin');await K(a,'login');await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await K(a,'prep');
  await a.evaluate(()=>['inv_aud_v1','inv_fiab_v1','inv_syt'].forEach(k=>localStorage.removeItem(k)));
  const wb=XLSX.utils.book_new(),f=path.join(os.tmpdir(),'v146.xlsx');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([H,...A]),'Audit');XLSX.writeFile(wb,f);
  await a.evaluate(()=>__u13.go('pg','fiab'));await a.setInputFiles('#fi-in',f);await a.waitForFunction(()=>__aud.get().length===4);await a.waitForSelector('#au-box .aur',{state:'visible'});
  assert.deepEqual(await a.$$eval('[data-aus]',b=>b.map(x=>x.dataset.aus)),['ZUND','Glaçage','ABL']);const tx=s=>a.innerText(s).then(x=>x.replace(/\s+/g,' ').trim());
  assert.equal(await tx('[data-aus="Glaçage"]'),'Glaçage 31/12 · 766 boxes · 2× / semaine 93,0 % à cause de RCSoft MII 99,6 % RCSoft 95,9 % SAP 97,2 %'.replace('95,9','96,0').replace('97,2','97,3'));
  assert.match(await tx('[data-aus="ABL"]'),/RCSoft — SAP 9/);assert.match(await tx('#a-fiab'),/99 % par système, 97 % global/);await shot(a,'page');
  await a.click('[data-aus="ZUND"]');assert.match(await tx('.aud'),/MII · 98,2 % 3 boxes NOK Non déclarées 1 Mauvais magasin 1 Introuvables 1 RCSoft · 93,9 % 10 boxes NOK Non bookées 9 Adresses erronées 0 Introuvables 1 SAP · 84,1 % 2.220 pièces d'écart Pièces en manque −2.052 Pièces en surplus \+168/);
  await a.click('[data-aus="Glaçage"]');assert.equal(await a.locator('[data-auc] svg').count(),4);await shot(a,'detail');
  for(const w of [360,390])assert.equal(await (async()=>{await a.setViewportSize({width:w,height:844});return a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.aur *')].every(e=>e.scrollWidth<=e.clientWidth+1||getComputedStyle(e).display==='inline'))})(),true,`largeur ${w}`);
  const b4=await a.evaluate(()=>__aud.get()),p=await downloadTo(a,'#fi-xls','f146.xlsx'),X=readXlsx(p);assert.deepEqual(X.Audit[0].slice(-2),['NOK MII','NOK RCSoft']);await a.evaluate(()=>localStorage.removeItem('inv_aud_v1'));await a.setInputFiles('#fi-in',p);await a.waitForFunction(()=>__aud.get().length===4);assert.deepEqual(await a.evaluate(()=>__aud.get()),b4);assert.deepEqual(errors||[],[])});
