// v13.8 : rack 5 × 5 = 25 modules (avant 4 × 4 = 16).
// v10.8 · ABL = 1 rack 4 × 4 = 16 modules BL1-L01 → BL1-L16 (en lignes, haut gauche → droite) ; anciens modules PN toujours reconnus (historique).
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');

test('ABL : rack BL 4 × 4, plan, périmètre, panneau, ancien historique', async (t) => {
  const a=await openApp();t.after(()=>a.browser.close());const p=a.page;
  await p.addInitScript(()=>{window.__abl1=0});await p.reload();
  assert.match(await p.textContent('#ver'),/^v1[0-9]\.\d+ · /); // v10.9 : version suivante acceptée
  const r=await p.evaluate(()=>({ids:allMods('ABL').map(m=>m.id),rk:[...new Set(allMods('ABL').map(m=>m.rk))],
    rd:['BL1-L07','bl1 l16','PTOBL1-L03-N01','292185703','S400111111'].map(v=>window.__rack(v)),
    sh:['BL1-L09','365378002','ABL','AD2-D04'].map(window.__modSh),pos:window.__abl.modPos('BL1-L06'),old:window.__abl.modPos('417335204ABL'),
    gpm:window.__simu.GPM.ABL,lab:window.__abl.scLabel({s:'ABL',r:'BL',d:'',m:''}),cmp:window.__abl.compress('ABL',allMods('ABL').map(m=>m.id)).map(window.__abl.scLabel)}));
  assert.equal(r.ids.length,25);assert.equal(r.ids[0],'BL1-L01');assert.equal(r.ids[24],'BL1-L25');assert.deepEqual(r.rk,['BL']);
  assert.deepEqual(r.rd,['BL1-L07','BL1-L16','BL1-L03','',''],'panneau du rack lu ; ancien PN et Galia ignorés');
  assert.deepEqual(r.sh,['ABL','ABL','ABL','AMS'],'anciens modules ABL (PN, module unique) toujours rangés dans ABL');
  assert.deepEqual(r.pos,{sh:'ABL',rk:'BL',ri:0,d:1,n:6});assert.equal(r.old.sh,'ABL');assert.equal(r.gpm,16);
  assert.equal(r.lab,'BL');assert.deepEqual(r.cmp,['BL']);
  // plan opérateur : 4 × 4, en lignes
  await p.click('#shops >> text=ABL');
  assert.equal(await p.locator('#plan .g4 .m').count(),25);assert.equal(await p.locator('#plan .m.pn').count(),0);
  const L=await p.$$eval('#plan .g4 .m',e=>e.map(x=>{const b=x.getBoundingClientRect();return [x.dataset.m,Math.round(b.top),Math.round(b.left)]}));
  assert.equal(L[0][1],L[4][1],'L01 → L05 sur la même ligne');assert.ok(L[5][1]>L[0][1],'L06 en dessous');assert.equal(L[5][2],L[0][2],'L06 sous L01');
  await p.click('#plan h4[data-r="BL"]');assert.match(await p.textContent('#i-scope'),/25 modules à inventorier/);
  await p.click('#plan [data-m="BL1-L02"]');assert.match(await p.textContent("#i-scope"),/1 module à inventorier : BL1-L02/);
  if(process.env.SHOT)await p.locator('#plan .pz').screenshot({path:process.env.SHOT+'/v108_plan.png'});
  await p.fill('#op','Said');await p.click('#b-start');
  assert.match(await p.textContent('#v-scan'),/BL1-L\d\d/);
  // admin : bouton d'impression des 25 panneaux
  const b=await p.evaluate(()=>{const A=window.__abl;A.AD.s='ABL';A.drawAPlan();const e=document.getElementById('a-ablp');const x=[!e.classList.contains('hide'),e.textContent];A.AD.s='AMS';A.drawAPlan();return x});
  assert.equal(b[0],true);assert.match(b[1],/25 panneaux ABL/);
});
