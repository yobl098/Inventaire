// v13.6 · 🏆 Classement : nouveaux seuils (💎 < 3 s · ⭐ 3 à 4 · ✅ 4 à 5 · 🎓 > 5) et classé seulement avec 4 inventaires ou plus sur 30 jours.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,app,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const NOW=Date.UTC(2026,11,30,12),D=864e5;
const mk=(t0,ops)=>({done:5,g:ops.reduce((a,o)=>a+o.g,0),du:3600e3,t0,ct:t0,sh:'Découpe',ops:ops.map(o=>({op:o.nm,nm:o.nm,m:3,g:o.g,ec:0,d:o.s*o.g*1000}))});
// Cinq (5 inv.), Quatre (4), Trois (3, le plus rapide), Un (1)
function fake(){const H=[];for(let k=0;k<5;k++){const o=[{nm:'Cinq',g:200,s:3.5}];if(k<4)o.push({nm:'Quatre',g:200,s:4.5});if(k<3)o.push({nm:'Trois',g:200,s:2.5});if(k<1)o.push({nm:'Un',g:200,s:6});H.push(mk(NOW-(k+1)*D,o))}return H}
test('pastille v13.6 + seuils', async (t) => {
  const {page}=await app(t);
  assert.match(await page.textContent('#ver'),/^v1[3-9]\.\d+ · /);
  const r=await page.evaluate(()=>{const {KPI_LV,SC_LV,lvl,scLv}=window.__lv;return [KPI_LV,SC_LV,[2.9,3,3.9,4,5,5.1].map(v=>lvl(v)[1]),scLv(2.9),scLv(4.5)]});
  assert.deepEqual(r[0],[3,4,5]);assert.deepEqual(r[1],[3,4,5]);
  assert.deepEqual(r[2],['💎 Élite','⭐ Expert','⭐ Expert','✅ Confirmé','✅ Confirmé','🎓 À former']);
  assert.equal(r[3],'💎 Élite · bravo !');assert.match(r[4],/^✅ Confirmé · encore 0,6 s pour ⭐ Expert$/);
});
test('moins de 4 inventaires = pas classé, mais compté dans la vitesse équipe', async (t) => {
  const adm=await adminLogin(t);
  const R=await adm.evaluate(([H,now])=>window.__rk.rkCalc(H,now),[fake(),NOW]);
  assert.deepEqual(R.L.map(o=>[o.n,o.i]),[['Cinq',5],['Quatre',4]]);
  assert.equal(R.hn,2);assert.equal(R.mi,4);
  // vitesse équipe = toutes les Galia (1000×3,5 + 800×4,5 + 600×2,5 + 200×6) / 2600
  assert.equal(R.sm,+((1000*3.5+800*4.5+600*2.5+200*6)/2600).toFixed(2));
  const h=await adm.evaluate(R=>window.__rkAdm(R),R);
  assert.match(h,/classé = au moins 4 inventaires · 2 personnes avec moins de 4 inventaires pas dans la liste/);
  assert.ok(!/Trois|>Un</.test(h),'pas dans le tableau');
  assert.match(h,/Élite &lt; 3 s · ⭐ Expert 3 à 4 s · ✅ Confirmé 4 à 5 s · 🎓 À former &gt; 5 s/);
  // un ancien classement (sans minimum) est republié
  const k=await adm.evaluate(R=>{const o={...R};delete o.mi;return window.__rk.rkKey(o)!==window.__rk.rkKey(R)},R);assert.ok(k);
  await adm.evaluate(async R=>{await window.__rk.rkPub(R)},R);
  const {page:op}=await app(t);
  await op.evaluate(()=>window.__rk.me('Trois'));
  await op.click('#b-rank');await op.waitForFunction(()=>/pas encore classé/.test(document.getElementById('rkw').textContent));
  const txt=await op.textContent('#rkw');
  assert.match(txt,/il faut au moins 4 inventaires et 100 Galia sur 30 jours/);assert.ok(!txt.includes('Trois'));
  if(process.env.SHOT)await op.locator('#rkw').screenshot({path:process.env.SHOT+'/v136_op.png'});
});
