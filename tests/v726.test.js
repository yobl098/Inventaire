// v7.26 : carte admin « 🆕 Nouvel inventaire » (3 étapes, Créé par + 🎯 côte à côte, heure passée refusée, Publier · Lien · QR sur la même ligne,
// carte repliée en 1 ligne, 🎯 modifiable dès la publication) ; écran TV : chrono, vitesse de l'équipe, classement (top 3 en grand, module à côté du nom), frise.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,adminLogin,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const txt=(p,sel,re,ms=20000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});
const hmo=m=>{const d=new Date(Date.now()+m*60e3);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
let g=400726000;
async function mod(p,m,n){await p.click(`#pick-plan [data-m="${m}"]`);await count(p,n);let c=await p.evaluate(()=>+document.getElementById('c-g').textContent);
  for(let i=0;i<n;i++){await typeScan(p,'S'+(g++));await nG(p,++c)}await p.click('#b-end');await p.waitForSelector('#pick:not(.hide)')}

test('carte Nouvel inventaire (Libre) + écran TV', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.evaluate(()=>{window.__allOpen=false});
  // ① mode dans l'étape 1, une seule carte
  assert.match(await adm.textContent('#a-prepc'),/Nouvel inventaire[\s\S]*1Shopstock et mode[\s\S]*2Périmètre[\s\S]*3Lancer/);
  assert.ok(await adm.isVisible('#a-prepc #a-mode'));
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  assert.match(await adm.textContent('#a-list'),/✓ Libre \(tous\) · 7 modules/);
  // ③ Lien et QR grisés avant publication, sur la même ligne que Publier
  assert.ok(await adm.evaluate(()=>{const r=document.querySelector('#a-pub').parentElement;return r.querySelectorAll('.plk.off').length===2}));
  await adm.click('#a-plink [data-act="send"]');assert.match(await adm.textContent('#a-err'),/Publier/);
  if(process.env.SHOT)await adm.locator('#a-prepc').screenshot({path:process.env.SHOT+'/v726_prep.png'});
  // ② heure déjà passée refusée
  await adm.fill('#a-by','Younes');await adm.setChecked('#a-appr',false);await adm.fill('#a-obj',hmo(-20));await adm.click('#a-pub');
  await txt(adm,'#a-pubi',/est déjà passé/);assert.equal(await adm.evaluate(()=>!!__on.S().adm.on),false);
  const O=hmo(180);await adm.fill('#a-obj',O);await adm.click('#a-pub');await txt(adm,'#a-pubi',/publié|En ligne/);
  // ④ repliée en 1 ligne + Mettre à jour · Lien · QR ; 🎯 visible et modifiable dans le Statut avant le 1er module
  await txt(adm,'#a-prept',new RegExp(`✓ En ligne · ZUND · 7 mod\\. · 🎯 ${O}`));
  assert.equal(await adm.locator('#a-qlinks .plr button').count(),3);assert.equal(await adm.locator('#a-qlinks .plk.off').count(),0);
  await adm.waitForSelector('#a-dash:not(.hide)');await txt(adm,'#a-finw',new RegExp(`🎯 ${O}`));
  await adm.click('#a-finw [data-obj]');const O2=hmo(240);await adm.fill('#a-objE',O2);await adm.click('#a-objok');await txt(adm,'#a-prept',new RegExp(`🎯 ${O2}`));
  if(process.env.SHOT){await adm.evaluate(()=>scrollTo(0,0));await adm.screenshot({path:process.env.SHOT+'/v726_adm.png',fullPage:true})}
  // 📺 TV
  const L=await linkOf(adm,'Libre (tous)'),said=await operator(t,L,'Said'),omar=await operator(t,L,'Omar');
  await mod(said,'ZZ-Z01',2);await mod(omar,'ZZ-Z02',1);await said.click('#pick-plan [data-m="ZZ-Z03"]');await count(said,4);
  const href=await adm.getAttribute('#a-tvl','href');const {page:tv}=await app(t,{search:href.slice(href.indexOf('?'))});await tv.setViewportSize({width:1280,height:720});
  await txt(tv,'#v-tv',/Vitesse moyenne de l'équipe/);/* v10.4 */await txt(tv,'#v-tv',/Said[\s\S]*📍 ZZ-Z03 · 4 boxes/);await txt(tv,'#v-tv',/Omar\s*✅ ZZ-Z02/);
  assert.equal(await tv.locator('.tvop.top').count(),2,'top 3 en grand');
  const c1=await tv.textContent('#tv-chr');assert.match(c1,/^\d\d:\d\d:\d\d$/);await tv.waitForFunction(c=>document.getElementById('tv-chr').textContent!==c,c1,{timeout:5000});
  await txt(tv,'#v-tv',new RegExp(`Frise[\\s\\S]*🚀 Départ[\\s\\S]*🎯 Target\\s*${O2}`)/* v9.2 : heure dans une carte */);
  assert.doesNotMatch(await tv.textContent('#v-tv'),/Derniers modules/);
  // frise hors base : en avance / en retard
  const F=await tv.evaluate(()=>{const n=Date.now(),m=60e3,f=(o)=>window.__tvFrise({start:n-20*m,k:'run',obj:o},{fin:n+10*m},n).replace(/<[^>]+>/g,'');return [f(n+40*m),f(n)]});
  assert.match(F[0],/✅ 30 min d'avance sur le target[\s\S]*Départ[\s\S]*Target[\s\S]*Arrivée prévue/);assert.doesNotMatch(F[0],/Maintenant/)/* v9.2 : plus d'heure « Maintenant » */;assert.match(F[1],/⚠️ 10 min de retard sur le target/);
  if(process.env.SHOT)await tv.screenshot({path:process.env.SHOT+'/v726_tv.png'});
});

test('Réparti : une ligne par opérateur avec Lien · QR', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.click('#a-mode [data-v="reparti"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-plan [data-m="ZZ-Z01"]');await adm.click('#a-add');
  await adm.click('#a-plan [data-m="ZZ-Z02"]');await adm.click('#a-add');
  assert.equal(await adm.locator('#a-plinks .plo').count(),2);assert.match(await adm.textContent('#a-plinks'),/User 1 · 1 mod\.[\s\S]*User 2 · 1 mod\./);
  assert.equal(await adm.textContent('#a-plink'),'');
});
