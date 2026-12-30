// v8.13 · 🏆 Classement des inventoristes : calcul admin (30 jours, ≥ 100 Galia), publication pub/rank, accueil des inventoristes (choix B : top 10 + ma place), image à partager.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,app,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const NOW=Date.UTC(2026,11,8,12);
// 15 inventoristes avec 2 inventaires récents, 1 lent avec 1 seul inventaire, 1 sous 100 Galia, 1 inventaire trop ancien
function fake(){const H=[],D=864e5,mk=(t0,ops)=>({done:5,g:ops.reduce((a,o)=>a+o.g,0),du:3600e3,t0,ct:t0,sh:'Découpe',ops:ops.map(o=>({op:o.nm,nm:o.nm,m:3,g:o.g,ec:o.ec||0,d:o.s*o.g*1000}))});
  const A=[...Array(15)].map((_,i)=>({nm:'Op'+(i+1),g:150,s:3.5+i*0.4}));
  H.push(mk(NOW-2*D,A),mk(NOW-5*D,A.map(o=>({...o,ec:o.nm==='Op3'?1:0}))));
  H.push(mk(NOW-3*D,[{nm:'Flash',g:120,s:2.0},{nm:'Petit',g:40,s:3},{nm:'Op1',g:10,s:9}]));
  H.push(mk(NOW-40*D,[{nm:'Ancien',g:500,s:1}]));return H}
test('calcul + publication + vue inventoriste B', async (t) => {
  const adm=await adminLogin(t);await adm.evaluate(()=>{window.__rkMin=1});/* v13.6 : ces données ont 1 à 3 inventaires par personne, minimum remis à 1 */
  const R=await adm.evaluate(([H,now])=>window.__rk.rkCalc(H,now),[fake(),NOW]);
  const names=R.L.map(o=>o.n);
  assert.equal(names[0],'Flash','plus rapide en tête');assert.ok(!names.includes('Petit'),'< 100 Galia exclu');assert.ok(!names.includes('Ancien'),'> 30 jours exclu');
  assert.equal(R.L.length,16);assert.equal(R.n,3);
  const p=await adm.evaluate(R=>{const p=R.L.filter(o=>o.i>=2);return p.slice(0,3).map(o=>o.n)},R);assert.deepEqual(p,['Op1','Op2','Op3']);
  assert.equal(R.L.find(o=>o.n==='Op3').e,1);
  const c=await adm.evaluate(R=>{const c=window.__rk.rkPNG(R);return [c.width,c.height]},R);assert.equal(c[0],900);assert.ok(c[1]>900);
  // publication (admin) puis lecture sans connexion par un inventoriste
  await adm.evaluate(async R=>{localStorage.removeItem('inv_rkp');await window.__rk.rkPub(R)},R);
  const {page:op}=await app(t);
  await op.evaluate(()=>window.__rk.me('Op14'));
  await op.click('#b-rank');await op.waitForFunction(()=>/Vous êtes 15e sur 16/.test(document.getElementById('rkw').textContent));
  const txt=await op.textContent('#rkw');
  assert.equal(await op.locator('#rkw tr').count(),1+10+2,'en-tête + top 10 + · · · + ma ligne');
  assert.ok(txt.includes('🥇Op1'),'podium = au moins 2 inventaires');assert.ok(/top 10/.test(txt));
  assert.ok(!txt.includes('Op15'),'le dernier n\'est pas affiché');
  assert.equal(await op.locator('#rkw tr.rkme').count(),1);
  const oc=await op.evaluate(()=>{const c=window.__rk.rkPNG(window.__rk.RKO,'Op14');return c.height},R);assert.ok(oc>800);
  if(process.env.SHOT)await op.locator('#rkw').screenshot({path:process.env.SHOT+'/v813_op.png'});
  await op.click('#rk-x');assert.equal(await op.isVisible('#rkw'),false);
});
test('admin : carte classement et partage', async (t) => {
  const adm=await adminLogin(t);await adm.evaluate(()=>{window.__rkMin=1});/* v13.6 : ces données ont 1 à 3 inventaires par personne, minimum remis à 1 */
  assert.equal(await adm.isVisible('#a-rnk'),true);
  await adm.evaluate(([H,now])=>{const R=window.__rk.rkCalc(H,now);document.getElementById('a-rkr').innerHTML='';window.__rkR=R},[fake(),NOW]);
  const h=await adm.evaluate(()=>{const R=window.__rkR;return document.getElementById('a-rkr').innerHTML=window.__rkAdm(R)});
  assert.ok(/Experts/.test(h)&&/À former/.test(h)&&/Élite/.test(h));/* v10.3 : colonne Écarts retirée, tuile 💎 Élite */
  if(process.env.SHOT){await adm.locator('#a-rnk').screenshot({path:process.env.SHOT+'/v813_adm.png'});
    const b=await adm.evaluate(async()=>{const c=window.__rk.rkPNG(window.__rkR);return c.toDataURL('image/png')});require('fs').writeFileSync(process.env.SHOT+'/v813_img.png',Buffer.from(b.split(',')[1],'base64'))}
});
