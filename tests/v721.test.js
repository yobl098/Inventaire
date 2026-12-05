// v7.21 : écran TV (où est chaque opérateur), alerte « plus aucun signe depuis 10 min », bandeau « PLUS EN LIVE », panneaux à reposer (dérogations).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const txt=(p,sel,re)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:15000});
test('TV : module en cours par opérateur ; alerte déconnecté ; bandeau plus en live ; panneaux à reposer', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const op=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await count(op,1);await typeScan(op,'S400721001');await nG(op,1);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)');
  // ③ bandeau rouge « PLUS EN LIVE » : envois bloqués (Wi-Fi de l'usine) puis vraie coupure réseau
  await op.context().setOffline(true);await op.waitForSelector('#live.lv-ko');await op.evaluate(()=>window.__net.set({OFFT:Date.now()-2*60e3}));
  assert.match(await op.textContent('#live'),/PLUS EN LIVE depuis 2 min.*Vos scans ne partent plus.*Ne quittez pas l'app/s);
  if(process.env.SHOT)await op.locator('#live').screenshot({path:process.env.SHOT+'/live_ko.png'});
  await op.context().setOffline(false);await op.waitForSelector('#live.lv-on',{timeout:20000});
  // envois bloqués sans coupure (Wi-Fi de l'usine) : même bandeau après 45 s d'attente
  assert.equal(await op.evaluate(()=>{const s=__net.st();window.__OFFW=0;__net.set({PEND:s.PEND+1,PENDT:Date.now()-1000});const r=!!__net.off();__net.set({PEND:s.PEND,PENDT:s.PENDT});window.__OFFW=undefined;return r}),true);
  const J=await op.evaluate(()=>JSON.parse(localStorage.getItem('inv_galia_v1')).sess.la.filter(e=>e.k==='net'&&e.ko).length);assert.ok(J>=1);
  // ④ dérogation accordée → panneau à reposer chez l'admin
  await op.click('#pick-plan [data-m="ZZ-Z02"]');await op.waitForSelector('#cf-dg');op.once('dialog',d=>d.accept());await op.click('#cf-dg');
  await txt(adm,'#a-alerts',/Dérogation : panneau illisible/);adm.once('dialog',d=>d.accept());await adm.click('#a-alerts [data-dgok]');
  await txt(adm,'#a-pnl',/Panneaux de module à reposer \(1\)/);assert.match(await adm.textContent('#a-pnl'),/ZZ-Z02\s*Omar/);
  if(process.env.SHOT)await adm.locator('#a-lbl').screenshot({path:process.env.SHOT+'/pnl.png'});
  // ① écran TV : Omar sur ZZ-Z02 (pas encore compté)
  const href=await adm.getAttribute('#a-tvl','href');const {page:tv}=await app(t,{search:href.slice(href.indexOf('?'))});
  await txt(tv,'#v-tv',/📍 ZZ-Z02 · comptage…/);await txt(tv,'#v-tv',/🕒 Durée \d+ (s|min).* depuis le début \(\d\d:\d\d\)/);assert.match(await tv.textContent('#v-tv'),/Omar/);
  // le même calcul hors base : en cours (boxes + min), inactif, terminé, sans module validé en bas
  const R=await tv.evaluate(()=>{const n=Date.now(),m=60e3,inv={mods:['A','B','C','D'],open:true};
    const L=[{id:'A',st:'ok',nm:'Said',n:10,t0:n-20*m,t1:n-10*m},{id:'B',st:'ok',nm:'Walid',n:10,t0:n-30*m,t1:n-10*m},{id:'C',st:'encours',nm:'Said',pre:19,t0:n-3*m},{id:'D',st:'encours',nm:'Tarik',t0:n-6*m}];
    const P=[{nm:'Said',la:n},{nm:'Walid',la:n-7*m},{nm:'Tarik',la:n},{nm:'Jala',la:n-m,fin:n-m}];
    return window.__tvData(inv,L,P,n).rank.map(r=>[r.nm,r.w&&r.w.k,r.w&&r.w.id||'',!!r.nw])});
  assert.deepEqual(R,[['Said','enc','C',false],['Walid','pause','',false],['Tarik','enc','D',true]]);
  if(process.env.SHOT){await tv.setViewportSize({width:1280,height:720});await tv.screenshot({path:process.env.SHOT+'/tv.png'})}
  // ② alerte admin : opérateur sans module en cours, plus aucun signe depuis 11 min
  const A=await adm.evaluate(()=>window.__alOff(11*60e3).filter(a=>a.k==='off').map(a=>a.t.replace(/<[^>]+>/g,'')));
  assert.equal(A.length,1);assert.match(A[0],/Omar — plus aucun signe depuis 11 min.*dernier module validé : ZZ-Z01/);
});
