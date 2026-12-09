// v9.3 : contrôle qualité sans dérogation : code du panneau tapé à la main accepté (panneau illisible) et 🔄 Refaire le contrôle (sans raison ni admin)
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const txt=(p,sel,re,ms=15000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});

test('contrôle qualité : saisie du panneau à la main + Refaire, sans dérogation', async (t) => {
  await wipe();
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const L=await linkOf(adm,'Libre (tous)'),said=await operator(t,L,'Said'),omar=await operator(t,L,'Omar');
  omar.on('dialog',d=>d.accept());
  let k=0;
  const doMod=async(p,m)=>{await p.click(`#pick-plan [data-m="${m}"]`);await count(p,1);await typeScan(p,'S4009300'+String(++k).padStart(2,'0'));await p.waitForFunction(m=>__on.S().scans.some(z=>z.e===m),m);await p.click('#b-end');await p.waitForSelector('#pick:not(.hide)')};
  for(const m of ['ZZ-Z01','ZZ-Z02','ZZ-Z03','ZZ-Z04','ZZ-Z05','ZZ-Z06','ZZ-Z07'])await doMod(said,m);
  await adm.waitForSelector('#a-stks [data-skv="ZUND"]',{timeout:20000});await adm.click('#a-stks [data-skv="ZUND"]');await txt(adm,'#a-stks',/🔒 Validé sans contrôle/);
  await adm.click('#a-stks [data-skq="ZUND"]');await adm.waitForSelector('#a-qc:not(.hide)');
  await adm.fill('#a-qcp','100');await txt(adm,'#a-qcn',/7 modules sur 7/);await adm.click('#a-qcgo');await txt(adm,'#a-qcr',/à faire/);
  // Omar (pas l'auteur) prend ZZ-Z01 : panneau illisible → il tape le code, sans dérogation
  await omar.waitForFunction(()=>(window.__qcl||[]).includes('ZZ-Z01'),null,{timeout:20000});
  await omar.evaluate(()=>window.__qcTake('ZZ-Z01'));await omar.waitForSelector('#pcf:not(.hide)');
  assert.equal(await omar.locator('#cf-dg').count(),0,'pas de bouton de dérogation en contrôle');
  assert.match(await omar.textContent('#pcf'),/Contrôle qualité : vous pouvez taper le code/);
  if(process.env.SHOT)await omar.locator('#pcf').screenshot({path:process.env.SHOT+'/v93_qc_saisie.png'});
  await omar.fill('#cf-in','ZZ-Z02');await omar.click('#cf-ok');await txt(omar,'#fb',/pas ZZ-Z01/);
  await omar.fill('#cf-in','zz-z01');await omar.click('#cf-ok');await omar.waitForSelector('#precnt:not(.hide)');
  assert.equal(await omar.evaluate(()=>__on.S().sess.mods.find(m=>m.qc).cf.s),'qcman');
  await omar.fill('#precnt','2');await omar.click('#pre-ok');await omar.waitForSelector('#pre',{state:'hidden'});
  await typeScan(omar,'S400930001');await omar.waitForFunction(()=>__on.S().scans.some(z=>z.q&&z.e==='ZZ-Z01'));
  // 🔄 Refaire le contrôle : visible, sans raison, Galia du contrôle effacés, nouveau comptage (sans reconfirmer le panneau)
  await omar.waitForSelector('#b-redo',{state:'visible'});await omar.click('#b-redo');
  await omar.waitForFunction(()=>!__on.S().scans.some(z=>z.q&&z.e==='ZZ-Z01'));
  assert.ok(await omar.isHidden('#rfc'),'pas de choix de raison en contrôle');
  await omar.waitForSelector('#precnt:not(.hide)');assert.ok(await omar.isHidden('#pcf'),'panneau déjà confirmé');
  await omar.fill('#precnt','1');await omar.click('#pre-ok');await omar.waitForSelector('#pre',{state:'hidden'});
  await typeScan(omar,'S400930001');await omar.waitForFunction(()=>__on.S().scans.some(z=>z.q&&z.e==='ZZ-Z01'));
  await omar.click('#b-end');await omar.waitForSelector('#pick:not(.hide)');
  const q=await adm.evaluate(async()=>{const FX=__on.fx(),S=__on.S();for(let i=0;i<40;i++){const d=await FX.F.getDocFromServer(FX.F.doc(FX.db,'inv',S.adm.on.id,'q','ZZ-Z01'));if(d.exists()&&d.data().st==='ok')return d.data();await new Promise(r=>setTimeout(r,250))}return null});
  assert.ok(q,'contrôle envoyé');assert.equal(q.n,1);assert.equal(q.pre,1);
});
