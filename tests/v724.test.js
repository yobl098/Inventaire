// v7.24 : copies gardées sur l'appareil admin : Galia / journaux (seuls les nouveaux sont lus + contrôle du nombre exact), liste des inventaires, compteur Firebase dans pub/q.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const {count,typeScan,readXlsx,downloadTo}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('exports : copie locale exacte (nouveaux seulement, relecture complète si un Galia disparaît)', async (t) => {
  const adm=await adminLogin(t);
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const L=await linkOf(adm,'Libre (tous)'),om=await operator(t,L,'Omar');
  await om.click('#pick-plan [data-m="ZZ-Z01"]');await count(om,2);
  await typeScan(om,'S400724001');await nG(om,1);await typeScan(om,'S400724002');await nG(om,2);await om.click('#b-end');await om.waitForSelector('#pick:not(.hide)');
  const id=await adm.evaluate(()=>__on.S().adm.on.id),cs=sub=>adm.evaluate(([i,s])=>window.__colSync(i,s).then(r=>({how:r.how,nw:r.nw,n:r.size,g:r.docs.map(d=>d.data().g).sort()})),[id,sub]);
  await adm.waitForFunction(()=>window.__on&&__on.S().adm.on);
  let r=await cs('g');assert.deepEqual([r.how,r.n],['full',2]);
  r=await cs('g');assert.deepEqual([r.how,r.nw,r.n],['inc',0,2]);
  // la copie survit sans la mémoire (IndexedDB) et redonne de vraies dates
  await adm.evaluate(()=>{for(const k in window.__kv.mem)delete window.__kv.mem[k]});
  r=await cs('g');assert.deepEqual([r.how,r.nw,r.n],['inc',0,2]);
  assert.ok(await adm.evaluate(i=>window.__colSync(i,'g').then(r=>r.docs[0].data().t.toDate() instanceof Date),id));
  // nouveau Galia → seul lui est lu
  await om.click('#pick-plan [data-m="ZZ-Z02"]');await count(om,1);await typeScan(om,'S400724003');await nG(om,3);
  for(let i=0;i<30&&(r=await cs('g')).n!==3;i++)await adm.waitForTimeout(500);
  assert.deepEqual([r.how,r.nw,r.n],['inc',1,3]);
  // Excel consolidé : 3 Galia, message « gardé sur cet appareil »
  const x=readXlsx(await downloadTo(adm,'#a-oxls','consolide_v724.xlsx'));assert.equal(x.Galia.length-1,3);
  assert.match(await adm.textContent('#a-err'),/3 lus · 0 nouveau depuis la base/);
  // l'admin libère ZZ-Z01 (2 Galia effacés) → le nombre ne correspond plus → relecture complète, résultat exact
  await adm.waitForFunction(()=>document.querySelector('#a-mlist [data-rel="ZZ-Z01"]'));adm.once('dialog',d=>d.accept());await adm.click('#a-mlist [data-rel="ZZ-Z01"]');
  for(let i=0;i<30&&(r=await cs('g')).n!==1;i++)await adm.waitForTimeout(500);
  // v8.15 ④ : seul le module libéré est relu (avant : relecture complète)
  assert.deepEqual([r.how,r.n,r.g],['inc',1,['400724003']]);assert.ok((await adm.evaluate(()=>window.__csR)).includes('ZZ-Z01'));
  r=await cs('g');assert.deepEqual([r.how,r.nw,r.n],['inc',0,1]);
  // fichier d'analyse : Galia depuis la copie, modules / opérateurs depuis le suivi live
  const j=JSON.parse(fs.readFileSync(await downloadTo(adm,'#a-ojson','analyse_v724.json'),'utf8'));
  assert.deepEqual(j.galia.map(g=>g.g),['400724003']);assert.ok(j.modules.some(m=>m.id==='ZZ-Z02'&&m.st==='encours'));assert.ok(j.operateurs.some(u=>u.nm==='Omar'));
  assert.ok(j.journaux.length>0&&j.journaux.every(x=>typeof x.t==='number'));
  r=await cs('d');assert.equal(r.how,'inc');
  // liste des inventaires : 1re fois complète, ensuite seulement les ouverts / récents
  /* v7.25 : le tableau de bord (kpiRef) a déjà lu la liste complète une fois */await adm.evaluate(()=>window.__invList());assert.ok(['full','inc'].includes(await adm.evaluate(()=>window.__invl)));
  const l=await adm.evaluate(()=>window.__invList().then(L=>L.map(x=>x.id)));assert.equal(await adm.evaluate(()=>window.__invl),'inc');assert.ok(l.includes(id));
  // compteur Firebase de l'inventaire : lu dans pub/q (i) avant inv.fbq
  const tot=await adm.evaluate(()=>{window.__noFq=false;const d=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date());window.__fqSet({FQDAY:{d,inv:[{id:'X1',no:'N1',mods:[],fbq:{r:5,w:5}}],dev:{},iq:{X1:{r:1234,w:7}}}});return window.__fqTot().L[0]});
  assert.deepEqual([tot.r,tot.w],[1234,7]);
});
