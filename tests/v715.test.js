// v7.15 : 📂 inventaire ouvert sur un 2e appareil admin ; lectures réduites (suivi limité pendant un module, doublon détecté par l'envoi).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const txt=(p,sel,re,ms=15000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});

test('inventaire créé sur le PC, ouvert sur l\'iPhone ; doublon entre téléphones sans lecture préalable ; suivi réduit pendant le scan', async (t) => {
  const pc=await adminLogin(t);await pc.click('#a-mode [data-v="libre"]');await pc.click('#a-shops >> text=ZUND');await pc.click('#a-add');await publish(pc);
  const no=await pc.evaluate(()=>__on.S().adm.i),id=await pc.evaluate(()=>__on.S().adm.on.id);
  await txt(pc,'#a-open',/✓ ouvert ici/);
  // 2e appareil admin : la liste montre l'inventaire, « Ouvrir ici » le recharge depuis la base
  const ph=await adminLogin(t);await txt(ph,'#a-open',new RegExp(no));assert.match(await ph.textContent('#a-open'),/ZUND/);assert.match(await ph.textContent('#a-open'),/créé par Younes/);
  if(process.env.SHOT)await ph.locator('#a-oncard').screenshot({path:process.env.SHOT+'/open.png'});
  await ph.click(`#a-open [data-opo="${id}"]`);await txt(ph,'#a-open',/✓ ouvert ici/);
  assert.equal(await ph.evaluate(()=>__on.S().adm.on.id),id);assert.equal(await ph.evaluate(()=>__on.S().adm.mode),'libre');
  assert.deepEqual(await ph.evaluate(()=>__on.S().adm.rows.map(w=>[w.op,w.c.map(c=>c.s+':'+(c.r||'')).join()])),[['Libre (tous)','ZUND:ZZ']],'périmètre ZUND retrouvé');
  assert.ok(await ph.isVisible('#a-statut'));assert.match(await ph.textContent('#a-sinv'),new RegExp(no));
  assert.match(await ph.textContent('#a-pub'),/Mettre à jour/);
  // opérateurs : suivi de tous les modules sur le plan, seulement les siens pendant un module
  const h=await linkOf(ph,'Libre (tous)');const said=await operator(t,h,'Said');
  await said.waitForFunction(()=>window.__opw==='all');
  await said.click('#pick-plan [data-m="ZZ-Z01"]');await count(said,2);await said.waitForFunction(()=>window.__opw==='mine');
  await typeScan(said,'S400714001');await nG(said,1);
  const omar=await operator(t,h,'Omar');await omar.click('#pick-plan [data-m="ZZ-Z02"]');await count(omar,1);
  await typeScan(omar,'S400714001');await txt(omar,'#fb',/Doublon : 400714001 déjà scanné par Said \(ZZ-Z01\)/,8000);
  assert.equal(await omar.evaluate(()=>__on.S().scans.length),0,'le doublon n\'est pas gardé');
  assert.ok((await omar.evaluate(()=>__on.S().sess.la.filter(e=>e.k==='dup').length))>=1,'doublon noté dans le journal');
  await typeScan(omar,'S400714002');await nG(omar,1);await omar.click('#b-end');await omar.waitForSelector('#pick:not(.hide)');await omar.waitForFunction(()=>window.__opw==='all');
  // l'admin libère le module de Said pendant son scan : Said le voit quand même (suivi de ses propres modules)
  await txt(ph,'#a-mlist',/ZZ-Z01/);
  ph.once('dialog',d=>d.accept());await ph.click('#a-mlist [data-rel="ZZ-Z01"]');
  await said.waitForFunction(()=>{const s=__on.S().sess;return s.cur<0&&!__on.S().scans.length},null,{timeout:15000});assert.ok((await said.evaluate(()=>__on.S().sess.la.filter(e=>e.k==='libere').length))>=1,'libération vue pendant le scan');
  // le PC voit le même suivi
  await txt(pc,'#a-mlist',/ZZ-Z02/);
});
