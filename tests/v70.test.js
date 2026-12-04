// v7.0 : « Où l'opérateur perd du temps » : temps par phase depuis les journaux, conseil par opérateur.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
// journal synthétique : n modules de g Galia ; cpt = comptage (s), lect = lecture (s/Galia), gap = gestes entre deux boxes (s)
function log(nm,{mods=10,g=12,cpt=15,cam=6,lect=.7,gap=3,fin=5,entre=20}){let t=1.8e12;const ev=[];
  for(let i=0;i<mods;i++){const m='GA1-A0'+i;ev.push({t,k:'show',m});t+=cpt*1000;ev.push({t,k:'pre',m,n:g});t+=cam*1000;
    for(let j=0;j<g;j++){if(j)t+=gap*1000;t+=lect*1000;ev.push({t,k:'scan',m,rt:lect*1000,g:'4000'+j})}t+=fin*1000;ev.push({t,k:'end',m,st:'ok'});t+=entre*1000}
  return {nm,op:nm,ev}}
const inv=(i)=>({d:{id:'INV-'+i,no:'INV-2026120'+i+'-AAA',shops:['Glaçage'],mods:Array(30).fill(0),open:false,mode:'libre'},M:Array.from({length:30},(_,k)=>({id:'M'+k,op:'X',nm:'X',st:'ok',n:10,t0:1.8e12+k*1e5,t1:1.8e12+k*1e5+60000}))});
test('temps par phase : comptage lent, gestes lents, équilibré', async (t) => {
  const {browser,page}=await openApp({admin:true});t.after(()=>browser.close());
  const P=await page.evaluate(([D,LG])=>{document.getElementById('v-admin').classList.remove('hide');document.getElementById('a-hist').classList.remove('hide');__hist(D);
    const btn=!!document.getElementById('a-hph');const P=__phase(LG);return {btn,R:P.R.map(c=>({nm:c.nm,n:c.n,tip:c.tip&&c.tip.k,cpt:c.U.cpt,manip:c.U.manip})),T:P.T.n}},
    [[inv(1),inv(2)],[log('nabil',{cpt:40}),log('Walid',{gap:6}),log('Said',{}),log('Lamghari',{}),log('Petit',{mods:2})]]);
  assert.ok(P.btn,'bouton « Analyser les temps par phase » avant lecture');
  const by=Object.fromEntries(P.R.map(c=>[c.nm,c]));
  assert.equal(by.Nabil.n,120);assert.equal(Math.round(by.Nabil.cpt),40);
  assert.equal(by.Nabil.tip,'cpt');assert.equal(by.Walid.tip,'manip');assert.equal(by.Said.tip,null);
  assert.equal(Math.round(by.Walid.manip*10)/10,5.4,'(11 × 6,7 s − 12 × 0,7 s) ÷ 12');
  const txt=await page.textContent('#a-hres');
  assert.match(txt,/Où l'opérateur perd du temps/);assert.match(txt,/🔢 Comptage : 40,0 s \/ module/);assert.match(txt,/Rythme équilibré/);assert.match(txt,/Petit : pas assez de données/);
  await page.click('[data-hph="Nabil"]');assert.ok(await page.isVisible('.phd'),'détail phase par phase');
  if(process.env.SHOT)await page.locator('#a-hres').screenshot({path:process.env.SHOT+'/phase.png'});
});
