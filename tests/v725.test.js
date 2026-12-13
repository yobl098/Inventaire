// v7.25 : tableau de bord admin sur un seul écran (chrono, fin prévue + 🎯 objectif, s / Galia équipe vs moyenne des 5 derniers), lignes opérateurs
// (où il est, s / Galia individuel, rang) avec ses modules au toucher, demandes d'aide en cartes (raison, consigne, 🔓 toujours, texte « Autre »), cartes repliées.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const txt=(p,sel,re,ms=20000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});
const hm=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
let g=400725000;
async function mod(p,m,n){await p.click(`#pick-plan [data-m="${m}"]`);await count(p,n);let c=await p.evaluate(()=>+document.getElementById('c-g').textContent);
  for(let i=0;i<n;i++){await typeScan(p,'S'+(g++));await nG(p,++c)}await p.click('#b-end');await p.waitForSelector('#pick:not(.hide)')}

test('tableau de bord : chrono, objectif de fin, s / Galia équipe vs inventaires précédents, lignes opérateurs, aide « Autre », cartes repliées', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.evaluate(()=>{window.__allOpen=false;window.__oldUI=0;window.__noAuto=1});/* v8.6 : pas de clôture auto de l'ancien inventaire créé ouvert par le test *//* v8.5 : comportement réel des cartes repliées */
  // un ancien inventaire ZUND clôturé (120 Galia en 120 s = 1,0 s / Galia) pour la moyenne des 5 derniers
  await adm.evaluate(async()=>{const {F,db}=__on.fx(),id='INV-20261201-OLD-abcdefabcdef',t0=Date.now()-86400e3;
    // (règles : un verrou se crée « en cours » dans un inventaire ouvert, puis l'admin le passe validé et clôture)
    const uid=__on.fx().auth.currentUser.uid,iv=F.doc(db,'inv',id),mm=F.doc(db,'inv',id,'m','ZZ-Z01');
    await F.setDoc(iv,{no:'INV-20261201-OLD',dt:'01/12/2026',mode:'libre',mods:['ZZ-Z01'],ops:{},shops:['ZUND'],open:true,ct:F.Timestamp.fromMillis(t0),t:F.Timestamp.fromMillis(t0)});
    await F.setDoc(mm,{op:'Libre (tous)',nm:'Said',uid,st:'encours'});
    await F.updateDoc(mm,{st:'ok',n:120,pre:120,t0:F.Timestamp.fromMillis(t0),t1:F.Timestamp.fromMillis(t0+120e3)});
    await F.updateDoc(iv,{open:false,closedAt:F.Timestamp.fromMillis(t0+200e3)})});
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  // 🎯 objectif écrit à la publication
  const O1=await adm.evaluate(()=>{const d=new Date(Date.now()+3*3600e3);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')});
  await adm.fill('#a-obj',O1);await publish(adm);
  await adm.waitForFunction(()=>{const S=__on.S();return S.adm.on});
  const L=await linkOf(adm,'Libre (tous)'),said=await operator(t,L,'Said'),omar=await operator(t,L,'Omar');
  await mod(said,'ZZ-Z01',2);await mod(said,'ZZ-Z02',1);await mod(omar,'ZZ-Z03',1);
  await adm.waitForSelector('#a-dash:not(.hide)',{timeout:20000});
  // ⏱ chrono qui avance
  const c1=await adm.textContent('#a-chr');assert.match(c1,/^\d\d:\d\d:\d\d$/);await adm.waitForFunction(c=>document.getElementById('a-chr').textContent!==c,c1,{timeout:5000});
  assert.match(await adm.textContent('#a-chrl'),/DURÉE · depuis \d\d:\d\d/);
  // ⏳ fin prévue + objectif en avance
  await txt(adm,'#a-finw',new RegExp(`🎯 ${O1}[\\s\\S]*min d'avance`));
  // ⚡ s / Galia équipe (2 pers.) et comparaison avec l'ancien inventaire ZUND
  await txt(adm,'#a-kpiw',/Vitesse moyenne de l'équipe · 2 pers\./);/* v10.4 */
  await adm.waitForFunction(()=>{const K=window.__kref();return K&&K.n===1&&K.v>0}/* v10.4 : référence = vitesse moyenne */,null,{timeout:20000});
  await txt(adm,'#a-kpiw',/[▼▲]\d+,\d vs moy\. 1 dern\.[\s\S]*🎯 5,0 s/);
  // ✏️ objectif changé pendant l'inventaire (déjà passé) → retard + alerte 🎯
  const O2=await adm.evaluate(()=>{const d=new Date(Date.now()-30*60e3);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')});
  await adm.click('#a-finw [data-obj]');await adm.fill('#a-objE',O2);await adm.click('#a-objok');
  await txt(adm,'#a-finw',/min de retard/);assert.ok(await adm.evaluate(()=>document.getElementById('a-finw').classList.contains('late')));
  await txt(adm,'#a-alerts',/En retard sur l'objectif/);
  assert.equal(await adm.inputValue('#a-obj'),O2,'le champ de la préparation suit l\'objectif');
  // 👥 lignes opérateurs : où il est, s / Galia individuel, rang ; toucher = ses modules juste en dessous
  await said.click('#pick-plan [data-m="ZZ-Z04"]');await count(said,3);
  await txt(adm,'#a-ops',/Said[\s\S]*📍 ZZ-Z04 · 3 boxes/);
  assert.equal(await adm.locator('#a-ops [data-opr]').count(),2);
  assert.match(await adm.textContent('#a-ops'),/s \/ Galia\s*\(individuel\)/);assert.match(await adm.textContent('#a-ops'),/1er/);assert.match(await adm.textContent('#a-ops'),/2e/);
  assert.match(await adm.textContent('#a-ops'),/Omar[\s\S]*🗺️ choisit · dernier ZZ-Z03/);
  await adm.click('#a-ops [data-opr="Libre (tous)"] >> nth=0').catch(()=>{});
  const said1=await adm.$$eval('#a-ops [data-opr]',r=>r.map(x=>x.dataset.opr));assert.ok(said1.length===2);
  // (mode Libre : la clé est le nom) → panneau sous la ligne touchée
  const k=said1.find(x=>/Said/.test(x))||said1[0];await adm.click(`#a-ops [data-opr="${k}"]`);await adm.waitForSelector('#a-opan');
  assert.ok(await adm.evaluate(()=>document.getElementById('a-opan').previousElementSibling.classList.contains('osel')),'panneau juste sous l\'opérateur');
  assert.ok(await adm.locator('#a-opan [data-rel]').count()>=1);
  // liste complète repliée, plus de « Derniers validés »
  const ml=await adm.textContent('#a-mlist');assert.match(ml,/Tous les modules \(\d+\)/);assert.doesNotMatch(ml,/Derniers validés/);
  // 🙋 aide « Autre problème » avec texte → carte chez l'admin : raison en gros, consigne, 🔓 Libérer
  await said.click('#b-help');await said.click('[data-help="autre"]');await said.fill('#help-x','box cassée sous le rack');await said.click('#help-xs');
  await said.waitForSelector('#help-s:not(.hide)');
  await txt(adm,'#a-alerts',/❓ « box cassée sous le rack »/);
  const card=adm.locator('#a-alerts .alrow.hc',{hasText:'box cassée'});
  assert.match(await card.textContent(),/Allez le voir/);assert.ok(await card.locator('[data-rel="ZZ-Z04"]').count()===1,'🔓 Libérer le module toujours proposé');
  assert.ok(await card.locator('[data-hok="ZZ-Z04"]').count()===1);
  // cartes secondaires repliées après publication, ouvertes au toucher du titre
  /* v8.15 : carte 🔎 Contrôle qualité cachée tant qu'aucun stock n'est validé (contrôle à la fin) ; repli testé avec 🔥 Firebase */
  assert.ok(await adm.evaluate(()=>document.getElementById('a-qc').classList.contains('shut')));assert.equal(await adm.isVisible('#a-qcp'),false);
  // 🧮 simulation repliée, ouverte par « et si… »
  assert.ok(await adm.isHidden('#a-sim'));await adm.click('#a-simo');await adm.waitForSelector('#a-sim:not(.hide)');
  // 📉 pastille Firebase dans l'en-tête
  await adm.evaluate(()=>{window.__noFq=false;const d=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date());window.__fqSet({FQDAY:{d,inv:[],dev:{},iq:{}}});window.__st().drawStatut()});
  await txt(adm,'#fbpill',/📉 Firebase 📖 \d+ % · ✍️ \d+ %/);/* v8.8 : lectures + écritures */
  if(process.env.SHOT){await adm.evaluate(()=>scrollTo(0,0));await adm.screenshot({path:process.env.SHOT+'/v725_dash.png',fullPage:true})}
});

test('aide d\'un opérateur sans module (plan) : carte sans 🔓 ; classement en s / Galia', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const L=await linkOf(adm,'Libre (tous)'),a=await operator(t,L,'Rachid'),b=await operator(t,L,'Hamza');
  await mod(a,'ZZ-Z01',1);await mod(b,'ZZ-Z02',3);
  a.on('dialog',d=>d.accept());await a.click('#b-help');await a.click('[data-help="bloque"]');
  await txt(adm,'#a-alerts',/demande d'aide[\s\S]*🔒 Module bloqué[\s\S]*Il n'arrive pas à prendre de module/);
  const card=adm.locator('#a-alerts .alrow.hc',{hasText:'Module bloqué'});assert.equal(await card.locator('[data-rel]').count(),0);assert.equal(await card.locator('[data-hoku]').count(),1);
  const R=await adm.evaluate(async()=>{const r=await window.__st().rankData();return r.L.map(o=>o.sg)});
  assert.ok(R.length===2&&R[0]<=R[1],'classé du plus rapide au plus lent en s / Galia');
});
