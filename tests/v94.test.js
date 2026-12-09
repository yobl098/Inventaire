// v9.4 : écran TV (top 5 + « autres », ✅ TERMINÉ, 🔔 cloche, contrôle qualité en violet + Contrôleurs) ; recomptages Galia par Galia avec historique,
// autre personne (ni l'auteur ni les contrôleurs d'avant), liste confirmée = inventaire corrigé ; contrôle vide refusé ; contrôle trop rapide 🟠
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {openApp,count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator}=require('./emu');
const SHOT=process.env.SHOT;
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const txt=(p,sel,re,ms=15000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});

test('TV : top 5 + autres, TERMINÉ, cloche, contrôle qualité violet', async (t) => {
  const {page:p,browser}=await openApp({search:'?tv=x'});t.after(()=>browser.close());await p.setViewportSize({width:1280,height:720});
  const r=await p.evaluate(()=>{const mods=allMods('Glaçage').map(m=>m.id),t=Date.now()-3600e3,N=['Ali','Said','Omar','Anas','Tarik','Majda','Hassan'];
    const L=N.map((nm,i)=>({id:mods[i],st:'ok',n:10+i,pre:10+i,nm,uid:'u'+i,t0:t+i*6e4,t1:t+i*6e4+(30+i*5)*1e3}));
    // en cours, avec alertes
    window.__tvSet({no:'INV-1',shops:['Glaçage'],mods,open:true},[...L,{id:mods[8],st:'encours',nm:'Karim',help:{k:'derog'}}],[{uid:'u9',nm:'Lina',slow:900,t:Date.now()}]);
    const run={rows:document.querySelectorAll('#v-tv .tvop').length,more:(document.querySelector('.tvmore')||{}).textContent||'',g:(document.querySelector('.tvop .tvg')||{}).textContent||'',bell:(document.querySelector('#tv-bell i')||{}).textContent||'',ban:!!document.querySelector('.tval'),pill:document.querySelector('.tvlv').textContent};
    document.getElementById('tv-bell').click();const open=(document.querySelector('#tv-bp')||{}).textContent||'';
    // terminé + contrôle qualité lancé
    const M=mods.slice(0,7),qc={mods:M.slice(0,4),sh:{Glaçage:{p:50,t}},as:{[M[0]]:'u1',[M[1]]:'u1',[M[2]]:'u2',[M[3]]:'u2'},cn:{u1:'Said',u2:'Omar'},rs:{[M[1]]:'x'}};
    window.__tvSet({no:'INV-2',shops:['Glaçage'],mods:M,open:true,qc},L,[{uid:'u9',nm:'Lina',slow:900,t:Date.now()}],[{id:M[0],uid:'u1',nm:'Said',st:'ok',gl:[]},{id:M[1],uid:'u1',nm:'Said',st:'ok',gl:[]},{id:M[2],uid:'u2',nm:'Omar',st:'encours'}]);
    const c=id=>document.querySelector(`#tv-pl [data-m="${id}"]`).className;
    return {run,open,done:{pill:document.querySelector('.tvlv').textContent,bell:(document.querySelector('#tv-bell i')||{}).textContent||'',qh:(document.querySelector('.tvqh')||{}).textContent||'',
      cls:[c(M[0]),c(M[1]),c(M[2]),c(M[3])],ctl:[...document.querySelectorAll('.tvqo')].map(e=>e.textContent.replace(/\s+/g,' ').trim())}}});
  if(SHOT)await p.screenshot({path:`${SHOT}/v94_tv.png`});
  assert.equal(r.run.rows,5,'top 5');assert.match(r.run.more,/\+ 4 autres/);assert.match(r.run.g,/\d+ Galia/);
  assert.equal(r.run.bell,'2','cloche avec 2 alertes');assert.equal(r.run.ban,false,'plus de bandeau rouge');assert.match(r.run.pill,/LIVE/);assert.match(r.open,/Alertes \(2\)/);
  assert.match(r.done.pill,/✅ TERMINÉ \d\d:\d\d/);assert.equal(r.done.bell,'','pas d\'alerte après la fin');assert.match(r.done.qh,/Contrôle qualité Glaçage · 2 \/ 4/);
  assert.match(r.done.cls[0],/\bok\b.*\bqd\b/);assert.match(r.done.cls[1],/\bko\b/);assert.match(r.done.cls[2],/\bqc\b/);assert.match(r.done.cls[3],/\bqc\b/);
  assert.match(r.done.ctl[0],/^Omar · \S+ 0 \/ 2$/,'Omar en cours en premier');assert.equal(r.done.ctl[1],'Said · — 2 / 2');
});

test('recomptages : contrôle vide refusé, ② par un autre, historique, liste confirmée', async (t) => {
  await wipe();
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const L=await linkOf(adm,'Libre (tous)'),said=await operator(t,L,'Said'),omar=await operator(t,L,'Omar'),anas=await operator(t,L,'Anas');
  for(const p of [omar,anas])p.on('dialog',d=>d.accept());
  let k=0;
  const doMod=async(p,m)=>{await p.click(`#pick-plan [data-m="${m}"]`);await count(p,1);await typeScan(p,'S4009400'+String(++k).padStart(2,'0'));await p.waitForFunction(m=>__on.S().scans.some(z=>z.e===m),m);await p.click('#b-end');await p.waitForSelector('#pick:not(.hide)')};
  for(const m of ['ZZ-Z01','ZZ-Z02','ZZ-Z03','ZZ-Z04','ZZ-Z05','ZZ-Z06','ZZ-Z07'])await doMod(said,m);
  await adm.waitForSelector('#a-stks [data-skv="ZUND"]',{timeout:20000});await adm.click('#a-stks [data-skv="ZUND"]');await txt(adm,'#a-stks',/🔒 Validé sans contrôle/);
  await adm.click('#a-stks [data-skq="ZUND"]');await adm.waitForSelector('#a-qc:not(.hide)');
  await adm.fill('#a-qcp','100');await txt(adm,'#a-qcn',/7 modules sur 7/);
  // les 2 contrôleurs cochés (Omar et Anas), Said (l'auteur) jamais
  await adm.evaluate(()=>{for(const c of document.querySelectorAll('#a-qcc [data-qcu]'))if(!c.checked){c.click()}});
  await adm.waitForFunction(()=>Object.values((window.__qcd||{}).AS||{}).length===7);
  await adm.click('#a-qcgo');await txt(adm,'#a-qcr',/à faire/);
  const uid=p=>p.evaluate(()=>__on.fx().auth.currentUser.uid),U={omar:await uid(omar),anas:await uid(anas)};
  const as=await adm.evaluate(async()=>{const FX=__on.fx(),S=__on.S();const d=await FX.F.getDocFromServer(FX.F.doc(FX.db,'inv',S.adm.on.id));return d.data().qc.as});
  const first=as['ZZ-Z01']===U.omar?omar:anas,second=first===omar?anas:omar,uS=first===omar?U.anas:U.omar;
  // ① contrôle vide : refusé
  await first.waitForFunction(()=>(window.__qcl||[]).includes('ZZ-Z01'),null,{timeout:20000});
  await first.evaluate(()=>window.__qcTake('ZZ-Z01'));await first.waitForSelector('#pcf:not(.hide)');await first.fill('#cf-in','ZZ-Z01');await first.click('#cf-ok');
  await first.waitForSelector('#precnt:not(.hide)');await first.fill('#precnt','1');await first.click('#pre-ok');await first.waitForSelector('#pre',{state:'hidden'});
  await first.click('#b-end');await txt(first,'#fb',/Aucun Galia scanné/);
  assert.ok(await first.evaluate(()=>__on.S().sess.mods.some(m=>m.qc&&m.id==='ZZ-Z01')),'contrôle toujours en cours');
  // ① trouve une autre boxe → NOK
  await typeScan(first,'S400949999');await first.waitForFunction(()=>__on.S().scans.some(z=>z.q&&z.e==='ZZ-Z01'));await first.click('#b-end');await first.waitForSelector('#pick:not(.hide)');
  await txt(adm,'#a-qcr',/différence/,20000);await adm.click('#a-qcr [data-qcrc="ZZ-Z01"]');await adm.waitForSelector('.qcpk');
  const pk=await adm.evaluate(()=>(window.__qcpl||[]).map(c=>({nm:c.nm,ex:c.ex,st:!!c.star})));
  assert.ok(pk.some(c=>c.nm==='Said'&&/a fait le module/.test(c.ex)),'auteur exclu');assert.ok(pk.some(c=>c.ex==='a fait ①'),'contrôleur ① exclu');
  const star=pk.find(c=>c.st);assert.ok(star&&!star.ex,'⭐ proposé');
  if(SHOT)await adm.locator('#a-qcr').screenshot({path:SHOT+'/v94_picker.png'});
  await adm.click(`.qcpk [data-qcrp="${uS}"]`);
  const inv1=await adm.evaluate(async()=>{const FX=__on.fx(),S=__on.S();for(let i=0;i<40;i++){const d=(await FX.F.getDocFromServer(FX.F.doc(FX.db,'inv',S.adm.on.id))).data();if(d.qc.h&&d.qc.h['ZZ-Z01'])return d.qc;await new Promise(r=>setTimeout(r,250))}return null});
  assert.equal(inv1.h['ZZ-Z01'].length,1);assert.deepEqual(inv1.h['ZZ-Z01'][0].gl,['400949999']);assert.equal(inv1.as['ZZ-Z01'],uS);
  // ② à l'aveugle par l'autre contrôleur : même liste que ① → confirmé
  await second.waitForFunction(()=>(window.__qcl||[]).includes('ZZ-Z01')&&/Recomptage ②/.test(document.getElementById('pick-qc').textContent),null,{timeout:20000});
  assert.doesNotMatch(await second.textContent('#pick-qc'),/400949999|NOK/,'résultat d\'avant caché');
  await second.evaluate(()=>window.__qcTake('ZZ-Z01'));await second.waitForSelector('#pcf:not(.hide)');await second.fill('#cf-in','ZZ-Z01');await second.click('#cf-ok');
  await second.waitForSelector('#precnt:not(.hide)');await second.fill('#precnt','1');await second.click('#pre-ok');await second.waitForSelector('#pre',{state:'hidden'});
  await typeScan(second,'S400949999');await second.waitForFunction(()=>__on.S().scans.some(z=>z.q&&z.e==='ZZ-Z01'));await second.click('#b-end');await second.waitForSelector('#pick:not(.hide)');
  await txt(adm,'#a-qcr',/confirmé au 2e/,20000);
  if(SHOT)await adm.locator('#a-qcr').screenshot({path:SHOT+'/v94_hist.png'});
  const t2=await adm.textContent('#a-qcr');assert.match(t2,/① \S+ · 1 \/ 1/);assert.match(t2,/② \S+ · 1 \/ 1/);
  const qc2=await adm.evaluate(async()=>{const FX=__on.fx(),S=__on.S();for(let i=0;i<40;i++){const d=(await FX.F.getDocFromServer(FX.F.doc(FX.db,'inv',S.adm.on.id))).data();if(d.qc.cf&&d.qc.cf['ZZ-Z01'])return d.qc;await new Promise(r=>setTimeout(r,250))}return null});
  assert.deepEqual(qc2.cf['ZZ-Z01'],['400949999'],'liste confirmée gardée');assert.equal(qc2.rs['ZZ-Z01'],'o');
  // Excel : historique ; trop rapide
  const xh=await adm.evaluate(()=>window.__qcXlsH());assert.ok(xh.some(r=>r[0]==='ZZ-Z01'&&r[1]===2&&/confirmé/.test(r[4])));
  assert.equal(await adm.evaluate(()=>window.__qcFast({n:10,t0:0,t1:15e3})),true);assert.equal(await adm.evaluate(()=>window.__qcFast({n:10,t0:0,t1:40e3})),false);
});
