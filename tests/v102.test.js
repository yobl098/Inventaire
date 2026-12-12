// v10.2 : admin en « cockpit » (option C) : barre ☰ + pages, étapes, chiffres clés, « À faire maintenant », Stocks, Équipe ;
// app renommée « Upstream Cycle Count » partout.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {emuUp,emuDown,adminLogin,publish}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const txt=(p,sel,re,ms=15000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});
const shown=(p,id)=>p.evaluate(i=>{const e=document.getElementById(i);return !!e&&!e.classList.contains('pgx')&&!e.classList.contains('hide')&&e.offsetParent!==null},id);
const menu=async(p,pg)=>{await p.click('#ck-burger');await p.waitForSelector('#ck-dw:not(.hide)');await p.click(`#ck-pan [data-ckp="${pg}"]`);await p.waitForSelector('#ck-dw.hide',{state:'attached'})};

test('nom « Upstream Cycle Count » partout (titre, en-tête, TV, images)', () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  assert.doesNotMatch(h,/Inventaire Galia/);assert.match(h,/<title>Upstream Cycle Count<\/title>/);
  assert.match(h,/<h1>Upstream Cycle Count <span class="ver" id="ver">v10\.2 · /);
  assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v10\.2/);
});

test('cockpit : menu ☰, pages, étapes, À faire maintenant, stocks, équipe', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true});adm.on('dialog',d=>d.accept());
  assert.match(await adm.textContent('header h1'),/Upstream Cycle Count/);
  // sans inventaire ouvert : page « Nouvel inventaire »
  await txt(adm,'#ck-pt',/Nouvel inventaire/);
  assert.ok(await shown(adm,'a-prepc'));assert.ok(!(await shown(adm,'a-simu')),'simulateur sur sa page');assert.ok(!(await shown(adm,'a-fiab')));
  // menu : groupes et icônes, une page par entrée
  await adm.click('#ck-burger');await txt(adm,'#ck-pan',/Inventaires[\s\S]*Cockpit[\s\S]*Nouvel inventaire[\s\S]*Contrôle qualité[\s\S]*Analyse[\s\S]*Historique[\s\S]*Fiabilité[\s\S]*Classement[\s\S]*Outils[\s\S]*Simulateur[\s\S]*Se déconnecter/);
  if(process.env.SHOT)await adm.screenshot({path:process.env.SHOT+'/v102_menu.png'});
  await adm.click('#ck-rest');
  await menu(adm,'simu');await txt(adm,'#ck-pt',/Simulateur/);assert.ok(await shown(adm,'a-simu'));assert.ok(!(await shown(adm,'a-prepc')));
  assert.equal(await adm.evaluate(()=>document.getElementById('a-simu').open),true,'ouvert sur sa page');
  await menu(adm,'fiab');assert.ok(await shown(adm,'a-fiab'));assert.ok(!(await shown(adm,'a-simu')));
  await menu(adm,'qc');await txt(adm,'#ck-empty',/apparaît quand un stock est terminé/);
  await menu(adm,'nw');assert.ok(await shown(adm,'a-prepc'));
  // publication → Cockpit tout seul
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  await txt(adm,'#ck-pt',/Cockpit/,20000);await adm.waitForSelector('#ck:not(.hide)');
  await txt(adm,'#ck-ps',/INV-.*ZUND/);assert.ok(await adm.isVisible('#ck-live'));
  await txt(adm,'#ck .ckst .c',/Comptage/);await txt(adm,'#ck .ckk',/avancement[\s\S]*s \/ Galia[\s\S]*fin prévue[\s\S]*opérateurs/);
  await txt(adm,'#ck',/Stocks[\s\S]*ZUND[\s\S]*0 \/ 7[\s\S]*comptage/);
  assert.ok(await shown(adm,'a-statut'),'statut sur le cockpit');assert.ok(!(await shown(adm,'a-prepc')),'carte Nouvel inventaire sur sa page');
  // tous les modules faits (2 opérateurs) → « ZUND terminé » + Valider
  await adm.evaluate(()=>{const t=Date.now(),L=['ZZ-Z01','ZZ-Z02','ZZ-Z03','ZZ-Z04','ZZ-Z05','ZZ-Z06','ZZ-Z07'].map((id,i)=>({id,op:i<4?'Amar':'Said',nm:i<4?'Amar':'Said',uid:i<4?'u1':'u2',st:'ok',n:3,pre:3,t0:t-60e3*(8-i),t1:t-60e3*(7-i)}));window.__ck.suivi(L);window.__ck.draw()});
  await txt(adm,'#ck',/À faire maintenant · [1-9][\s\S]*ZUND terminé · 7 \/ 7/);
  await txt(adm,'#ck',/Équipe · 2[\s\S]*Amar[\s\S]*12[\s\S]*Said[\s\S]*9/);
  if(process.env.SHOT)await adm.screenshot({path:process.env.SHOT+'/v102_ck.png',fullPage:false});
  await adm.click('#ck [data-ckg="v:ZUND"]');
  await adm.waitForFunction(()=>window.__on.S().adm&&document.querySelector('#ck')&&/1re validation/.test(document.getElementById('ck').textContent),null,{timeout:20000});
  await txt(adm,'#ck',/ZUND validé[\s\S]*lancer le contrôle qualité/);
  // « Contrôle » → page Contrôle qualité
  await adm.click('#ck [data-ckg="q:ZUND"]');await txt(adm,'#ck-pt',/Contrôle qualité/);
  await adm.waitForFunction(()=>{const e=document.getElementById('a-qc');return e&&!e.classList.contains('pgx')&&!e.classList.contains('hide')},null,{timeout:20000});
  assert.ok(!(await shown(adm,'a-statut')),'statut caché sur la page Contrôle');
  // retour cockpit puis déconnexion par le menu
  await menu(adm,'ck');await adm.waitForSelector('#ck:not(.hide)');
  await adm.click('#ck-burger');await adm.click('#ck-pan [data-ckout]');await adm.waitForSelector('#a-login:not(.hide)',{timeout:20000});
  assert.ok(await shown(adm,'a-oncard'),'connexion visible');
});
