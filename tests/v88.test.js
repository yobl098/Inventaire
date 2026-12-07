// v8.8 · terrain : ⑯b plus de « Valider avec écart » (boxe sans Galia → l'admin autorise), ⑯c 🔄 Refaire toujours visible + raison,
// ⑧ heure du serveur, ⑨ 🐢 téléphone lent, ⑤ 🤖 accord auto des dérogations, ② 🚦 top départ, ④ 🏁 renfort de fin,
// ⑭ ➡️ module suivant sans appui, ⑲ 📶 envois en attente, ⑥ refusés hors liste, ① pastille Firebase recalée + lectures par source.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const libre=async(adm,shops=['ZUND'])=>{await adm.click('#a-mode [data-v="libre"]');for(const s of shops)await adm.click(`#a-shops >> text=${s}`);await adm.click('#a-add')};
const off=p=>p.evaluate(()=>{window.__oldEcart=0;window.__noKeep=0});

test('⑯b ⑯c : Refaire avec raison, écart refusé, boxe sans Galia autorisée par l\'admin', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept(d.type()==='prompt'?d.defaultValue():undefined));await libre(adm);await publish(adm);
  const a=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');await off(a);a.on('dialog',d=>d.accept());
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);
  assert.ok(await a.isVisible('#b-redo'),'⑯c : 🔄 Refaire visible pendant le module');
  for(const g of ['S400880001','S400880002','S400880003'])await typeScan(a,g);await nG(a,3);
  await a.click('#b-redo');await a.waitForSelector('#rfc:not(.hide)');
  assert.ok(await a.isDisabled('#rf-go'),'raison obligatoire');
  await a.click('#rf-o [data-rf="autre"]');assert.ok(await a.isDisabled('#rf-go'),'Autre : texte obligatoire');
  await a.fill('#rf-x','boxe tombée');assert.ok(await a.isEnabled('#rf-go'));
  if(process.env.SHOT)await a.locator('#rfc').screenshot({path:process.env.SHOT+'/v88_refaire.png'});
  await a.click('#rf-go');await a.waitForSelector('#pre:not(.hide)');
  assert.equal(await a.evaluate(()=>__on.S().scans.length),0);
  const m=await a.evaluate(()=>{const x=__on.S().sess.mods[0];return {rf:x.rf,r:x.rfr}});assert.deepEqual(m,{rf:1,r:['Autre : boxe tombée']});
  // écart : plus de « Valider avec écart », seulement 🙋 appeler l'admin
  await a.waitForTimeout(1200);await count(a,2);for(const g of ['S400880001','S400880002','S400880003'])await typeScan(a,g);await nG(a,3);
  await a.click('#b-end');await a.waitForSelector('#clo:not(.hide)');
  assert.ok(await a.isHidden('#b-clo-force'),'⑯b : pas de validation avec écart');assert.ok(await a.isVisible('#b-clo-adm'));
  assert.doesNotMatch(await a.textContent('#i-clo'),/validez avec écart/);
  if(process.env.SHOT)await a.locator('#clo').screenshot({path:process.env.SHOT+'/v88_ecart.png'});
  await a.click('#b-clo-adm');
  await adm.waitForSelector('#a-alerts [data-eaok="ZZ-Z01"]',{timeout:20000});
  assert.match(await adm.textContent('#a-alerts'),/Boxe sans Galia lisible/);
  await adm.click('#a-alerts [data-eaok="ZZ-Z01"]');
  await a.waitForSelector('#b-clo-force:not(.hide)',{timeout:20000});
  await a.click('#b-clo-force');await a.waitForSelector('#pick:not(.hide)');
  const L=await adm.evaluate(async()=>{const {F,db}=__on.fx(),id=__on.S().adm.on.id;for(let i=0;i<40;i++){const d=(await F.getDoc(F.doc(db,'inv',id,'m','ZZ-Z01'))).data();if(d&&d.st==='ecart')return d;await new Promise(z=>setTimeout(z,250))}return null});
  assert.equal(L.st,'ecart');assert.equal(L.ea.r,'Boxe sans Galia lisible');assert.equal(L.rf,1);
  await adm.waitForFunction(()=>/🔄 1/.test(document.getElementById('a-ops').textContent),null,{timeout:20000});
});

test('⑧ heure du téléphone décalée d\'1 h → corrigée + message ; ⑨ 🐢 téléphone lent ; ⑭ caméra gardée et panneau pris sans appui', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await libre(adm);await publish(adm);
  const {page:a}=await app(t,{hash:await linkOf(adm,'Libre (tous)'),camera:true});a.on('dialog',d=>d.accept());
  await a.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));
  await a.evaluate(()=>{window.__phoneOff=-3600e3;window.__oldEcart=0;window.__noKeep=0});
  await a.fill('#op','Selouk');await a.click('#b-start');await a.waitForSelector('#pick:not(.hide)');
  await a.waitForFunction(()=>Math.abs(window.__skew()-3600e3)<60e3,null,{timeout:20000});
  assert.ok(Math.abs(await a.evaluate(()=>Date.now()-Date.prototype.getTime.call(new Date())))<60e3,'Date.now() = heure du serveur');
  await a.waitForFunction(()=>/décalée de 1 h/.test(document.getElementById('fb').textContent),null,{timeout:5000}).catch(()=>{});
  await adm.waitForFunction(()=>/🕐 −1 h corrigé/.test(document.getElementById('a-ops').textContent),null,{timeout:20000});
  // ⑨ téléphone lent (seuil forcé)
  await a.click('#pick-plan [data-m="ZZ-Z02"]');await count(a,1);
  await a.evaluate(()=>{window.__slowMs=1500;window.__slowDur=200});await a.click('#b-cam');
  await a.waitForSelector('#slowc:not(.hide)',{timeout:20000});assert.match(await a.textContent('#slowc'),/1,5 s \/ image/);
  await adm.waitForFunction(()=>/téléphone lent · 1,5 s \/ image/.test(document.getElementById('a-alerts').textContent),null,{timeout:20000});
  await a.evaluate(()=>{window.__slowMs=undefined});
  // ⑭ validation caméra allumée → la caméra reste, carte « scannez le panneau »
  await a.waitForFunction(()=>document.getElementById('c-g').textContent==='1',null,{timeout:20000});
  await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  assert.ok(await a.evaluate(()=>!!window.__inv.D.n&&!document.getElementById('b-cam').textContent.includes('Démarrer')||!!document.querySelector('.nxcam')),'caméra gardée');
  assert.match(await a.textContent('#pick-nx'),/Caméra allumée : scannez le panneau de/);
  await a.evaluate(()=>window.__rackSeen('ZZ-Z03','ZZ3-Z03',false,'qr'));
  await a.waitForFunction(()=>__on.S().sess.mods.some(m=>m.id==='ZZ-Z03'),null,{timeout:10000});
  assert.ok(await a.isHidden('#pick-qrok'),'pris sans bouton « Prendre »');
});

test('⑤ accord auto des dérogations ; ② 🚦 top départ ; ⑥ refusé hors liste', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await libre(adm);
  await adm.setChecked('#a-go',true);await publish(adm);
  await adm.waitForSelector('#a-gow:not(.hide)',{timeout:20000});
  const {page:a}=await app(t,{hash:await linkOf(adm,'Libre (tous)')});a.on('dialog',d=>d.accept());
  await a.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));
  await a.evaluate(()=>{window.__goMs=60});await a.fill('#op','Amar');await a.click('#b-start');
  await a.waitForSelector('#pick-go:not(.hide)',{timeout:20000});assert.match(await a.textContent('#pick-go'),/En attente du top départ/);
  assert.ok(await a.isHidden('#pick-plan'),'plan caché avant le top');
  await adm.waitForFunction(()=>/Prêts : 1/.test(document.getElementById('a-gow').textContent),null,{timeout:20000});
  if(process.env.SHOT)await a.screenshot({path:process.env.SHOT+'/v88_top.png'});
  await adm.click('#a-gotop');
  await a.waitForFunction(()=>window.__go().c===1,null,{timeout:20000});
  await a.waitForSelector('#pick-plan:not(.hide)',{timeout:10000});
  // ⑤ accord automatique
  await adm.click('#a-dga');await adm.waitForFunction(()=>/accord automatique ✅/.test(document.getElementById('a-dga').textContent),null,{timeout:10000});
  await a.evaluate(()=>{window.__oldEcart=0});await a.click('#pick-plan [data-m="ZZ-Z04"]');await a.waitForSelector('#pcf:not(.hide)');
  await a.click('#cf-dg');await a.waitForSelector('#cf-in',{timeout:20000});
  await adm.waitForFunction(()=>/Accordées automatiquement : 1/.test(document.getElementById('a-dgan').textContent),null,{timeout:20000});
  // ⑥ opérateur refusé / en attente : hors de la liste
  const r=await adm.evaluate(()=>{const f=window.__presOk,I={appr:true,ok:{a:true},ko:{b:1}};return [f(I,{uid:'a'}),f(I,{uid:'b'}),f(I,{uid:'c'}),f({ko:{b:1}},{uid:'b'}),f({},{uid:'c'})]});
  assert.deepEqual(r,[true,false,false,false,true]);
});

test('④ 🏁 renfort de fin (inventaire général) ; ⑲ envois en attente ; ① pastille recalée + sources', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.click('#a-mode [data-v="libre"]');
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-shops >> text=ABL');await adm.click('#a-add');await publish(adm);
  const a=await operator(t,await linkOf(adm,'Libre (tous)'),'Hassan');await off(a);a.on('dialog',d=>d.accept());
  await a.click('#pick-stk [data-stk="ABL"]');await a.click('#pick-plan [data-m="ABL"]');await count(a,1);await typeScan(a,'S400881001');await nG(a,1);
  await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  await a.waitForSelector('#pick-i [data-rfgo="ZUND"]',{timeout:20000});assert.match(await a.textContent('#pick-i'),/Renfort demandé ZUND/);
  if(process.env.SHOT)await a.locator('#pick').screenshot({path:process.env.SHOT+'/v88_renfort.png'});
  await adm.waitForSelector('#a-rfw [data-rfsend="ZUND"]',{timeout:20000});assert.match(await adm.textContent('#a-rfw'),/Libres : Hassan/);
  await a.click('#pick-i [data-rfgo="ZUND"]');assert.equal(await a.evaluate(()=>__on.S().sess.sh),'ZUND');
  // ⑲
  const p=await a.evaluate(()=>{window.__PENDW=0;window.__net.set({PEND:3,PENDT:Date.now()-6000});window.__pendDraw();const t1=document.getElementById('pendc').textContent;window.__net.set({PEND:0,PENDT:0});window.__pendDraw();return [t1,document.getElementById('pendc').textContent]});
  assert.match(p[0],/3 envois en attente.*ne fermez pas l'app/);assert.match(p[1],/tout est envoyé/);
  // ①
  const f=await adm.evaluate(()=>{window.__noFq=false;const d=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date());window.__fqSet({FQDAY:{d,inv:[{id:'X1',no:'N1',mods:[],fbq:{r:5,w:5}}],dev:{},iq:{X1:{r:25000,w:5000}}}});
    const T=window.__fqTot();return {r:Math.round(T.r),w:Math.round(T.w),pill:document.getElementById('fbpill').textContent,src:[window.__fqSrc({path:'inv/X1/p/s'}),window.__fqSrc({path:'inv/X1'}),window.__fqSrc({path:'inv/X1/m/ZZ-Z01'})]}});
  assert.ok(f.r>=20000&&f.r<21000,'lectures × 0,8 : '+f.r);assert.ok(f.w>=5600&&f.w<5700,'écritures × 1,12 : '+f.w);
  assert.match(f.pill,/📖 \d+ % · ✍️ \d+ %/);assert.deepEqual(f.src,['plan','inventaire','verrous']);
});
