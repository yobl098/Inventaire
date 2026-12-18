// v8.10 · ABL découpé en modules PN (3 familles). v10.8 : ABL = rack BL 4 × 4 (voir v108.test.js) ; ici on garde seulement ce qui sert encore :
// les anciens modules PN restent rangés dans ABL (historique), le panneau d'un PN n'est plus un module, le simulateur garde ABL « à part ».
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');

test('ABL : anciens modules PN (historique) + simulateur', async (t) => {
  const a=await openApp();t.after(()=>a.browser.close());const p=a.page;
  await p.addInitScript(()=>{window.__abl1=0});await p.reload();
  const r=await p.evaluate(()=>({rk:['292185703','S400111111','292185703_KZ','GB1-B03'].map(v=>window.__rack(v)),
    sh:window.__modSh('365378002'),pos:window.__abl.modPos('417335204ABL')}));
  assert.deepEqual(r.rk,['','','','GB1-B03']);/* v10.8 : un ancien panneau PN n'est plus un module */
  assert.equal(r.sh,'ABL');assert.deepEqual(r.pos,{sh:'ABL',rk:'Grise',ri:1,d:1,n:2});
  const s=await p.evaluate(()=>{const S=window.__simu,o={sh:['Découpe','ABL'],k:{'Découpe':5,'ABL':1},r:9,t0:Date.UTC(2026,11,7,13)};return S.alloc(o,8,'mix')});
  assert.deepEqual(s,{'ABL':1,'Découpe':7});
});
