// v10.4 : ① 👷 vitesse moyenne de l'équipe (Σ temps actif de chacun dans ses modules ÷ Σ Galia) = indicateur principal, objectif 5 s ;
// 👥 cadence magasin gardée en petit ; ② 🩺 Diagnostic automatique (page ☰ Analyse, ouvert tout seul à la clôture, image à partager).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const H=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const txt=(p,sel,re)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:20000});

test('pastille, cache, objectif 5 s, libellés', () => {
  assert.match(H,/<span class="ver" id="ver">v1[0-9]\.\d+ · \d\d\/\d\d\/20\d\d<\/span>/);
  assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[0-9]\.\d+/);
  assert.match(H,/const KPI_OBJ=5\b/);
  assert.match(H,/<small>👷 Vitesse moyenne de l'équipe<\/small>/,'tuile TV');
  assert.match(H,/'Vitesse moyenne équipe \(s\/Galia\)'/,'colonne Excel');assert.match(H,/'Cadence magasin \(s\/Galia\)'/);
  assert.match(H,/data-ckp="\$\{pg\}"/);assert.match(H,/it\('diag','🩺','Diagnostic'\)/,'entrée du menu');
});

test('vitesse moyenne = temps actif de tous ÷ Galia (indépendante du nombre de personnes)', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true,v103:true});
  const r=await adm.evaluate(()=>{const t=1e9;return [window.__smOf([{id:'A',t0:t,t1:t+40e3,n:10},{id:'B',t0:t,t1:t+60e3,n:10}],null),window.__smOf([{id:'A',t0:t,t1:t+40e3,n:10}],null),window.__smOf([],null)]});
  assert.equal(r[0],5);assert.equal(r[1],4);assert.equal(r[2],null);
});

test('cockpit → clôture → 🩺 Diagnostic ouvert tout seul, Pareto, qualité de lecture, image', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true,v103:true});adm.on('dialog',d=>d.accept());
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const a=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');a.on('dialog',d=>d.accept());
  await adm.waitForSelector('#a-gow:not(.hide)',{timeout:20000});await adm.click('#a-gotop');await a.waitForSelector('#pick-plan:not(.hide)',{timeout:20000});
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);
  for(const g of ['S400104001','S400104002'])await typeScan(a,g);await nG(a,2);await a.click('#b-end');
  await adm.waitForFunction(()=>window.__anaData&&window.__anaData().K.g>=2,null,{timeout:20000});
  await txt(adm,'#a-kpiw',/Vitesse moyenne de l'équipe[\s\S]*🎯 5,0 s[\s\S]*Cadence magasin/);
  const k=await adm.evaluate(()=>{const K=window.__anaData().K;return {sm:K.sm,sg:K.sg}});assert.ok(k.sm>0,'vitesse moyenne calculée');
  await txt(adm,'#ck',/s \/ Galia · moyenne/);
  await adm.click('#a-close');
  await adm.waitForFunction(()=>document.getElementById('ck-pt').textContent==='Diagnostic',null,{timeout:20000});
  await adm.waitForSelector('#a-dgp',{timeout:30000});

  await txt(adm,'#a-diag',/VALIDÉ/);const tx=await adm.textContent('#a-diag');assert.doesNotMatch(tx,/En cours/);
  assert.match(tx,/Vitesse moyenne/);assert.match(tx,/Vitesse moyenne par shopstock[\s\S]*ZUND/);
  assert.match(tx,/Qualité de lecture[\s\S]*lus en QR[\s\S]*doublons \/ 100 Galia[\s\S]*NOK \/ 100 Galia/);
  assert.match(tx,/Pareto des pertes[\s\S]*arrivées et départs exclus/);assert.match(tx,/Problèmes/);assert.match(tx,/À faire/);
  assert.ok(await adm.isVisible('#a-dgs'),'bouton partager');
  const im=await adm.evaluate(()=>{const c=window.__diagPNG();return c?[c.width,c.height]:null});assert.ok(im&&im[0]===900&&im[1]>500,'image du diagnostic');
  if(process.env.SHOT){await adm.setViewportSize({width:390,height:1600});await adm.screenshot({path:process.env.SHOT+'/v104_diag.png',fullPage:true});
    fs.writeFileSync(process.env.SHOT+'/v104_diag_img.png',Buffer.from((await adm.evaluate(()=>window.__diagPNG().toDataURL('image/png'))).split(',')[1],'base64'))}
  /* menu ☰ : entrée Diagnostic dans Analyse */
  await adm.click('#ck-burger');assert.ok(await adm.isVisible('#ck-pan [data-ckp="diag"]'));
});
