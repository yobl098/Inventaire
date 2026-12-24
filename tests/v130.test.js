// v13.0 : admin en noir et jaune, un seul bouton (Préparer → Démarrer → Direct → Contrôler → Finir, alerte plein écran, onglets) et nouvel écran TV avec le bouton « Admin ».
// Parcours complet avec 2 vrais opérateurs (émulateur Firebase) ; hauteur contrôlée à 390 × 664 ; anciens écrans gardés avec window.__old13 (tests/harness.js).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {openApp,count,typeScan}=require('./harness');
const {emuUp,emuDown,app,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const V13={v10:true,v102:true,v103:true,v13:true};
const kind=(p,k,ms=20000)=>p.waitForFunction(k=>window.__u13&&window.__u13.k()===k,k,{timeout:ms});
const sees=(p,re,ms=20000,sel='#a13')=>p.waitForFunction(([r,s])=>new RegExp(r).test(document.querySelector(s).innerText.replace(/\s+/g,' ')),[re.source,sel],{timeout:ms});
const C=(p,a,r='#a13')=>p.click(`${r} [data-a13="${a}"]`);
const shot=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(300);await p.screenshot({path:process.env.SHOT+'/v130_'+n+'.png'})}};
const emo=(p,sel='#a13')=>p.evaluate(s=>(document.querySelector(s).innerText.match(/\p{Extended_Pictographic}/gu)||[]).join(''),sel);
const fits=async(p,n)=>{const r=await p.evaluate(()=>[document.documentElement.scrollHeight-innerHeight,document.documentElement.scrollWidth-innerWidth]);assert.ok(r[0]<=1&&r[1]<=0,`${n} tient sans défiler (${r})`);assert.equal(await emo(p),'',n+' sans emoji')};
async function admin(t){const {page:a,errors}=await app(t,{admin:true,...V13});a.on('dialog',d=>d.accept());await a.setViewportSize({width:390,height:664});
  await a.click('#b-admin');await kind(a,'login');assert.ok(await a.isVisible('#a-pass'));assert.ok(await a.isHidden('#a-statut'));await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await kind(a,'prep');return {a,errors}}

test('parcours complet : préparer, démarrer, alerte, valider, contrôler, finir', {timeout:170000}, async (t) => {
  await wipe();const {a,errors}=await admin(t);
  /* ① Préparer */
  assert.match(await a.textContent('#ver'),/^v1[3-9]\./);assert.ok(await a.isDisabled('#a13 [data-a13="pub"]'));
  assert.equal(await a.locator('#a13 .tl13 button').count(),6);await a.click('#a13 [data-s="*"]');await sees(a,/Publier 602 modules/);await a.click('#a13 [data-s="*"]');await sees(a,/Publier/);assert.ok(await a.isDisabled('#a13 [data-a13="pub"]'));
  await a.click('#a13 [data-s="ZUND"]');await a.click('#a13 [data-s="ABL"]');await sees(a,/Publier 8 modules/);await a.fill('#o13','23:58');await sees(a,/23:58/);await fits(a,'Préparer');
  /* racks et options : l'ancienne carte, puis retour */
  await a.click('#a13 [data-p="nw"]');await kind(a,'pg');assert.ok(await a.isVisible('#a-prepc'));await C(a,'back');await kind(a,'prep');
  await C(a,'pub');await sees(a,/Votre nom/,5000,'#sh13');await a.fill('#by13','Younes');await C(a,'bys','#sh13');
  /* ② Démarrer */
  await kind(a,'dep');await sees(a,/Équipe prête 0/);await fits(a,'Démarrer');
  const id=await a.evaluate(()=>__on.S().adm.on.id),link=await a.getAttribute('#a-list [data-op="Libre (tous)"]','data-link');assert.ok(await a.evaluate(()=>__on.S().adm.rows[0].c.length)===2);
  await a.click('#a13 [data-k="qr"]');await a.waitForSelector('#qr13 svg');await C(a,'shut','#sh13');
  const op=async n=>{const {page}=await app(t,{hash:link.slice(link.indexOf('#'))});await page.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));await page.fill('#op',n);await page.click('#b-start');return page};
  const [said,omar]=await Promise.all([op('Said'),op('Omar')]);
  await sees(a,/Équipe prête 0 \/ 2/);await shot(a,'dep');await a.click('#a13 [data-jok] >> nth=0');await sees(a,/Équipe prête 1 \/ 2/);await a.click('#a13 [data-jok]');await sees(a,/Équipe prête 2 /);assert.equal(await a.locator('#a13 [data-jok]').count(),0);
  await C(a,'top');for(const p of [said,omar])await p.waitForFunction(()=>!document.getElementById('pick').classList.contains('hide')&&__on.S().sess,null,{timeout:20000});
  let k=0;const G={};
  const stk=async(p,s)=>{const b=p.locator(`#pick-stk [data-stk="${s}"]`);await b.waitFor({timeout:15000});await b.click()};
  const take=async(p,m)=>{await p.click(`#pick-plan [data-m="${m}"]`);await count(p,1)},scan=async(p,m,g)=>{g=g||'4001300'+String(++k).padStart(2,'0');G[m]=G[m]||g;await typeScan(p,'S'+g);await p.waitForFunction(m=>__on.S().scans.some(z=>z.e===m),m);await p.click('#b-end');await p.waitForSelector('#pick:not(.hide)')};
  /* top reçu : le 1er module fait passer au Direct */
  await said.waitForFunction(()=>window.__v109.get().ONINV&&window.__v109.get().ONINV.gt||1);await stk(said,'ZUND');await stk(omar,'ZUND');await take(said,'ZZ-Z01');
  await kind(a,'dir');await sees(a,/ZUND 0 \/ 7/);assert.equal(await a.locator('#a13 .sk13 .c').count(),1);assert.equal(await a.locator('#a13 .sk13 i').count(),8);await fits(a,'Direct');
  /* alerte plein écran */
  await take(omar,'ZZ-Z02');await omar.evaluate(id=>{const X=__on.fx();return X.F.updateDoc(X.F.doc(X.db,'inv',id,'m','ZZ-Z02'),{help:{k:'nogalia',t:Date.now()}})},id);
  await kind(a,'al');await sees(a,/ZUND, ZZ-Z02 Omar a besoin d’aide .*Galia lisible/);await fits(a,'Alerte');await shot(a,'al');
  assert.deepEqual(await a.evaluate(()=>window.__ck.todo().map(x=>x.s).filter(x=>!x||/aide/.test(x))),['Omar a besoin d’aide · ZZ-Z02'],'Détails : la demande d’aide a son texte');await C(a,'snz');await kind(a,'dir');await sees(a,/1 alerte mise de côté/);await a.click('#a13 [data-t="eq"]');await sees(a,/Omar ZZ-Z02, attend votre réponse/);await fits(a,'Équipe');
  await a.click('#a13 [data-t="dir"]');await C(a,'uns');await kind(a,'al');await a.click('#a13 [data-hok]');await kind(a,'dir');await sees(a,/Rien à faire/);
  /* libérer un module depuis le plan */
  await a.click('#a13 [data-t="map"]');await a.click('#a13 .ch13 [data-s="ZUND"]');assert.ok(await a.locator('#a13 .plan .m.s').count()===2);await fits(a,'Plan');await a.click('#a13 .plan [data-m="ZZ-Z02"]');await sees(a,/En cours par Omar/,5000,'#sh13');
  await a.click('#sh13 [data-rel="ZZ-Z02"]');await a.waitForFunction(()=>document.querySelectorAll('#a13 .plan .m.s').length===1,null,{timeout:15000});await C(a,'shut','#sh13').catch(()=>{});
  await scan(said,'ZZ-Z01');await a.click('#a13 [data-t="dir"]');
  for(const m of ['ZZ-Z03','ZZ-Z04','ZZ-Z05','ZZ-Z06','ZZ-Z07','ZZ-Z02']){await take(said,m);await scan(said,m)}
  /* ③ un seul bouton : valider le stock */
  await sees(a,/ZUND est terminé 7 modules comptés, 7 boxes Valider ZUND/);assert.equal(await a.locator('#a13 .b13').count(),1,'un seul bouton jaune');await fits(a,'Valider');await shot(a,'val');await C(a,'val');await sees(a,/ZUND validé/);
  await said.evaluate(()=>window.__stkBack&&window.__stkBack());
  if(!await said.locator('#pick-stk [data-stk="ABL"]').isVisible())await said.waitForSelector('#pick-stk [data-stk="ABL"]',{timeout:15000});await stk(said,'ABL');await take(said,'ABL');await scan(said,'ABL');
  await sees(a,/ABL est terminé/);await C(a,'val');await sees(a,/validé Faites recompter/);
  /* un 2e appareil admin : l'inventaire en cours est proposé, un toucher l'ouvre */
  const {a:a2}=await admin(t);await sees(a2,/ABL, ZUND Inventaire en cours, créé par Younes/);await a2.click('#a13 [data-opo]');await kind(a2,'dir');await sees(a2,/ZUND validé/);await a2.close();
  /* ④ contrôle : lancé sur l'ancienne page, suivi en violet */
  await a.evaluate(()=>{const x=[...document.querySelectorAll('#a13 [data-a13="qcn"]')][0];x.dataset.s='ABL';x.click()});await kind(a,'pg');await a.waitForSelector('#a-qcgo:not([disabled])');await a.fill('#a-qcp','100');await a.waitForSelector('#a-qcgo:not([disabled])');await a.click('#a-qcgo');
  await kind(a,'qc');await sees(a,/Contrôle ABL 0 \/ 1/);await fits(a,'Contrôle');
  await omar.waitForFunction(()=>(window.__qcl||[]).length===1,null,{timeout:20000});await omar.click('#pick-qcok');await count(omar,1);await typeScan(omar,'S400139999');await omar.waitForFunction(()=>__on.S().scans.some(z=>z.q));await omar.click('#b-end');
  await sees(a,/1 \/ 1.*ABL ne correspond pas/);await shot(a,'qc');await a.click('#a13 [data-k="rc"]');await sees(a,/Qui le recompte/,5000,'#sh13');await C(a,'qac','#sh13');await sees(a,/ABL est contrôlé/);await C(a,'qvf');
  /* ⑤ finir */
  await kind(a,'dir');await sees(a,/ZUND est validé/);await a.click('#a13 [data-a13="close"]');await kind(a,'fin');await sees(a,/8 modules 8 boxes/);await sees(a,/Nouvel inventaire/);await shot(a,'fin');
  assert.equal(await a.evaluate(async id=>{const FX=__on.fx();return (await FX.F.getDocFromServer(FX.F.doc(FX.db,'inv',id))).data().open},id),false);
  const [dl]=await Promise.all([a.waitForEvent('download',{timeout:20000}),a.click('#a13 [data-i="a-oxls"]')]);assert.match(dl.suggestedFilename(),/\.xlsx$/);
  await a.click('#a13 [data-i="a-reopen"]');await kind(a,'dir');await a.click('#a13 [data-a13="close"]');await kind(a,'fin');
  await a.click('#a13 [data-a13="new"]');await kind(a,'prep');await sees(a,/Comme hier : ABL, ZUND/);assert.equal(await a.evaluate(()=>__on.S().adm.on||null),null);
  assert.equal(await a.evaluate(()=>window.__e13?String(window.__e13):''),'');assert.deepEqual(errors,[]);
  /* écran TV réel de cet inventaire (clôturé) : fin en vert, « Admin » ramène à l'app admin */
  const {page:tv}=await app(t,{search:'?tv='+id,...V13});await tv.setViewportSize({width:1280,height:720});await tv.waitForSelector('#v-tv .ok3',{timeout:20000});assert.match(await tv.innerText('#v-tv .ok3'),/8\s*modules/);
  await tv.click('#tv-adm');await tv.waitForFunction(()=>location.search==='?admin'&&window.__u13&&/login|prep/.test(window.__u13.k()||''),null,{timeout:20000});
});

test('Plus : toutes les pages s’ouvrent et le retour marche ; réglages, écran TV, déconnexion', {timeout:90000}, async (t) => {
  await wipe();const {a,errors}=await admin(t);await a.click('#a13 [data-t="plus"]');await kind(a,'plus');assert.equal(await emo(a),'');
  const want={fiab:'#a-fiab',mis:'#a-mis',hist:'#a-hist',lbl:'#ck-empty',rnk:'#a-rnk',acc:'#a-acc',simu:'#a-simu',cons:'#a-consc'};
  for(const [p,sel] of Object.entries(want)){await a.click(`#a13 [data-p="${p}"]`);await kind(a,'pg');assert.ok(await a.isVisible(sel),p+' visible');assert.ok(await a.isHidden('#ck-nav'),'ancien menu caché');assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p+' pas plus large que l’écran');await C(a,'back');await kind(a,'plus')}
  await a.click('#a13 [data-k="reg"]');const s0=await a.getAttribute('#sh13 [data-a13="snd"]','aria-checked');await C(a,'snd','#sh13');await a.waitForFunction(s=>document.querySelector('#sh13 [data-a13="snd"]').getAttribute('aria-checked')!==s,s0);
  await a.keyboard.press('Escape');assert.ok(await a.isHidden('#sh13'));
  await a.click('#a13 [data-a13="tv"]');await a.waitForFunction(()=>/tv/.test(location.search)&&document.querySelector('#v-tv .no3'),null,{timeout:15000});assert.match(await a.innerText('#v-tv'),/Pas d’inventaire en ce moment/);
  await a.click('#tv-adm');await kind(a,'prep');await a.click('#a13 [data-t="plus"]');await a.click('#a13 [data-k="reg"]');await C(a,'out','#sh13');await kind(a,'login');assert.deepEqual(errors,[]);
});

test('écran TV : tout le magasin, un stock, cloche, contrôle, fin, top départ, sans défiler', {timeout:60000}, async (t) => {
  const {page:p,browser,errors}=await openApp({search:'?tv',...V13});t.after(()=>browser.close());
  const set=o=>p.evaluate(o=>{const now=Date.now(),sh=['Découpe','ZUND'],D=window.__all13('Découpe'),Z=window.__all13('ZUND'),L=[],add=(id,u,st,i)=>L.push({id,op:u,nm:u,uid:u,st,pre:10,n:st==='ok'?10:0,t0:now-(60-i*.1)*6e4,t1:st==='ok'?now-(60-i*.1)*6e4+(u==='Amar'?38e3:47e3):0});
    const n=o.all?424:100;D.slice(0,n).forEach((id,i)=>add(id,i%2?'Amar':'Said','ok',i));Z.forEach((id,i)=>add(id,'Rachid','ok',i));if(!o.all)add(D[n],'Omar','encours',590);
    if(o.help)L[L.length-1].help={k:'comptage',t:now};if(o.none)L.length=0;const inv={no:'INV-T',shops:sh,mods:[...D,...Z],open:!o.closed,vs:{ZUND:now},obj:now+36e5,...(o.go?{go:true}:{})};if(o.qc)inv.qc={mods:Z.slice(0,2),sh:{ZUND:{t:now}},vf:{},rs:{},as:{[Z[0]]:'a'},cn:{a:'Amar'}};
    window.__tvSet(inv,L,['Amar','Said','Omar','Rachid'].map(u=>({uid:u,nm:u,op:u,la:now,t:now})),o.qc?[{id:Z[0],uid:'a',nm:'Amar',st:'encours',gl:[]}]:[])},o);
  const T=()=>p.evaluate(()=>document.getElementById('v-tv').innerText.replace(/\s+/g,' ')),ok=async n=>{for(const [w,h] of [[1920,1080],[1280,720],[1180,820],[1366,768]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(60);const r=await p.evaluate(()=>[document.documentElement.scrollHeight-innerHeight,document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('.lf3,.rt3,.mn3')].map(e=>Math.max(e.scrollHeight-e.clientHeight,e.scrollWidth-e.clientWidth))]);assert.ok(r.every(x=>x<=2),`${n} ${w}×${h} : ${r}`)}assert.equal(await emo(p,'#v-tv'),'')};
  await ok('vide');assert.match(await T(),/Admin .*Pas d’inventaire en ce moment/);
  await set({help:1});let x=await T();assert.match(x,/Inventaire général/);assert.match(x,/Découpe 100 \/ 424/);assert.match(x,/ZUND validé/);assert.match(x,/Fin prévue/);assert.match(x,/1 Amar .*3,8 s 2 Said/);assert.equal(await p.locator('#v-tv .sk13 i').count(),431);assert.equal(await p.locator('.tvsvg').count(),0,'plus de plan de l’usine');await ok('magasin');
  await p.click('#tv-bell');assert.match(await p.innerText('#tv-bp'),/Omar, .*comptage faux/);await p.click('#v-tv h1');assert.equal(await p.locator('#tv-bp').count(),0);
  await p.click('#v-tv [data-tvs="Découpe"]');x=await T();assert.match(x,/Tous les stocks Découpe/);assert.match(x,/Modules faits 100 \/ 424/);assert.match(x,/En ce moment \S+ Omar/);assert.equal(await p.locator('#tv-pl3 .m').count(),424);await ok('Découpe');
  await p.click('#tv-back');assert.match(await T(),/Inventaire général/);
  await set({qc:1});assert.match(await T(),/contrôle 0 \/ 2/);assert.equal(await p.locator('#v-tv .sk13 i.q').count(),2);await p.click('#v-tv [data-tvs="ZUND"]');assert.match(await T(),/Modules recomptés 0 \/ 2 .*Contrôleurs ZZ-Z01 Amar/);await ok('contrôle');await p.click('#tv-back');
  await set({go:1,none:1});assert.match(await T(),/En attente du top départ, 4 personnes prêtes/);await ok('top départ');
  await set({all:1,closed:1});x=await T();assert.match(x,/Inventaire terminé 431 modules/);assert.match(x,/Bravo Amar, Said et Rachid/);await ok('fin');
  assert.equal(await p.getAttribute('#tv-adm','href'),'/index.html?admin');assert.deepEqual(errors,[]);
});
