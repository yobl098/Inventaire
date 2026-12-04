const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,typeScan,closeInventory,downloadXlsx,count}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}

test('durée moyenne par Galia en X.XX s', async (t) => {
  const {page} = await app(t);
  await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'}); await count(page,2);
  await typeScan(page,'S400111111'); await typeScan(page,'S400111112');
  await closeInventory(page,2);
  assert.match(await page.textContent('#rtab'), /Durée moyenne par Galia\s*\d+\.\d{2} s/);
  const x = await downloadXlsx(page);
  const row = x.Rapport.find(r=>r[0]==='Durée moyenne par Galia (s)');
  assert.ok(row,'ligne Excel absente'); assert.equal(typeof row[1],'number');
});
test('0 Galia : durée moyenne = —', async (t) => {
  const {page,errors} = await app(t);
  await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'});
  await closeInventory(page,0);
  assert.match(await page.textContent('#rtab'), /Durée moyenne par Galia\s*—/);
  assert.deepEqual(errors,[]);
});

test('bouton saisie manuelle visible et fonctionnel', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'}); await count(page,1);
  assert.ok(await page.isVisible('#b-man'));
  await page.click('#b-man'); await page.keyboard.type('400111111'); await page.keyboard.press('Enter');
  assert.match(await page.textContent('#fb'), /400111111/);
});
test('plus de choix Touche Entrée ni mention Zebra', async (t) => {
  const {page} = await app(t);
  assert.equal(await page.locator('#mode').count(), 0);
  assert.doesNotMatch(await page.textContent('details'), /Zebra/i);
});
test("saisie lente : un numéro partiel n'est pas envoyé", async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'}); await count(page,1);
  await page.click('#v-scan details:not(#mgl) > summary'); await page.type('#scan','40011',{delay:400});
  await page.waitForTimeout(600);
  assert.equal(await page.inputValue('#scan'),'40011');
  await page.type('#scan','1111',{delay:400});
  await page.waitForTimeout(600);
  assert.match(await page.textContent('#fb'), /400111111/);
});

test('quitter : annuler ne perd rien', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'});
  await typeScan(page,'S400111111');
  await page.click('#b-quit'); await page.click('#b-quit-no');
  assert.equal(await page.textContent('#c-g'),'1');
  assert.equal(await page.isVisible('#m-quit'),false);
});
test("quitter : confirmer revient à l'accueil et vide l'inventaire", async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'});
  await typeScan(page,'S400111111');
  await page.click('#b-quit');
  assert.match(await page.textContent('#m-quit'), /1 Galia/);
  await page.click('#b-quit-ok');
  assert.ok(await page.isVisible('#v-start'));
  const S = await page.evaluate(()=>JSON.parse(localStorage.inv_galia_v1));
  assert.equal(S.sess,null); assert.equal(S.scans.length,0);
});
test("quitter : exporter d'abord donne un Excel", async (t) => {
  const {page,errors} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'});
  await typeScan(page,'S400111111'); await page.click('#b-quit');
  const x = await downloadXlsx(page,'#b-quit-xls');
  assert.equal(x.Galia[1][0],'400111111'); assert.deepEqual(errors,[]);
});

test('caméra : temps de lecture mesuré', async (t) => {
  const {page,errors} = await app(t,{camera:true}); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'}); await count(page,1);
  await page.click('#b-cam'); await page.waitForFunction(()=>document.getElementById('c-g').textContent==='1',null,{timeout:15000});
  await page.click('#b-cam');
  await closeInventory(page,1);
  assert.match(await page.textContent('#rtab'), /Temps de lecture moyen \/ max\s*\d+\.\d{2} s \/ \d+\.\d{2} s \(1 Galia\)/);
  const x = await downloadXlsx(page);
  const col = x.Galia[0].indexOf('Temps lecture (s)');
  assert.ok(col>=0,'colonne absente'); assert.equal(typeof x.Galia[1][col],'number');
  assert.deepEqual(errors,[]);
});
test('saisie manuelle : exclue du temps de lecture', async (t) => {
  const {page} = await app(t); await startInventory(page,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'});
  await typeScan(page,'S400111111'); await closeInventory(page,1);
  assert.match(await page.textContent('#rtab'), /Temps de lecture moyen \/ max\s*non mesuré/);
  assert.match(await page.textContent('#rtab'), /VALIDÉ/);
});
test("inventaire ouvert en v2.3 (sans rt) : pas d'erreur", async (t) => {
  const old={scans:[{g:'400111111',r:'',e:'',t:Date.now()-5000,o:'',m:0}],dup:0,nok:0,loc:'',op:'',mode:'auto',
    sess:{rack:'C01',shop:'Glaçage',op:'',start:Date.now()-9000,end:null,man:null}};
  const {page,errors} = await app(t,{storage:old});
  await closeInventory(page,1);
  assert.match(await page.textContent('#rtab'), /VALIDÉ/);
  const x = await downloadXlsx(page); assert.equal(x.Galia[1][0],'400111111');
  assert.deepEqual(errors,[]);
});

test('libellé saisie manuelle : pas de touche Entrée exigée (clavier numérique iPhone)', async (t) => {
  const {page} = await app(t);
  const lbl = await page.textContent('label[for="scan"]');
  assert.match(lbl, /automatique/i); assert.doesNotMatch(lbl, /Entrée pour valider/);
});
