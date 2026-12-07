// v8.5 : menus admin toujours repliés à l'ouverture (layout compris), carte « 🆕 Nouvel inventaire » compacte
// (5 shopstocks sur 1 ligne, ⓘ Libre / Réparti, Layout + Ajouter sur 1 ligne, Créé par · 🎯 · 🚪), 🎯 « Finir avant » OU « ⏱ Durée » (comptée depuis ☁️ Publier).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
const {emuUp,emuDown,adminLogin,publish}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);

test('admin replié à l\'ouverture + carte compacte', async () => {
  const {page,browser}=await openApp({admin:true});
  try{await page.addInitScript(()=>{window.__oldUI=0});await page.reload();page.on('dialog',d=>d.accept());
    await page.click('#b-admin');await page.waitForSelector('#a-shops');
    const st=await page.evaluate(()=>({plan:document.getElementById('a-planw').open,simu:document.getElementById('a-simu').open,
      shut:['a-qc','a-lbl','a-hist','a-consc'].map(i=>document.getElementById(i).classList.contains('shut')),
      cols:getComputedStyle(document.getElementById('a-shops')).gridTemplateColumns.split(' ').length,
      stp:[...document.querySelectorAll('#a-prepc .stp')].every(e=>!e.offsetParent)}));
    assert.deepEqual(st,{plan:false,simu:false,shut:[true,true,true,true],cols:5,stp:true});
    await page.click('#a-shops >> text=ZUND');
    assert.ok(await page.isHidden('#a-mplan'),'layout replié même après le choix');assert.ok(await page.isHidden('#a-empty'));
    // Layout et Ajouter sur la même ligne
    const y=await page.evaluate(()=>[document.querySelector('#a-planw>summary'),document.getElementById('a-add')].map(e=>Math.round(e.getBoundingClientRect().top/20)));
    if(process.env.SHOT)await page.locator('#a-prepc').screenshot({path:process.env.SHOT+'/v85_carte0.png'});
    assert.equal(y[0],y[1]);
    await page.click('#a-planw>summary');assert.ok(await page.isVisible('#a-mplan'),'ouvert à la demande');
    if(process.env.SHOT){await page.click('#a-planw>summary');await page.locator('#a-prepc').screenshot({path:process.env.SHOT+'/v85_carte.png'})}
  }finally{await browser.close()}
});

test('🎯 Durée : objectif = heure de publication + durée', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.click('#a-mode [data-v="libre"]');
  assert.ok(await adm.isHidden('#a-modei'));await adm.click('#a-modeq');assert.match(await adm.textContent('#a-modei'),/Libre/,'ⓘ montre l\'explication');
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  await adm.click('#a-objm [data-o="d"]');assert.ok(await adm.isHidden('#a-obj'));assert.ok(await adm.isVisible('#a-dur'));
  await adm.selectOption('#a-dur','90');assert.match(await adm.textContent('#a-durf'),/fin visée ≈ \d\d:\d\d/);
  if(process.env.SHOT)await adm.locator('#a-pubc').screenshot({path:process.env.SHOT+'/v85_duree.png'});
  await publish(adm);
  const r=await adm.evaluate(async()=>{const {F,db}=__on.fx(),S=__on.S(),d=(await F.getDoc(F.doc(db,'inv',S.adm.on.id))).data();return {obj:d.obj,ct:S.adm.on.ct}});
  assert.ok(Math.abs(r.obj-(r.ct+90*6e4))<1000,JSON.stringify(r));
});
