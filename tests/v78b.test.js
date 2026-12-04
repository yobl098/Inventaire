// v7.8 : ⑥ fiche de formation d'un opérateur (image) : s/Galia vs équipe, convergence, phases, conseils (données fictives, sans base).
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
function log(nm,{mods=10,g=12,cpt=15,cam=6,lect=.7,gap=3,fin=5,entre=20}){let t=1.8e12;const ev=[];
  for(let i=0;i<mods;i++){const m='GA1-A0'+i;ev.push({t,k:'show',m});t+=cpt*1000;ev.push({t,k:'pre',m,n:g});t+=cam*1000;
    for(let j=0;j<g;j++){if(j)t+=gap*1000;t+=lect*1000;ev.push({t,k:'scan',m,rt:lect*1000,g:'4000'+j})}t+=fin*1000;ev.push({t,k:'end',m,st:'ok'});t+=entre*1000}
  return {nm,op:nm,ev}}
// inventaire i : Nabil (lent, s/Galia qui baisse) et Said (rapide), 60 Galia chacun
const inv=i=>({d:{id:'INV-'+i,no:'INV-2026120'+i+'-AAA',shops:['Glaçage'],mods:Array(12).fill(0),open:false,mode:'libre'},
  M:Array.from({length:12},(_,k)=>{const nb=k<6,t0=1.8e12+i*864e5+k*1e6;return {id:'M'+k,op:nb?'Nabil':'Said',nm:nb?'Nabil':'Said',st:'ok',n:10,t0,t1:t0+(nb?(110-i*10):40)*1000}})});
test('fiche de formation : image avec ses chiffres et ses conseils', async (t) => {
  const {browser,page}=await openApp({admin:true});t.after(()=>browser.close());
  await page.evaluate(([D,LG])=>{document.getElementById('v-admin').classList.remove('hide');document.getElementById('a-hist').classList.remove('hide');__hist(D,'Nabil');__phase(LG)},
    [[inv(1),inv(2),inv(3)],[log('Nabil',{cpt:40,gap:6}),log('Said',{})]]);
  await page.click('[data-fiche="Nabil"]');await page.waitForSelector('#a-hres img[alt^="Fiche de formation de Nabil"]');
  assert.ok(await page.isVisible('#a-fshare'));
  const sz=await page.evaluate(()=>{const i=document.querySelector('#a-hres img');return [i.naturalWidth,i.naturalHeight]});assert.equal(sz[0],800);assert.ok(sz[1]>1000&&sz[1]<1400,String(sz[1]));
  const tips=await page.evaluate(()=>__fiche('Nabil'));
  assert.deepEqual(tips.slice(0,2).sort(),['cpt','manip']);
  if(process.env.SHOT)await page.locator('#a-hres img').screenshot({path:process.env.SHOT+'/fiche.png'});
});
