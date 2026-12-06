// v7.6 : prévision de fin dans « Statut inventaire » (admin) + % d'avancement gardé.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
async function mod(op,m,g,n){await op.click(`#pick-plan [data-m="${m}"]`);await count(op,1);await typeScan(op,g);await nG(op,n);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)')}
test('prévision : attente de 3 modules, puis heure de fin, frise, rythme, +1 opérateur ; % d\'avancement', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const op=await operator(t,await linkOf(adm,'Libre (tous)'),'Tarik');
  await mod(op,'ZZ-Z01','S400760001',1);
  await adm.waitForFunction(()=>/En cours · 1 \/ 7/.test(document.getElementById('a-badge').textContent));
  assert.match(await adm.textContent('#a-sbari'),/14 %\s*d'avancement · 1 \/ 7 modules/);
  /* v7.25 : la fin prévue est dans la case bleue du tableau de bord (#a-finw) */assert.match(await adm.textContent('#a-finw'),/Calcul après 2 modules validés de plus/);
  await mod(op,'ZZ-Z02','S400760002',2);await mod(op,'ZZ-Z03','S400760003',3);
  await adm.waitForFunction(()=>/En cours · 3 \/ 7/.test(document.getElementById('a-badge').textContent));
  const tx=await adm.textContent('#a-prev');
  assert.match(await adm.textContent('#a-finw'),/Fin prévue\s*\d\d:\d\d\s*encore ≈ \d+ min/);assert.match(tx,/Rythme : 1 module \/ /);assert.match(tx,/1 opérateur actif/);assert.match(tx,/Avec 1 opérateur de plus : fin vers \d\d:\d\d/);
  const p=await adm.evaluate(()=>window.__prev);assert.equal(p.n,1);assert.ok(p.fin>Date.now()&&p.plus<p.fin);
  if(process.env.SHOT)await adm.locator('#a-statut').screenshot({path:process.env.SHOT+'/prev.png'});
});
test('prévision : calcul (4 à faire, 1 en cours, 2 actifs) et tendance vs 5 min avant', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const r=await adm.evaluate(()=>{const now=Date.parse('2026-12-04T10:00:00'),T=m=>({toMillis:()=>now-m*60e3});
    const st={k:'run',todo:3,start:now-20*60e3},L=[{id:'ZZ-Z01',st:'ok',t0:T(20),t1:T(18),nm:'a'},{id:'ZZ-Z02',st:'ok',t0:T(18),t1:T(16),nm:'b'},{id:'ZZ-Z03',st:'ok',t0:T(10),t1:T(8),nm:'a'},{id:'ZZ-Z04',st:'encours',t0:T(1),nm:'b'}];
    return window.__prevT(st,L,[{nm:'a',op:'a',la:T(1)}],now)});
  assert.equal(r.n,2);assert.equal(Math.round(r.avg/1000),120);assert.equal(Math.round(r.rest/1000),(3*120+60)/2);
});
