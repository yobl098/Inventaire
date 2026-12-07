// v7.22 : réservation par simple écriture (Libre), compteur Firebase de la journée (mesuré), alertes 70 % / 90 % / limite atteinte / réservations bloquées, cache de l'historique.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,publish,linkOf,operator,nG,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const txt=(p,sel,re)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:15000});
async function login(t){const {page}=await app(t,{admin:true,fq:true});await page.click('#b-admin');await page.fill('#a-pass',TEST_PASS);await page.click('#a-in');await page.waitForSelector('#a-logged:not(.hide)');return page}
test('réservation sans lecture, compteur Firebase du jour, alertes, historique en cache', async (t) => {
  const adm=await login(t);
  // ④ la carte « Firebase aujourd'hui » est là dès la connexion (avant toute publication)
  await adm.waitForSelector('#a-fbq:not(.hide)');await txt(adm,'#a-fbq',/Firebase aujourd'hui.*Lectures.*Écritures.*Remise à zéro/s);
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const L=await linkOf(adm,'Libre (tous)');
  const om=await operator(t,L,'Omar'),sa=await operator(t,L,'Said');
  // ① réservation par une simple écriture (pas de transaction)
  await om.click('#pick-plan [data-m="ZZ-Z01"]');await count(om,1);assert.equal(await om.evaluate(()=>window.__lkw),1);
  await typeScan(om,'S400722001');await nG(om,1);await om.click('#b-end');await om.waitForSelector('#pick:not(.hide)');
  await om.click('#pick-plan [data-m="ZZ-Z02"]');await om.waitForSelector('#pcf:not(.hide)');
  // module déjà pris mais pas encore vu par le téléphone de Said : la base refuse l'écriture → « déjà pris par Omar »
  await sa.waitForFunction(()=>window.__opm&&window.__opm()['ZZ-Z02']);
  const m=await sa.evaluate(async()=>{delete window.__opm()['ZZ-Z02'];await window.__v722.pickMod('ZZ-Z02');return document.getElementById('fb').textContent});
  assert.match(m,/ZZ-Z02 est déjà pris par Omar/);assert.equal(await sa.evaluate(()=>window.__lkw||0),0);
  // ④ compteur mesuré par le téléphone, envoyé avec la présence → total de l'inventaire chez l'admin
  const q=await om.evaluate(()=>window.__fq());const iq=Object.values(q.inv)[0];assert.ok(iq.r>0&&iq.w>0,'compteur opérateur');
  await om.evaluate(()=>window.__v722.alive(1));
  await adm.waitForFunction(()=>{const T=window.__fqTot&&window.__fqTot();return T&&T.L.some(x=>x.cur&&x.k==='m'&&x.r>0)},null,{timeout:20000});
  await txt(adm,'#a-fbq',/ZUND/);
  // 70 % → alerte orange (son), 90 % → rouge
  const day=r=>({d:new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date()),inv:[{id:'x',no:'INV-X',shops:['AMS'],fbq:{r,w:1000}}],dev:{}});
  const al=()=>adm.evaluate(()=>window.__alOff(0).filter(a=>/^fbq/.test(a.k)).map(a=>a.k+':'+a.id+':'+a.t.replace(/<[^>]+>/g,'')));
  // v8.8 : les lectures mesurées sont recalées × 0,8 (FQK) → 45 000 = 72 %, 57 500 = 92 %
  await adm.evaluate(d=>window.__fqSet({FQDAY:d}),day(45000));let A=await al();
  assert.equal(A.length,1);assert.match(A[0],/^fbq:70:.*Firebase aujourd'hui : \d+ % de la limite gratuite/);await txt(adm,'#a-fbqb',/Attention.*plus que/s);
  await adm.evaluate(d=>window.__fqSet({FQDAY:d}),day(57500));A=await al();assert.match(A[0],/^fbq:90:.*Ne lancez plus de nouvel inventaire/);
  if(process.env.SHOT)await adm.locator('#a-fbq').screenshot({path:process.env.SHOT+'/fbq90.png'});
  // ⑤ 2 opérateurs n'arrivent plus à réserver → « Base saturée ? »
  await adm.evaluate(d=>window.__fqSet({FQDAY:d}),day(1000));
  await om.evaluate(()=>window.__v722.qxPut({lk:{e:'ZZ-Z03',c:''}}));await sa.evaluate(()=>window.__v722.qxPut({lk:{e:'ZZ-Z04',c:''}}));
  await adm.waitForFunction(()=>window.__alOff(0).some(a=>a.k==='fbqlk'),null,{timeout:15000});
  assert.match((await al()).join(' '),/Base saturée \? 2 opérateurs n'arrivent plus à réserver de module \((Omar, Said|Said, Omar)\)/);
  // ⑤ limite gratuite atteinte (erreur resource-exhausted sur un téléphone) → alerte rouge chez l'admin + message opérateur
  await sa.evaluate(()=>window.__v722.fqErr({code:'resource-exhausted'}));
  await adm.waitForFunction(()=>window.__alOff(0).some(a=>a.k==='fbqx'),null,{timeout:15000});await txt(adm,'#a-fbqb',/Limite gratuite atteinte/);
  if(process.env.SHOT){await adm.locator('#a-alerts').screenshot({path:process.env.SHOT+'/alerte.png'});await adm.locator('#a-fbq').screenshot({path:process.env.SHOT+'/fbqx.png'})}
  assert.match(await sa.evaluate(()=>window.__netMsg({code:'resource-exhausted'})),/Base Firebase saturée/);
  // ② historique : un inventaire clôturé n'est relu qu'une fois
  adm.once('dialog',d=>d.accept());await adm.click('#a-close');await adm.waitForFunction(()=>/clôturé/.test(document.getElementById('a-err').textContent));
  await adm.click('#a-hload');await adm.waitForFunction(()=>window.__hcHit!==undefined&&!document.getElementById('a-hload').disabled);const h1=await adm.evaluate(()=>window.__hcHit);
  await adm.evaluate(()=>{window.__hcHit=undefined});await adm.click('#a-hload');await adm.waitForFunction(()=>window.__hcHit!==undefined&&!document.getElementById('a-hload').disabled);
  assert.ok(await adm.evaluate(()=>window.__hcHit)>h1,'2e lecture depuis le cache');
});
