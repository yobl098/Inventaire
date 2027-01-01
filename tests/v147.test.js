// v14.7 : nettoyage des options dépassées (audit du 01/01/2027, choix de Younes « Visible + code caché »)
// · tuile « Inventaire sans admin » retirée de l'accueil opérateur (l'entraînement reste) ;
// · onglet caché « Rapport d'écarts » SAP, export CSV des scans, « Tout effacer » et sélecteur « avec emplacement » supprimés ;
// · textes corrigés : Comptes (plus de « nom libre, comme avant »), Simulateur (plus de « valeurs du 12/12 », bon nom du menu).
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {openApp}=require('./harness');
const H=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');

test('pastille, sw.js et code retiré', () => {
  assert.match(H,/id="ver">v1[4-9]\.\d+ · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[4-9]\.\d+/);
  for(const id of ['v-rap','n-rap','f-sap','b-cmp','b-demo','b-exp','b-cpy','b-clr','m-clr','wl'])assert.ok(!H.includes(`id="${id}"`),id+' retiré');
  for(const f of ['repCSV','scanCSV','setSAP','scansFromRows','function download(','function copy('])assert.ok(!H.includes(f),f+' retiré');
  assert.ok(!H.includes('Liste vide = nom libre, comme avant.'));assert.ok(!H.includes('valeurs du 12/12'));assert.ok(!H.includes('Ouvrez 📚 Historique'));assert.match(H,/Ouvrez « Historique et Excel »/);
});

test('accueil opérateur (vrai écran) : plus de « Inventaire sans admin », entraînement toujours là', async (t) => {
  const {page:p,browser,errors}=await openApp({});t.after(()=>browser.close());
  await p.addInitScript(()=>{delete window.__oldUI});await p.setViewportSize({width:390,height:844});await p.reload();
  await p.waitForSelector('#h0-plus');await p.evaluate(()=>{document.getElementById('h0-plus').open=true});
  const x=await p.innerText('#hm0');assert.match(x,/Entraînement/);assert.doesNotMatch(x,/Inventaire sans admin/);assert.equal(await p.locator('#h0-fm').count(),0);
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/v147_accueil.png'});
  await p.click('#h0-tr');await p.waitForFunction(()=>/Entraînement/.test(document.getElementById('u12').textContent));assert.ok(await p.isVisible('#nvc'),'le formulaire de l’entraînement s’ouvre');
  await p.evaluate(()=>{location.hash='#rapport'});await p.waitForTimeout(200);assert.equal(await p.locator('#v-rap').count(),0);
  assert.deepEqual(errors,[]);
});

test('arabe : accueil sans mot français', async (t) => {
  const {page:p,browser,errors}=await openApp({lang:'ar'});t.after(()=>browser.close());
  await p.addInitScript(()=>{delete window.__oldUI});await p.reload();await p.waitForSelector('#h0-plus');await p.evaluate(()=>{document.getElementById('h0-plus').open=true});
  const x=await p.innerText('#hm0');assert.doesNotMatch(x,/Inventaire sans admin|بلا أدمين/);assert.match(x,/تدريب/);assert.deepEqual(errors,[]);
});
