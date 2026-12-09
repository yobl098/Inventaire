// v9.4 : caméra allumée → l'écran se place tout seul pour la montrer en entier (avant : elle s'ouvrait en bas, il fallait glisser l'écran)
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count}=require('./harness');
test('caméra visible en entier dès qu\'elle s\'allume (petit écran)', async (t) => {
  const a=await openApp({camera:true});t.after(()=>a.browser.close());const p=a.page;await p.setViewportSize({width:390,height:640});
  await startInventory(p,{shop:'ABL'});await count(p,1);await p.evaluate(()=>{document.documentElement.style.overflowAnchor='none';document.body.style.overflowAnchor='none';const f=HTMLElement.prototype.focus;HTMLElement.prototype.focus=function(){f.call(this,{preventScroll:true})};scrollTo(0,0)});/* comme l'iPhone : ni recadrage automatique ni défilement au focus du champ */
  await p.click('#b-cam');await p.waitForSelector('#camw:not(.hide)');
  await p.waitForFunction(()=>{const r=document.getElementById('camw').getBoundingClientRect();return r.top>=0&&r.top<innerHeight/3},null,{timeout:5000});
  const r=await p.evaluate(()=>{const r=document.getElementById('camw').getBoundingClientRect();return {top:r.top,h:innerHeight}});
  assert.ok(r.top>=0&&r.top<r.h/3,`caméra en haut de l'écran (top ${r.top})`);
});
