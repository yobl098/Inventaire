// v10.0 : ① mode Réparti retiré (nouvel inventaire toujours Libre) ; ② 🚦 top départ toujours actif ; ③ pendant l'attente,
// un panneau scanné ne prend plus le module (12/12 : Amar / Youssef partis avant le top) ; ④ pas de clôture auto pendant
// un contrôle qualité lancé ; ⑤ inventaire clôturé : « 🔓 Rouvrir et valider » dans la carte Contrôle.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,adminLogin,publish,linkOf,app}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const txt=(p,sel,re,ms=15000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});

test('Libre seulement, top départ toujours, panneau refusé avant le top, contrôle et clôture', async (t) => {
  const adm=await adminLogin(t,{v10:true});adm.on('dialog',d=>d.accept());
  // ① plus de choix Libre / Réparti
  assert.ok(await adm.isHidden('#a-modew'),'choix du mode caché');
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  // ② 🚦 toujours actif : plus de case à cocher
  await txt(adm,'#a-o-go',/toujours actif/);assert.ok(await adm.isHidden('#a-go'),'case cachée');assert.ok(await adm.isVisible('#a-golk'));
  if(process.env.SHOT)await adm.locator('#a-o-go').screenshot({path:process.env.SHOT+'/v100_opt.png'});
  await publish(adm);
  assert.deepEqual(await adm.evaluate(()=>__on.fx().F.getDoc(__v100.doc(__on.S().adm.on.id)).then(d=>{const I=d.data();return [I.mode,I.go]})),['libre',true]);
  await adm.waitForSelector('#a-gow:not(.hide)',{timeout:20000});
  // ③ opérateur en attente : le panneau scanné est refusé
  const {page:a}=await app(t,{hash:await linkOf(adm,'Libre (tous)')});a.on('dialog',d=>d.accept());
  await a.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));
  await a.evaluate(()=>{window.__goMs=60});await a.fill('#op','Amar');await a.click('#b-start');
  await a.waitForSelector('#pick-go:not(.hide)',{timeout:20000});
  await a.evaluate(()=>window.__v722.pickMod('ZZ-Z01','qr'));
  await txt(a,'#fb',/Attendez le top départ/);
  assert.ok(await a.isHidden('#pre'),'pas de comptage avant le top');assert.ok(await a.isVisible('#pick-go'),'toujours en attente');
  assert.equal(await adm.evaluate(()=>__on.fx().F.getDoc(__v100.doc(__on.S().adm.on.id,'m','ZZ-Z01')).then(d=>d.exists())),false,'module pas réservé');
  await adm.click('#a-gotop');
  await a.waitForSelector('#pick-plan:not(.hide)',{timeout:20000});
  // ⑤ contrôle qualité lancé puis inventaire clôturé : « 🔓 Rouvrir et valider »
  await adm.evaluate(()=>__on.fx().F.updateDoc(__v100.doc(__on.S().adm.on.id),{vs:{ZUND:Date.now()},qc:{p:100,t:Date.now(),mods:['ZZ-Z01'],sh:{ZUND:{p:100,t:Date.now(),n:1}},cn:{},as:{}},open:false}));
  await adm.waitForSelector('#a-qcro',{timeout:20000});await txt(adm,'#a-qcr',/Rouvrir et valider ZUND/);
  assert.equal(await adm.locator('#a-qcsk').count(),0,'pas de ⏭ tant que clôturé');
  if(process.env.SHOT)await adm.locator('#a-qc').screenshot({path:process.env.SHOT+'/v100_qcro.png'});
  await adm.click('#a-qcro');await adm.waitForFunction(()=>{const I=__v100.inv();return I&&I.open===true},null,{timeout:20000});
  await adm.waitForSelector('#a-qcsk',{timeout:20000});
  // ④ clôture auto : jamais pendant un contrôle lancé et pas validé ; oui une fois le stock validé
  const ac=()=>adm.evaluate(async()=>{const F=__on.fx().F,id=__on.S().adm.on.id,x=(await F.getDoc(__v100.doc(id))).data();window.__noAuto=0;__v100.setOpl([{...x,id,ct:Date.now()-2*3600e3,ra:0}]);await window.__autoClose();return (await F.getDoc(__v100.doc(id))).data().open});
  assert.equal(await ac(),true,'contrôle en cours : pas de clôture');
  await adm.evaluate(()=>__on.fx().F.updateDoc(__v100.doc(__on.S().adm.on.id),{'qc.vf.ZUND':{t:Date.now(),f:null},ra:Date.now()-2*3600e3/* v13.4 : rouvert il y a 2 h (juste rouvert = pas reclôturé) */}));
  assert.equal(await ac(),false,'contrôle validé : clôture auto');
});
