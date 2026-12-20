// v8.0 : 🧮 simulateur : 👷 opérateurs au total → ⭐ propositions classées (Mixte / En même temps / En série) + ± opérateurs ; ✔ Utiliser remplit l'organisation et les opérateurs par shopstock.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const txt=(p,sel,re,ms=20000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});

test('calcul : 3 organisations, répartition min-max, ± opérateurs', async (t) => {
  const adm=await adminLogin(t);
  const r=await adm.evaluate(()=>{const S=window.__simu;S.setA({});const sh=['Découpe','AMS','Glaçage','ABL','ZUND'],P={};for(const s of sh)P[s]=S.auto(s,45);
    const o={sh,k:{},P,tm:45,mg:80,t0:0},R=S.props(o,20),m=x=>Math.round(x/60e3);
    return {P:R.P.map(p=>[p.org,m(p.res.D),p.res.K]),par:R.P.find(p=>p.org==='par').k,pm:R.pm.map(x=>[x.n,m(x.D)]),few:S.props(o,3).P.map(p=>p.org),
      one:S.props({...o,sh:['AMS']},6).P.map(p=>[p.org,m(p.res.D)]),ser:m(S.calc({...o,k:{'Découpe':20,'AMS':20,'Glaçage':20,'ABL':1,'ZUND':7},org:'ser'}).D)}});
  // 6 s / Galia + 45 s / module (calage v8.0), +10 % contrôle +5 % écarts, capacité max
  assert.deepEqual(r.P,[['mix',107,20],['par',111,20],['ser',136,20]],'⭐ mixte 1 h 47 · en même temps 1 h 51 · en série 2 h 16 (v10.9 : Découpe 424 modules)');
  assert.deepEqual(r.par,{'Découpe':12,'AMS':4, /* v10.9 */ 'Glaçage':2,'ABL':1,'ZUND':1});
  assert.deepEqual(r.pm,[[15,142],[20,107],[25,85]] /* v10.9 : 424 modules */);assert.deepEqual(r.few.sort(),['mix','ser'],'3 opérateurs < 5 shopstocks : pas de « en même temps »');
  assert.equal(r.one.length,2,'un seul shopstock : en même temps = en série');assert.equal(r.ser,136); // v10.9
});

test('écran : opérateurs au total, propositions, Utiliser',{skip:'v10.5 : ancien simulateur remplacé (voir v105.test.js)'}, async (t) => {
  const adm=await adminLogin(t);await adm.evaluate(()=>{window.__allOpen=false});
  await adm.click('#a-simu>summary');await txt(adm,'#su-n',/^20$/);
  await adm.click('#su-best');await txt(adm,'#su-prop',/⭐ 1 · Mixte1 h 38[\s\S]*2 inventaires à suivre[\s\S]*2 · En même temps1 h 43[\s\S]*Découpe 11[\s\S]*3 · En série \(un par un\)2 h 07/);
  await txt(adm,'#su-prop',/⚠️ Firebase : écritures 90 %/);/* v8.1 : 379 modules → 90 % au lieu de 95 % */await txt(adm,'#su-prop',/marge 80 %/);
  if(process.env.SHOT)await adm.locator('#a-simu').screenshot({path:process.env.SHOT+'/v80_simu.png'});
  await adm.click('#su-np');await txt(adm,'#su-n',/^21$/);await adm.click('#su-nm');await adm.click('#su-nm');await txt(adm,'#su-n',/^19$/);
  await adm.click('#su-best');await txt(adm,'#su-prop',/⭐ 1 · Mixte/);await adm.click('#su-prop [data-use="1"]');
  await txt(adm,'#su-res',/Résultat · 19 opérateurs · En même temps/);assert.ok(await adm.evaluate(()=>document.querySelector('#su-org [data-o="par"]').classList.contains('on')));
  await adm.click('#su-org [data-o="ser"]');await txt(adm,'#su-res',/En série/);
  assert.equal(await adm.evaluate(()=>JSON.parse(localStorage.getItem('inv_simu')).n),19);
});
