// v8.10 · ABL découpé en modules : 1 module = 1 PN, 3 familles (jaune / grise / bleue), panneau QR du PN, impression des panneaux, simulateur.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');

test('ABL : 18 modules PN en 3 familles, plan, périmètre, panneau, simulateur', async (t) => {
  const a=await openApp();t.after(()=>a.browser.close());const p=a.page;
  await p.addInitScript(()=>{window.__abl1=0});await p.reload();
  const r=await p.evaluate(()=>({n:allMods('ABL').length,f:[...new Set(allMods('ABL').map(m=>m.rk))],
    rk:['292185703','91D2537408X08ABL','x 417335104ABL x','S400111111','292185703_KZ','ABL','GB1-B03'].map(v=>window.__rack(v)),
    sh:window.__modSh('365378002'),pos:window.__abl.modPos('417335204ABL'),gpm:window.__simu.GPM.ABL,
    lab:window.__abl.scLabel({s:'ABL',r:'Jaune',d:'',m:''}),cmp:window.__abl.compress('ABL',window.__abl.ABLF.Grise).map(window.__abl.scLabel)}));
  assert.equal(r.n,18);assert.deepEqual(r.f,['Jaune','Grise','Bleue']);
  assert.deepEqual(r.rk,['292185703','91D2537408X08ABL','417335104ABL','','','','GB1-B03'],'PN lu sur le panneau ; Galia, référence _KZ et ancien « ABL » ignorés');
  assert.equal(r.sh,'ABL');assert.deepEqual(r.pos,{sh:'ABL',rk:'Grise',ri:1,d:1,n:2});assert.equal(r.gpm,17);
  assert.equal(r.lab,'ABL jaune');assert.deepEqual(r.cmp,['ABL grise']);
  // simulateur : ABL reste « à part » en Mixte (1 opérateur)
  const s=await p.evaluate(()=>{const S=window.__simu,o={sh:['Découpe','ABL'],k:{'Découpe':5,'ABL':1},r:9,t0:Date.UTC(2026,11,7,13)};return S.alloc(o,8,'mix')});
  assert.deepEqual(s,{'ABL':1,'Découpe':7});
  // plan opérateur
  await p.click('#shops >> text=ABL');
  assert.equal(await p.locator('#plan .m.pn').count(),18);assert.equal(await p.locator('#plan .abf h4').count(),3);
  assert.equal(await p.isVisible('#scope'),true,'listes famille / PN visibles');
  await p.click('#plan h4[data-r="Bleue"]');assert.match(await p.textContent('#i-scope'),/2 modules à inventorier/);
  await p.click('#plan [data-m="292185302"]');assert.match(await p.textContent('#i-scope'),/3 modules/);
  if(process.env.SHOT)await p.locator('#plan .pz').screenshot({path:process.env.SHOT+'/v810_plan.png'});
  await p.fill('#op','Said');await p.click('#b-start');
  assert.match(await p.textContent('#v-scan'),/292185302|91D2537408X08ABL/);
  // admin : bouton d'impression des panneaux PN
  const b=await p.evaluate(()=>{const A=window.__abl;A.AD.s='ABL';A.drawAPlan();const x=!document.getElementById('a-ablp').classList.contains('hide');A.AD.s='AMS';A.drawAPlan();return [x,!document.getElementById('a-ablp').classList.contains('hide')]});
  assert.deepEqual(b,[true,false]);
});
