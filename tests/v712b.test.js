// v7.12 (local) : ② app disponible sans réseau (service worker) ; calculs de la simulation, du contrôle qualité et de l'écran TV.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');

test('② hors ligne : la page se rouvre sans réseau', async () => {
  const {page,browser}=await openApp({sw:true});
  try{await page.waitForFunction(()=>window.__sw===1,null,{timeout:15000});assert.ok(await page.isVisible('#swok2'));
    await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await page.waitForTimeout(500);
    await page.context().setOffline(true);await page.reload();
    assert.match(await page.textContent('#ver'),/^v\d+\.\d+ · /);/* v7.13 : sans numéro en dur */await page.waitForFunction(()=>!!window.XLSX,null,{timeout:10000});
  }finally{await browser.close()}
});

test('calculs : simulation, contrôle qualité, écran TV', async () => {
  const {page,browser}=await openApp({});
  try{const r=await page.evaluate(()=>{const p={rest:30*60e3,n:3,now:Date.now()};
      const a=simTab(p,null),b=simTab(p,Date.now()+20*60e3),c=simTab(p,Date.now()-60e3);
      return {ks:a.R.map(x=>x.k),me:a.R.find(x=>x.me).k,need:b.need.k,past:c.need.past,nb:[__qcNb(5,88),__qcNb(50,3),__qcNb(1,10)],res:__qcRes(['0123','400000002','400000003'],['123','400000002','400000009'])}});
    assert.deepEqual(r.ks,[1,2,3,4,5,6]);assert.equal(r.me,3);assert.equal(r.need,5);assert.equal(r.past,1);
    assert.deepEqual(r.nb,[5,2,1]);assert.equal(r.res.ok,2);assert.deepEqual(r.res.miss,['400000003']);assert.deepEqual(r.res.extra,['400000009']);
    const d=await page.evaluate(()=>{const t=x=>Date.now()-x*60e3,L=[{id:'ZZ-Z01',st:'ok',n:10,pre:10,nm:'Said',t0:t(30),t1:t(28)},{id:'ZZ-Z02',st:'ecart',n:9,pre:10,nm:'Omar',t0:t(27),t1:t(20)},{id:'ZZ-Z03',st:'encours',nm:'Said',t0:t(5)}];
      const x=__tvData({mods:['ZZ-Z01','ZZ-Z02','ZZ-Z03','ZZ-Z04'],open:true},L,[],Date.now());return {pct:x.pct,todo:x.todo,ec:x.ec,G:x.G,r:x.rank.map(y=>y.nm),k:x.k}});
    assert.deepEqual(d,{pct:50,todo:1,ec:1,G:19,r:['Said','Omar'],k:'run'});
  }finally{await browser.close()}
});

test('④ écran TV sans inventaire : message d\'attente, en-tête masqué', async () => {
  const {page,browser}=await openApp({search:'?tv'});
  try{await page.waitForFunction(()=>/Pas d'inventaire lancé/.test(document.getElementById('v-tv').textContent));assert.ok(await page.isHidden('header'));assert.ok(await page.isHidden('#v-start'))}finally{await browser.close()}
});
