// v6.9 : le plan en direct se centre sur la zone qui a le plus de modules en cours.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('plan en direct centré sur les modules en cours ; glisser à la main arrête le suivi ; 🎯 recentre', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=AMS');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');
  const ids=await adm.evaluate(()=>[...document.querySelectorAll('#a-splan [data-m]')].map(e=>{const r=e.getBoundingClientRect();return {id:e.dataset.m,x:r.left,y:r.top,x2:r.right}}));
  // trois modules voisins à droite du plan
  const right=ids.filter(m=>!/x/.test(m.id)).sort((a,b)=>b.x2-a.x2||a.y-b.y).slice(0,3).map(m=>m.id);
  for(const [i,id] of right.entries()){const a=await operator(t,h,'Op'+i);await a.evaluate(id=>document.querySelector(`#pick-plan [data-m="${id}"]`).click(),id);await a.waitForSelector('#pre:not(.hide)')}
  for(let i=0;i<4;i++)await adm.click('#spz-in').catch(()=>{});
  await adm.evaluate(()=>{const d=document.getElementById('a-splanw');d.open=false});await adm.evaluate(()=>{document.getElementById('a-splanw').open=true});
  await adm.waitForFunction(n=>document.querySelectorAll('#a-splan [data-m].s').length===n,right.length);
  const vis=()=>adm.evaluate(ids=>{const p=document.querySelector('#a-splan .plan'),pr=p.getBoundingClientRect();return ids.filter(id=>{const r=document.querySelector(`#a-splan [data-m="${id}"]`).getBoundingClientRect();return r.left>=pr.left-1&&r.right<=pr.right+1&&r.top>=pr.top-1&&r.bottom<=pr.bottom+1}).length},right);
  await adm.waitForFunction(()=>document.querySelector('#a-splan .plan').scrollLeft>0);
  assert.equal(await vis(),right.length,'les modules en cours sont visibles');
  assert.match(await adm.textContent('#spz-i'),/Centré sur la zone la plus active \(3 modules en cours\)/);
  if(process.env.SHOT)await adm.locator('#a-splanw').screenshot({path:process.env.SHOT+'/center.png'});
  await adm.evaluate(()=>{const p=document.querySelector('#a-splan .plan');p.dispatchEvent(new Event('pointerdown',{bubbles:true}));p.scrollLeft=0;p.scrollTop=0});
  /* v9.6 : attendre le message (machine chargée pendant la suite complète) */await adm.waitForFunction(()=>/Plan déplacé à la main/.test(document.getElementById('spz-i').textContent),null,{timeout:10000});
  await adm.click('#spz-c');
  assert.equal(await vis(),right.length);
});
