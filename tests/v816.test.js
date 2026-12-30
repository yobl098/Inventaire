// v8.16 · 🏆 classement : ① même version admin / inventoristes (relecture de pub/rank, republication), ② sans icônes ni « 1 inv. », ③ arabe en cartes sans français, ⑤ noms qui se ressemblent → 🔗 fusionner
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,app,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const D=864e5,NOW=Date.now();
const mk=(t0,ops)=>({done:5,g:ops.reduce((a,o)=>a+o.g,0),du:3600e3,t0,ct:t0,sh:'Découpe + AMS',ops:ops.map(o=>({op:o.nm,nm:o.nm,m:3,g:o.g,ec:0,d:o.s*o.g*1000}))});
const A=[{nm:'Achraf',g:200,s:3.6},{nm:'Zakaria',g:200,s:3.8},{nm:'Oussama',g:200,s:3.9},{nm:'Said',g:200,s:5.1}];
const H1=[mk(NOW-3*D,A)],H2=[mk(NOW-D,A.map(o=>({...o,s:o.s+0.2}))),...H1];
const H3=[mk(NOW-2*D,[{nm:'Ousama',g:150,s:3.0},{nm:'Omar',g:150,s:6}]),...H1];

test('① même classement : l\'admin republie si différent, sinon « à jour » ; un appareil avec moins de données ne remplace pas', async (t) => {
  await wipe();const adm=await adminLogin(t);await adm.evaluate(()=>{window.__rkMin=1});/* v13.6 : ces données ont 1 à 3 inventaires par personne, minimum remis à 1 */
  const pub=()=>adm.evaluate(async()=>{const r=await fetch(`http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents/pub/rank`);return r.ok?(await r.json()).fields:null});
  await adm.evaluate(async H=>{window.__rk.HIST=H;await window.__rk.rkShow()},H1);
  assert.match(await adm.textContent('#a-rki'),/Publié aux inventoristes à .*à jour/);
  const p1=await pub();assert.ok(p1&&p1.L,'pub/rank écrit');
  // même calcul → pas de réécriture, « à jour »
  await adm.evaluate(async H=>{window.__rk.HIST=H;await window.__rk.rkShow()},H1);assert.match(await adm.textContent('#a-rki'),/✅ à jour/);
  // plus de données (nouvel inventaire) → republié
  await adm.evaluate(async H=>{window.__rk.HIST=H;await window.__rk.rkShow()},H2);
  const p2=await pub();assert.equal(p2.n.integerValue,'2');
  // un autre appareil avec un historique incomplet (ancien) : ne remplace pas, prévient
  await adm.evaluate(async H=>{window.__rk.HIST=H;await window.__rk.rkShow()},H1);
  assert.match(await adm.textContent('#a-rki'),/version plus récente/);assert.equal((await pub()).n.integerValue,'2');
  // l'inventoriste lit la même version (relue à chaque ouverture)
  const {page:op}=await app(t);await op.evaluate(()=>window.__rk.me('Said'));await op.click('#b-rank');
  await op.waitForFunction(()=>/Bravo : vous êtes 4e sur 4/.test(document.getElementById('rkw').textContent));
  const s=await op.evaluate(()=>window.__rk.RKO.L.map(o=>o.n+o.s).join());const a=await adm.evaluate(()=>window.__RK.L.map(o=>o.n+o.s).join());
  assert.notEqual(s,a,'admin sur l\'ancien historique');const a2=await adm.evaluate(async H=>{window.__rk.HIST=H;await window.__rk.rkShow();return window.__RK.L.map(o=>o.n+o.s).join()},H2);assert.equal(s,a2,'mêmes chiffres, même ordre');
  // ② sans icônes de stocks ni « 1 inv. »
  const txt=await op.textContent('#rkw');assert.ok(!/[✂️⚙️🧊🔪🟤]/u.test(txt)&&!/1 inv/.test(txt),txt);
  const at=await adm.textContent('#a-rkr');assert.ok(!/✂️|⚙️|1 inv\./.test(at));
  if(process.env.SHOT){await op.locator('#rkw').screenshot({path:process.env.SHOT+'/v816_op.png'});await adm.locator('#a-rnk').screenshot({path:process.env.SHOT+'/v816_adm.png'})}
});

test('③ arabe : cartes, aucun mot français, nombres et noms isolés', async (t) => {
  const {page:op}=await app(t,{lang:'ar'});await op.evaluate(()=>window.__rk.me('Said'));await op.click('#b-rank');
  await op.waitForSelector('#rkw .rkc');
  assert.equal(await op.locator('#rkw .rkc').count(),4);assert.equal(await op.locator('#rkw table').count(),0,'plus de tableau');
  assert.equal(await op.locator('#rkw .rkc.me').count(),1);
  const txt=await op.innerText('#rkw');
  assert.equal(await op.evaluate(t=>window.__arFr(t,['Achraf','Zakaria','Oussama','Said']),txt),false,'aucun mot français : '+txt);
  assert.ok(/خبير/.test(txt)&&/متمكّن/.test(txt));assert.equal(await op.locator('#rkw .rkc bdi[dir="ltr"]').count(),4);
  if(process.env.SHOT)await op.locator('#rkw').screenshot({path:process.env.SHOT+'/v816_ar.png'});
});

test('⑤ noms qui se ressemblent → 🔗 Fusionner (pub/noms), puis l\'inventoriste retrouve sa place', async (t) => {
  await wipe();const adm=await adminLogin(t);await adm.evaluate(()=>{window.__rkMin=1});/* v13.6 : ces données ont 1 à 3 inventaires par personne, minimum remis à 1 */adm.on('dialog',d=>d.accept());
  const sim=await adm.evaluate(()=>{const f=window.__rk.nomSim;return [f('oussama','ousama'),f('oussama','oussama b'),f('youssef','youssef dourrachad'),f('said','saad'),f('omar','achraf'),f('mohamed','mohammed')]});
  assert.deepEqual(sim,[true,true,true,false,false,true]);
  await adm.evaluate(async H=>{window.__rk.HIST=H;await window.__rk.rkShow()},H3);
  await adm.waitForSelector('#a-rkr [data-nmj="ousama"]');assert.match(await adm.textContent('#a-rkr'),/Même personne \? « Ousama » \(1 inv\.\) et « Oussama » \(1 inv\.\)/);
  await adm.click('#a-rkr [data-nmj="ousama"]');
  await adm.waitForFunction(()=>!window.__RK.L.some(o=>o.n==='Ousama'));
const o=await adm.evaluate(()=>window.__RK.L.find(o=>o.n==='Oussama'));assert.equal(o.i,2,'2 inventaires comptés');assert.equal(o.g,350);
  assert.match(await adm.textContent('#a-rkr'),/Noms fusionnés : Ousama → Oussama/);
  await adm.waitForFunction(()=>/à jour/.test(document.getElementById('a-rki').textContent));
  // l'inventoriste qui tape « Ousama » se retrouve à la ligne d'Oussama
  const {page:op}=await app(t);await op.evaluate(()=>window.__rk.me('Ousama'));await op.click('#b-rank');
  await op.waitForSelector('#rkw tr.rkme');assert.match(await op.textContent('#rkw tr.rkme'),/Oussama/);
  // ✖ 2 personnes : la question ne revient plus ; ✖ séparer
  await adm.click('#a-rkr [data-nmu="ousama"]');await adm.waitForSelector('#a-rkr [data-nmn]');await adm.click('#a-rkr [data-nmn]');
  await adm.waitForFunction(()=>!document.querySelector('#a-rkr [data-nmj]'));
  const n=await adm.evaluate(async()=>{const r=await fetch(`http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents/pub/noms`);return (await r.json()).fields});
  assert.ok(JSON.stringify(n.no).includes('ousama|oussama'));
});
