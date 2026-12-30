// v6.13 : historique des inventaires (admin).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('historique : inventaire publié + module validé → ligne, graphique, détail opérateur', async (t) => {
  const adm=await adminLogin(t);
  assert.ok(await adm.isVisible('#a-hist'));
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Amar');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);for(const g of ['S400613001','S400613002'])await typeScan(a,g);await nG(a,2);
  await a.waitForTimeout(1200);await a.click('#b-end');await a.waitForSelector('#pick:not(.hide)');
  await adm.waitForFunction(()=>/validé/.test(document.getElementById('a-mlist').textContent),null,{timeout:15000});
  await adm.click('#a-hload');await adm.waitForSelector('#a-hres table',{timeout:20000});
  const tx=await adm.textContent('#a-hres');
  assert.match(tx,/Pas encore d'inventaire de plus de 100 Galia/);assert.match(tx,/ZUND/);
  const row=await adm.textContent('#a-hres tr[data-hi]');assert.match(row,/1\/7/);assert.match(row,/ZUND/);
  await adm.click('#a-hres tr[data-hi]');await adm.waitForSelector('#a-hres tr.hdet');
  assert.match(await adm.textContent('#a-hres tr.hdet'),/👤 Amar : 1 module · 2 Galia/);
  assert.ok(await adm.isVisible('#a-hxls'));
  if(process.env.SHOT)await adm.locator('#a-hist').screenshot({path:process.env.SHOT+'/hist.png'});
});
test('KPI : convergence équipe, niveaux et tendance par opérateur (données injectées)', async (t) => {
  const {openApp}=require('./harness');const {browser,page}=await openApp({admin:true});t.after(()=>browser.close());
  const T=Date.UTC(2026,11,1,8),mk=(day,mods)=>({d:{id:'INV-'+day,no:'INV-202612'+day+'-T'+day,shops:['AMS'],mods:mods.map(m=>m.id),open:false,mode:'libre'},
    M:mods.map((m,i)=>({id:m.id,op:m.op,nm:m.op,st:'ok',n:m.n,pre:m.n,t0:T+day*864e5+i*1000,t1:T+day*864e5+i*1000+m.s*1000*m.n}))});
  // Rapide : 3 s/Galia ; Lent : 8 s/Galia puis 6 s/Galia ; Nouveau : 20 Galia seulement
  const D=[mk(1,[{id:'AA1-A01',op:'Rapide',n:60,s:3},{id:'AA1-A02',op:'Lent',n:60,s:8}]),mk(2,[{id:'AA1-A01',op:'rapide',n:60,s:3},{id:'AA1-A02',op:'Lent',n:60,s:6},{id:'AA1-A03',op:'Nouveau',n:20,s:5}])];
  await page.evaluate(D=>{document.querySelectorAll('section').forEach(s=>s.classList.add('hide'));document.getElementById('v-admin').classList.remove('hide');document.getElementById('a-hist').classList.remove('hide');__hist(D,'Lent')},D);
  const tx=await page.textContent('#a-hres');
  assert.match(tx,/KPI inventaire · 2 inventaires/);assert.match(tx,/vitesse moyenne/);/* v10.4 */
  const rows=await page.$$eval('#a-hres tr[data-hop]',r=>r.map(x=>x.textContent.replace(/\s+/g,' ')));
  assert.equal(rows.length,2);assert.match(rows[0],/^\s*Rapide\s*3,0/);assert.match(rows[0],/120\s*2 inv/);assert.match(rows[0],/⭐/);/* v10.3 : 3,0 s = Élite ; v13.6 : 3,0 s = Expert (Élite < 3 s) */
  assert.match(rows[1],/Lent\s*7,0/);assert.match(rows[1],/▼ 8,0→6,0/);assert.match(rows[1],/🎓/);/* v13.6 : 7 s = À former (> 5 s) */
  assert.match(tx,/Nouveau : pas assez de données/);
  assert.ok(await page.isVisible('#a-hres tr.hdet svg'));assert.match(await page.textContent('#a-hres tr.hdet'),/seuil Expert 4,0 s/);
});
