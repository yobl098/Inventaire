// v9.6 · rechargement en plein inventaire (incident Glaçage du 11/12/2026 : « il a switché vers FR et c'est bloqué ») :
// avant, la langue était lue APRÈS le premier affichage → erreur « LANG before initialization », démarrage arrêté (écran français, FR / 🔄 morts)
const {test}=require('node:test'),assert=require('node:assert/strict');const {openApp}=require('./harness');
const now=Date.now(),base={dup:0,nok:0,loc:'',op:'Zak',mode:'auto'};
const ST={
  scan:{...base,scans:[{g:'400900001',e:'GA1-A01',t:now,src:'qr'}],sess:{shop:'Glaçage',rack:'Tous',op:'Zak',start:now-6e4,end:null,mods:[{id:'GA1-A01',st:'todo',pre:3}],cur:0}},
  compter:{...base,scans:[],sess:{shop:'Glaçage',rack:'Tous',op:'Zak',start:now-6e4,end:null,mods:[{id:'GA1-A02',st:'todo'}],cur:0}},
  deux:{...base,scans:[{g:'400900002',e:'GA1-A01',t:now,src:'qr'}],sess:{shop:'Glaçage',rack:'Tous',op:'Zak',start:now-6e4,end:null,mods:[{id:'GA1-A01',st:'ok',pre:1},{id:'GA1-A02',st:'todo'}],cur:-1}},
  fini:{...base,scans:[{g:'400900003',e:'GA1-A01',t:now,src:'qr'}],sess:{shop:'Glaçage',rack:'Tous',op:'Zak',start:now-6e4,end:now,mods:[{id:'GA1-A01',st:'ok',pre:1}],cur:-1}},
  vide:{...base,scans:[]}};
async function open9(storage,lang){const a=await openApp({storage,lang});await a.page.addInitScript(()=>{window.__oldUI=0;window.__old12=1/* v12.0 : affichage v9 ; nouveau parcours = v120 */});await a.page.reload();await a.page.waitForTimeout(700);return a}
for(const lang of ['ar','fr'])for(const [k,st] of Object.entries(ST))test(`rechargement (${lang}, ${k}) : démarrage complet, langue appliquée, boutons FR / 🔄 actifs`,async t=>{
  const {page,browser,errors}=await open9(st,lang);t.after(()=>browser.close());
  await page.reload();await page.waitForTimeout(700);/* 2e rechargement = comme l'iPhone qui recharge Safari */
  const r=await page.evaluate(()=>({lg:!!document.getElementById('lang').onclick,rf:!!document.getElementById('rfr').onclick,dir:document.getElementById('v-scan').dir}));
  assert.deepEqual(errors,[],'aucune erreur au démarrage');assert.ok(r.lg&&r.rf,'boutons FR / 🔄 actifs');assert.equal(r.dir,lang==='ar'?'rtl':'','langue appliquée');
});
test('FR touché en plein module : confirmation ; Annuler = rien ne change ; OK = langue changée, module repris, scans gardés',async t=>{
  const {page,browser,errors}=await open9(ST.scan,'ar');t.after(()=>browser.close());
  let msg='';page.once('dialog',d=>{msg=d.message();d.dismiss()});await page.click('#lang');await page.waitForTimeout(300);
  assert.match(msg,/تبدّل اللغة/,'confirmation en arabe');assert.equal(await page.evaluate(()=>localStorage.getItem('inv_lang')),'ar','Annuler : langue gardée');
  page.once('dialog',d=>d.accept());await Promise.all([page.waitForEvent('load'),page.click('#lang')]);await page.waitForTimeout(700);
  const r=await page.evaluate(()=>({lg:localStorage.getItem('inv_lang'),n:window.__S().scans.length,k:document.getElementById('stp').dataset.k,ring:document.getElementById('ring9').textContent}));
  assert.equal(r.lg,'fr');assert.equal(r.n,1,'scan gardé');assert.equal(r.k,'2','reprend à l\'étape ③ Scanner');assert.match(r.ring,/1 \/ 3/);assert.deepEqual(errors,[]);
});
test('hors inventaire : FR change la langue sans question',async t=>{
  const {page,browser}=await open9(ST.vide,'ar');t.after(()=>browser.close());let asked=false;page.on('dialog',d=>{asked=true;d.accept()});
  await Promise.all([page.waitForEvent('load'),page.click('#lang')]);assert.equal(asked,false);assert.equal(await page.evaluate(()=>localStorage.getItem('inv_lang')),'fr');
});
