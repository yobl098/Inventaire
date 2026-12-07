// v8.4 : « Nouvelle répartition » replie toutes les cartes (layout compris) ; plusieurs shopstocks choisis avant « Ajouter »
// → layout plant de l'écran TV (stocks choisis en couleur, toucher = choisir / enlever) ; « Ajouter » = chaque stock en entier (option A).
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');

test('plusieurs shopstocks → layout plant, ajout des stocks entiers ; 1 stock → plan détaillé', async () => {
  const {page,browser}=await openApp({admin:true});
  try{page.on('dialog',d=>d.accept());await page.click('#b-admin');await page.waitForSelector('#a-shops');
    await page.click('#a-mode [data-v="libre"]').catch(()=>{});
    await page.click('#a-shops >> text=ZUND');
    assert.ok(await page.isVisible('#a-mplan'),'1 stock : plan détaillé');assert.ok(await page.isHidden('#a-pplant'));
    await page.click('#a-shops >> text=ABL');await page.click('#a-shops >> text=Glaçage');
    assert.deepEqual(await page.evaluate(()=>__AD().ms),['ZUND','ABL','Glaçage']);
    assert.ok(await page.isVisible('#a-pplant .tvsvg'),'plusieurs stocks : layout plant');assert.ok(await page.isHidden('#a-mplan'));
    assert.match(await page.textContent('#a-pplant'),/CHOISI/);
    assert.match(await page.textContent('#a-add'),/Ajouter 3/);/* v8.5 : texte court */
    // toucher un stock sur le plan = l'enlever
    await page.click('#a-pplant [data-tvs="ABL"]');assert.deepEqual(await page.evaluate(()=>__AD().ms),['ZUND','Glaçage']);
    if(process.env.SHOT)await page.locator('#a-prepc').screenshot({path:process.env.SHOT+'/v84_plant.png'});
    if(await page.isVisible('#a-op'))await page.fill('#a-op','User 1');
    await page.click('#a-add');
    const R=await page.evaluate(()=>{const S=window.__on.S();return S.adm.rows.map(w=>[w.op,w.c.map(c=>c.s)])});
    const sh=[...new Set(R[0][1])];assert.deepEqual(sh,['ZUND','Glaçage']);
    assert.match(await page.textContent('#a-err'),/2 shopstocks/);
    assert.deepEqual(await page.evaluate(()=>__AD().ms),[],'sélection vidée');
    // après un ajout simple, le choix suivant repart de zéro
    await page.click('#a-shops >> text=AMS');assert.deepEqual(await page.evaluate(()=>__AD().ms),['AMS']);
    // Nouvelle répartition : tout replié, layout compris
    await page.evaluate(()=>{window.__oldUI=0;document.getElementById('a-simu').open=true});/* v8.5 : comportement réel (pas de mode anciens tests) */
    await page.click('#a-new');
    assert.equal(await page.evaluate(()=>document.getElementById('a-simu').open),false);
    assert.equal(await page.evaluate(()=>document.getElementById('a-planw').open),false);
    assert.equal(await page.evaluate(()=>document.getElementById('a-consc').classList.contains('shut')),true,'Consolidation repliée');
    assert.equal(await page.evaluate(()=>__on.S().adm.rows.length),0);
  }finally{await browser.close()}
});
