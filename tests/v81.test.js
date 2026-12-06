// v8.1 (local) : rack CN retiré de Découpe (places vides 🚧 CN + CO1) ; écran TV : 🏭 vue plant → toucher un stock → écran TV de ce stock.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');

test('Découpe : 379 modules, CN retiré, places vides CO1 et CN sur le plan', async () => {
  const {page,browser}=await openApp({});
  try{const r=await page.evaluate(()=>({n:allMods('Découpe').length,cn:allMods('Découpe').some(m=>m.rk==='CN'),ph:[...new DOMParser().parseFromString(planHTML('Découpe',()=>''),'text/html').querySelectorAll('.pv.ph b')].map(b=>b.textContent)}));
    assert.equal(r.n,379);assert.equal(r.cn,false);assert.deepEqual(r.ph,['CN','CO1'],'CN puis CO1 à droite (plan tourné de 180°)');
    await page.click('#shops >> text=Découpe');assert.equal(await page.locator('#plan .m').count(),379);
    assert.match(await page.textContent('#plan .pv.ph >> nth=0'),/pas\s*encore\s*construit/);
  }finally{await browser.close()}
});

const data=()=>{const t=x=>Date.now()-x*60e3,shops=['Découpe','AMS','Glaçage'],mods=shops.flatMap(s=>allMods(s).map(m=>m.id)),L=[];
  allMods('Découpe').slice(0,10).forEach((m,i)=>L.push({id:m.id,st:i===3?'ecart':'ok',n:10,pre:10,nm:'Said',t0:t(30-i),t1:t(29-i)}));
  L.push({id:allMods('Découpe')[10].id,st:'encours',nm:'Said',t0:t(1)});
  allMods('AMS').forEach((m,i)=>L.push({id:m.id,st:'ok',n:10,pre:10,nm:'Omar',t0:t(60-i/4),t1:t(59.9-i/4)}));
  return {inv:{no:'INV-20261206-T81',shops,mods,open:true},L}};

test('écran TV : vue plant (statut par stock) → toucher Découpe → écran du stock → 🏭 Vue plant', async () => {
  const {page,browser}=await openApp({search:'?tv=x'});
  try{await page.waitForTimeout(800);
    await page.evaluate(`(${data})()`).then(d=>page.evaluate(d=>window.__tvSet(d.inv,d.L,[]),d));
    assert.ok(await page.isVisible('.tvsvg'),'vue plant par défaut (3 shopstocks)');
    const S=await page.evaluate(()=>window.__tvS.map(k=>[k.sh,k.st,k.st==='out'?null:k.d.pct]));
    assert.deepEqual(S,[['Découpe','run',3],['AMS','ok',100],['Glaçage','todo',0],['ZUND','out',null],['ABL','out',null]]);
    assert.equal(await page.locator('.tvsc').count(),3,'une carte par shopstock de l\'inventaire');
    assert.equal(await page.locator('svg .tvst').count(),5,'5 stocks dessinés (ZUND et ABL grisés)');
    await page.click('.tvsc[data-tvs="Découpe"]');
    assert.equal(await page.locator('#tv-pl .m').count(),379,'plan de Découpe seulement');
    assert.match(await page.textContent('#v-tv .th'),/Découpe · INV-20261206-T81/);
    const d=await page.evaluate(()=>({N:__tv.N,done:__tv.done,ec:__tv.ec,r:__tv.rank.map(x=>x.nm)}));
    assert.deepEqual(d,{N:379,done:10,ec:1,r:['Said']},'classement : seulement les opérateurs de Découpe');
    await page.click('#tv-back');assert.ok(await page.isVisible('.tvsvg'));
    await page.click('svg .tvst[data-tvs="AMS"]');assert.match(await page.textContent('#v-tv .th'),/AMS/);assert.equal(await page.evaluate(()=>__tv.rank.map(x=>x.nm).join()),'Omar');
  }finally{await browser.close()}
});

test('écran TV : inventaire d\'un seul stock → écran du stock directement, avec 🏭 Vue plant', async () => {
  const {page,browser}=await openApp({search:'?tv=x'});
  try{await page.waitForTimeout(800);
    await page.evaluate(()=>{const mods=allMods('Glaçage').map(m=>m.id);window.__tvSet({no:'INV-1',shops:['Glaçage'],mods,open:true},[{id:mods[0],st:'ok',n:5,pre:5,nm:'Ali',t0:Date.now()-6e4,t1:Date.now()}],[])});
    assert.equal(await page.isVisible('.tvsvg'),false);assert.equal(await page.locator('#tv-pl .m').count(),await page.evaluate(()=>allMods('Glaçage').length+allMods('ZUND').length),'plan Glaçage (ZUND grisé)');
    await page.click('#tv-back');assert.ok(await page.isVisible('.tvsvg'));
    assert.deepEqual(await page.evaluate(()=>window.__tvS.filter(k=>k.st!=='out').map(k=>k.sh)),['Glaçage']);
  }finally{await browser.close()}
});
