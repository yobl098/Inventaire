// v7.19 : confirmation du module obligatoire (scan du panneau / Zebra), saisie à la main seulement sur dérogation de l'admin.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
async function kb(p,code,delay){if(!await p.isVisible('#scan'))await p.click('#v-scan details:not(#mgl) > summary');await p.fill('#scan','');await p.type('#scan',code,{delay});await p.press('#scan','Enter')}
const fbHas=(p,re)=>p.waitForFunction(r=>new RegExp(r).test(document.getElementById('fb').textContent),re.source,{timeout:15000});
test('confirmation du module : saisie refusée, mauvais module, prendre à la place, panneau, dérogation admin', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const op=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');
  // ① module touché sur le plan → comptage bloqué
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await op.waitForSelector('#pcf:not(.hide)');
  assert.ok(await op.isHidden('#precnt'));assert.match(await op.textContent('#pcf'),/Confirmez que vous êtes devant ce module\s*ZZ-Z01/);
  if(process.env.SHOT)await op.locator('#pre').screenshot({path:process.env.SHOT+'/cf1.png'});
  // ② code tapé à la main (lent) → refusé
  await kb(op,'ZZ-Z01',120);await fbHas(op,/Saisie à la main refusée/);assert.ok(await op.isVisible('#pcf'));
  // ③ Zebra (rafale) sur le mauvais module → alerte + « Prendre à la place »
  await kb(op,'ZZ-Z02',0);await op.waitForSelector('#pcf .cfx');assert.match(await op.textContent('#pcf .cfx'),/Vous êtes devant ZZ-Z02, pas ZZ-Z01/);
  if(process.env.SHOT)await op.locator('#pre').screenshot({path:process.env.SHOT+'/cf2.png'});
  await op.click('#cf-sw');
  // v7.20 : le module pris à la place n'est pas confirmé d'office : il faut scanner son panneau
  await op.waitForFunction(()=>/ce module\s*ZZ-Z02/.test(document.getElementById('pcf').textContent)&&!document.getElementById('pcf').classList.contains('hide'),null,{timeout:15000});
  assert.ok(await op.isHidden('#pcfo'));assert.ok(await op.isHidden('#precnt'));await fbHas(op,/Vous avez pris ZZ-Z02 : scannez maintenant son panneau/);
  await kb(op,'ZZ-Z02',0);await op.waitForSelector('#pcfo:not(.hide)',{timeout:15000});
  assert.match(await op.textContent('#pcfo'),/Module ZZ-Z02 confirmé/);assert.ok(await op.isVisible('#precnt'));
  await adm.waitForFunction(()=>!/ZZ-Z01/.test(document.getElementById('a-mlist').textContent),null,{timeout:15000});
  await count(op,1);await typeScan(op,'S400719001');await nG(op,1);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)');
  // ④ module pris en scannant son panneau (Zebra) = déjà confirmé
  await kb(op,'ZZ-Z05',0);await op.waitForSelector('#pick-qrok');await op.click('#pick-qrok');await op.waitForSelector('#pcfo:not(.hide)',{timeout:15000});
  assert.ok(await op.isHidden('#pcf'));assert.match(await op.textContent('#pcfo'),/ZZ-Z05 confirmé.*Zebra/s);
  await count(op,1);await typeScan(op,'S400719002');await nG(op,2);await op.click('#b-end');await op.waitForSelector('#pick:not(.hide)');
  // ⑤ dérogation : demande → l'admin autorise → saisie du code (le bon seulement)
  await op.click('#pick-plan [data-m="ZZ-Z03"]');await op.waitForSelector('#cf-dg');
  op.once('dialog',d=>d.accept());await op.click('#cf-dg');await op.waitForFunction(()=>/Dérogation demandée/.test(document.getElementById('pcf').textContent));
  await adm.waitForFunction(()=>/Dérogation : panneau illisible/.test(document.getElementById('a-alerts').textContent),null,{timeout:15000});
  if(process.env.SHOT)await adm.locator('#a-alerts').screenshot({path:process.env.SHOT+'/cf_adm.png'});
  adm.once('dialog',d=>d.accept());await adm.click('#a-alerts [data-dgok]');
  await op.waitForSelector('#cf-in',{timeout:15000});await fbHas(op,/autorise la saisie du code de ZZ-Z03/);
  await op.fill('#cf-in','zz-z04');await op.click('#cf-ok');await op.waitForSelector('#pcf .cfx');
  await op.fill('#cf-in','ZZ-Z03');await op.click('#cf-ok');await op.waitForSelector('#pcfo:not(.hide)');
  assert.match(await op.textContent('#pcfo'),/ZZ-Z03 confirmé.*dérogation admin/s);
  const J=await op.evaluate(()=>JSON.parse(localStorage.getItem('inv_galia_v1')).sess.la.map(e=>e.k));
  for(const k of ['cfmain','cfko','cfswap','cf','derog'])assert.ok(J.includes(k),k);
});
