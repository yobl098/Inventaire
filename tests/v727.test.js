// v7.27 : connexion admin sur 1 ligne, pas de Statut « Brouillon » (un seul n° d'inventaire), 🧮 simulateur d'inventaire (réglage à la main + ⭐ meilleure config = finir avant 🎯 avec le moins d'opérateurs).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,adminLogin,ADMIN_MAIL}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const txt=(p,sel,re,ms=20000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});

test('connexion sur 1 ligne, pas de Brouillon, un seul numéro', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.evaluate(()=>{window.__allOpen=false});
  assert.equal(await adm.isVisible('#a-onh'),false,'titre « Inventaire en ligne » masqué une fois connecté');
  await txt(adm,'#a-oncard .onln',/✅ Connecté[\s\S]*📂 \d+ en cours[\s\S]*⏏ Déconnexion/);
  assert.ok((await adm.textContent('#a-who')).includes(ADMIN_MAIL));
  assert.equal(await adm.isVisible('#a-open'),false,'liste repliée : aucun autre inventaire à ouvrir');
  assert.equal(await adm.isVisible('#a-statut'),false,'pas de Statut Brouillon');assert.equal(await adm.isVisible('#a-spub'),false);
  if(process.env.SHOT){await adm.evaluate(()=>scrollTo(0,0));await adm.screenshot({path:process.env.SHOT+'/v727_adm.png'})}
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await adm.fill('#a-by','Younes');await adm.setChecked('#a-appr',false);
  await adm.click('#a-pub');await txt(adm,'#a-pubi',/publié|En ligne/);await adm.waitForSelector('#a-statut:not(.hide)');
  const no=await adm.evaluate(()=>__on.S().adm.i);assert.equal((await adm.textContent('#a-sinv')).trim(),'· '+no);assert.ok((await adm.textContent('#a-inv')).includes(no));
  assert.equal(await adm.isVisible('#a-simu'),false,'simulateur rangé avec la préparation une fois publié');
  await adm.click('#a-opn');await txt(adm,'#a-open',/ouvert ici/);assert.ok(await adm.isVisible('#a-open'));
  await adm.click('#a-opn');assert.equal(await adm.isVisible('#a-open'),false);
});

test('🧮 simulateur : calcul, ➖ ➕, meilleure config, Préparer',{skip:'v10.5 : ancien simulateur remplacé (voir v105.test.js)'}, async (t) => {
  const adm=await adminLogin(t);await adm.evaluate(()=>{window.__allOpen=false});
  // calcul pur : Découpe 379 modules × 18 (v8.1 : CN retiré), AMS 112 × 27, Glaçage 58 × 21, ABL 1 × 300, ZUND 7 × 15 ; 9 s / Galia
  const r=await adm.evaluate(()=>{const S=window.__simu,t0=Date.UTC(2026,11,6,13),o={sh:['Découpe','AMS','Glaçage','ABL','ZUND'],k:{'Découpe':10,'AMS':6,'Glaçage':3,'ABL':1,'ZUND':1},r:9,t0,t1:t0+90*60e3};
    const c=S.calc(o),b=S.best(o);return {G:c.G,K:c.K,D:c.D,L:c.L.map(x=>[x.s,x.g,x.d]),late:c.late,w:c.w,bk:b.k,bK:b.res.K,bD:b.res.D,imp:b.imp,
      abl:S.best({...o,sh:['ABL'],t1:t0+30*60e3}).imp,past:S.best({...o,t1:t0-1}).past,cap:S.calc({...o,sh:['ZUND'],k:{ZUND:50}}).L[0].k}});
  assert.equal(r.G,6822+3024+1218+300+105);assert.equal(r.K,21);
  assert.deepEqual(r.L[0],['Découpe',6822,38*18*9000]);assert.equal(r.D,38*18*9000,'Découpe (38 modules par opérateur) fixe la fin');
  assert.equal(r.late,r.D-90*60e3);assert.equal(r.w,Math.round(r.G*1.6));
  assert.deepEqual(r.bk,{'Découpe':12,'AMS':6,'Glaçage':3,'ABL':1,'ZUND':1});assert.equal(r.bK,23);/* v8.1 : 379 modules → 1 opérateur de moins */assert.ok(r.bD<=90*60e3);assert.deepEqual(r.imp,[]);
  assert.deepEqual(r.abl,['ABL'],'ABL = 1 module de 300 Galia (45 min) : impossible en 30 min');assert.equal(r.past,1);assert.equal(r.cap,7,'max 1 opérateur par module');
  // écran
  await adm.click('#a-simu>summary');await txt(adm,'#su-tot',/Total 11.469 Galia/);await txt(adm,'#su-res',/Résultat · 21 opérateurs/);
  await adm.click('#su-sh [data-s="ZUND"]');await txt(adm,'#su-tot',/Total 11.364 Galia/);
  await adm.click('#su-ops [data-d="1"][data-s="AMS"]');assert.match(await adm.textContent('#su-ops'),/AMS➖7➕/);
  await adm.click('#su-best');await txt(adm,'#su-prop',/⭐ 1 · En même temps/);/* v8.1 : Découpe 379 modules → En même temps passe devant Mixte *//* v8.0 : propositions pour le nombre total d'opérateurs, sans 🎯 */
  await adm.fill('#su-t0','08:00');await adm.dispatchEvent('#su-t0','change');await adm.fill('#su-t1','09:30');await adm.dispatchEvent('#su-t1','change');
  await txt(adm,'#su-res',/Fin prévue[\s\S]*retard/);await txt(adm,'#su-prop',/🎯 Le moins d'opérateurs pour finir avant 09:30 : 23 opérateurs[\s\S]*Découpe 13/);/* v8.1 : 379 modules → 23 *//* v8.0 : calage 6 s + 45 s / module *//* v7.30 : 7 s / Galia + 30 s / module + 10 % contrôle + 5 % écarts → 24 (au lieu de 23) */
  if(process.env.SHOT)await adm.locator('#a-simu').screenshot({path:process.env.SHOT+'/v727_simu.png'});
  await adm.click('#su-use');await txt(adm,'#su-res',/Résultat · 23 opérateurs[\s\S]*avance/);assert.match(await adm.textContent('#su-ops'),/Découpe➖13➕/);
  await adm.click('#su-best');await adm.click('#su-prop [data-prep="AMS"]');
  assert.ok(await adm.evaluate(()=>[...document.querySelectorAll('#a-shops button')].find(b=>b.textContent==='AMS').classList.contains('on')));
  assert.match(await adm.inputValue('#a-dur'),/^\d+$/);assert.ok(await adm.isVisible('#a-dur'));/* v8.6 : « Préparer » met la ⏱ durée simulée (au lieu de l'heure 🎯) */
});
