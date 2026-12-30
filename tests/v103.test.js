// v10.3 : ① 🧮 Simulateur et 📦 Consolidation visibles sur leur page pendant un inventaire ; ② niveau 💎 Élite < 4 s (النخبة) ;
// ③ notion « écart » supprimée (plus d'accord admin : scannés = comptés, sinon refaire) ; ④ design homogène de l'admin (body.ck2).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const H=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const menu=async(p,pg)=>{await p.click('#ck-burger');await p.waitForSelector('#ck-dw:not(.hide)');await p.click(`#ck-pan [data-ckp="${pg}"]`);await p.waitForSelector('#ck-dw.hide',{state:'attached'})};
const shown=(p,id)=>p.evaluate(i=>{const e=document.getElementById(i);return !!e&&!e.classList.contains('pgx')&&!e.classList.contains('hide')&&e.offsetParent!==null},id);

test('pastille, cache, seuils et plus aucune notion « écart » visible', () => {
  assert.match(H,/<span class="ver" id="ver">v1[0-9]\.\d+ · \d\d\/12\/2026<\/span>/);/* v10.4 / v10.5 : version et date suivantes */
  assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[0-9]\.\d+/);
  assert.match(H,/KPI_LV=\[3,4,5\]/);assert.match(H,/SC_LV=\[3,4,5\]/);/* v13.6 : seuils 3 / 4 / 5 */
  for(const re of [/Valider avec écart/,/Autoriser l'écart/,/Écart net/,/Écart dans/,/'Écarts'/,/<th>Écarts<\/th>/,/Zéro écart/,/% écart/,/écart autorisé \(admin\)/])
    assert.doesNotMatch(H.replace(/\/\*[\s\S]*?\*\//g,''),re,String(re));/* commentaires du code exclus */
});

test('💎 Élite < 4 s : niveaux, classement, arabe', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true,v103:true});
  const L=await adm.evaluate(()=>[2.9,3,3.9,4,5,5.1].map(s=>/* v13.6 */window.__ck.lvl(s)[1]));
  assert.deepEqual(L,['💎 Élite','⭐ Expert','⭐ Expert','✅ Confirmé','✅ Confirmé','🎓 À former']);
  assert.match(H,/'💎 Élite','💎 النخبة'/);assert.match(H,/💎 Élite · bravo !\$\/,'💎 النخبة · برافو !'/);
});

test('pages Simulateur et Consolidation pendant un inventaire + design homogène', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true,v103:true});adm.on('dialog',d=>d.accept());
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  await adm.waitForSelector('#ck:not(.hide)',{timeout:20000});
  assert.ok(await adm.evaluate(()=>document.body.classList.contains('ck2')),'design homogène actif');
  await menu(adm,'simu');assert.ok(await shown(adm,'a-simu'),'simulateur visible pendant l\'inventaire');
  await menu(adm,'cons');assert.ok(await shown(adm,'a-consc'),'consolidation visible pendant l\'inventaire');
  const st=await adm.evaluate(()=>{const b=document.querySelector('#a-consc h2');return getComputedStyle(b).textTransform});assert.equal(st,'uppercase');
  if(process.env.SHOT)await adm.screenshot({path:process.env.SHOT+'/v103_cons.png'});
});

test('scannés ≠ comptés : plus d\'accord admin, seulement reprendre / refaire', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true,v103:true});adm.on('dialog',d=>d.accept());
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const a=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');a.on('dialog',d=>d.accept());
  await a.evaluate(()=>{window.__noKeep=0;window.__oldEcart=0});
  await adm.waitForSelector('#a-gow:not(.hide)',{timeout:20000});await adm.click('#a-gotop');await a.waitForSelector('#pick-plan:not(.hide)',{timeout:20000});/* 🚦 top départ */
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,3);
  for(const g of ['S400103001','S400103002'])await typeScan(a,g);await nG(a,2);
  await a.click('#b-end');await a.waitForSelector('#clo:not(.hide)');
  assert.ok(await a.isHidden('#b-clo-force'),'pas de validation forcée');assert.ok(await a.isHidden('#b-clo-adm'),'pas d\'appel « boxe sans Galia »');
  assert.ok(await a.isVisible('#b-clo-redo'));assert.ok(await a.isVisible('#b-clo-rec'));
  const tx=await a.textContent('#i-clo');assert.match(tx,/ZZ-Z01 : 2 scannés ≠ 3 comptés/);assert.doesNotMatch(tx,/[ée]cart/i);
  if(process.env.SHOT)await a.locator('#clo').screenshot({path:process.env.SHOT+'/v103_clo.png'});
});
