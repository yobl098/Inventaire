// v11.3 (Younes, 23/12/2026) : 🔧 Missions = l'admin charge missions.xlsx (Excel V8), l'affecte à une personne ; le téléphone la guide box par box ; fichier de retour pour l'Excel V8.
// v13.1 : phrases courtes (« Déclarer sur MII »…)
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');
const {emuUp,emuDown,app,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const OUT=path.join(__dirname,'out'),shot=async(p,n)=>{if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/v113_${n}.png`})};
const ROWS=[['012463257','Découpe','CC2-C01','Déclarer le HU dans MES · Transférer le HU vers PR20'],['400111222','ZUND','ZZ-Z01','Booker au module ZZ-Z01'],['014085688','Découpe','CC1-C04','Rebooker au module CC1-C04'],
  [14222225,'Découpe','CF2-F05','Rebooker au module CF2-F05'],['400123456','AMS','AL2-L04','Booker au module AL2-L04'],['014085688','Découpe','CC1-C04','Rebooker au module CC1-C04'],['abc','Découpe','CC1-C04','Booker']];
function mkFile(name,rows=ROWS,extra=true){fs.mkdirSync(OUT,{recursive:true});const wb=XLSX.utils.book_new(),f=path.join(OUT,name);
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['N° Galia','Shopstock','Module','Action',...(extra?['Référence','Quantité']:[])],...rows.map(r=>[...r,...(extra?['PNSECRET01','735']:[])])]),'Missions');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['N° inventaire','INV-20261218-0731']]),'Info');XLSX.writeFile(wb,f);return f}
const vis=(p,s)=>p.waitForSelector(s,{state:'visible'}),txt=(p,re)=>p.waitForFunction(r=>new RegExp(r).test(document.getElementById('mis').innerText),re.source);
const reset=adm=>adm.evaluate(async()=>{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','mis'),{l:{},t:1});await F.setDoc(F.doc(db,'pub','ops'),{L:[],t:Date.now()})});
const send=async(adm,file,who)=>{await adm.evaluate(()=>window.__ck.page('mis'));await adm.setInputFiles('#mi-file',file);await vis(adm,'#mi-send');if(await adm.evaluate(()=>document.getElementById('mi-who').tagName==='SELECT'))await adm.selectOption('#mi-who',who);else await adm.fill('#mi-who',who);await adm.click('#mi-send');await adm.waitForFunction(()=>/envoyée/.test(document.getElementById('mi-m').textContent))};
const doc=adm=>adm.evaluate(async()=>{const {F,db}=__on.fx(),l=(await F.getDoc(F.doc(db,'pub','mis'))).data().l,id=Object.keys(l)[0];return {id,l,d:(await F.getDoc(F.doc(db,'mis',id))).data()}});
const op=async(t,o={})=>{const a=await app(t,{v10:true,...o});await a.page.evaluate(()=>window.__mis.load());return a};

test('pastille, cache, règles, lecture des actions', async (t) => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),r=fs.readFileSync(path.join(__dirname,'..','firestore.rules'),'utf8');
  assert.match(h,/id="ver">v1[1-9]\.\d+ · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[1-9]\.\d+/);assert.match(r,/match \/mis\/\{id\}/);
  const {page}=await app(t);const A=s=>page.evaluate(s=>window.__mis.act(s),s);
  assert.deepEqual(await A('Déclarer le HU dans MES · Transférer le HU vers PR30'),{a:['D','T'],s:'PR30'});assert.deepEqual(await A('Rebooker au module CC1-C04'),{a:['R'],s:''});
  assert.deepEqual(await A('Transférer le HU vers PR20 · Booker au module X'),{a:['T','B'],s:'PR20'});assert.deepEqual(await A('Chercher le HU dans MES / RCSoft'),{a:['C'],s:''});assert.deepEqual(await A('autre'),{a:[],s:''});
});

test('parcours complet : charger, affecter, PIN, corriger, mauvaise box, bloqué, introuvable, redonner, retour, terminer', {timeout:120000}, async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await reset(adm);
  await adm.evaluate(async()=>{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','ops'),{L:[{n:'Omar',h:await __acc.h('Omar','1234'),l:4},{n:'Said',h:await __acc.h('Said','55555'),l:5}],t:Date.now()});await __v111.accLoad()});
  await adm.evaluate(()=>window.__ck.page('mis'));await adm.setInputFiles('#mi-file',mkFile('mis_bad.xlsx',[],false));await adm.waitForFunction(()=>/Aucune anomalie/.test(document.getElementById('mi-m').textContent));
  await adm.setInputFiles('#mi-file',mkFile('mis.xlsx'));await vis(adm,'#mi-send');const pv=await adm.textContent('#mi-new');assert.match(pv,/5 missions/);assert.match(pv,/INV-20261218-0731/);assert.match(pv,/1 ligne\(s\) illisible/);assert.match(pv,/1 doublon/);
  await adm.click('#mi-send');assert.match(await adm.textContent('#mi-m'),/Choisissez la personne/);await adm.selectOption('#mi-who','Omar');await shot(adm,'adm1');await adm.click('#mi-send');await adm.waitForFunction(()=>/5 missions envoyées à Omar/.test(document.getElementById('mi-m').textContent));
  let D=await doc(adm);assert.equal(D.d.L.length,5);assert.ok(!/PNSECRET|735/.test(JSON.stringify(D.d.L)),'ni PN ni quantité en ligne');assert.deepEqual(D.l[D.id].p,{Omar:5});assert.ok(D.d.L.some(x=>x.g==='014222225'),'zéro en tête remis');
  // opérateur
  const {page:o,errors}=await op(t);await o.evaluate(()=>window.__acc.load());await vis(o,'#mis.hide',).catch(()=>{});
  await o.evaluate(()=>{const e=document.querySelector('#mi-h0');if(!e||!e.innerHTML)throw 0}).catch(async()=>{await o.evaluate(()=>{const d=document.createElement('div');d.id='mi-h0';document.getElementById('v-start').prepend(d);return window.__mis.load()})});
  await o.waitForTimeout(500);assert.equal(await o.locator('[data-mis]').count(),0,'v14.2 : personne choisi = rien, pas de liste de noms');await o.evaluate(()=>{__on.S().op='Omar';return window.__mis.load()});
  await vis(o,'[data-mis]');assert.match(await o.textContent('[data-mis]'),/Mes missions.*5 anomalies à corriger/s);await shot(o,'home');await o.click('[data-mis]');
  await o.fill('#mi-pin','9999');await txt(o,/PIN incorrect/);await o.fill('#mi-pin','1234');
  await txt(o,/Mission 1 \/ 5/);await txt(o,/AL2-L04/);await txt(o,/400 123 456/);await shot(o,'go');
  await o.fill('#mi-in','400999999');await txt(o,/pas la bonne box/);await o.fill('#mi-in','400123456');await txt(o,/Bonne box/);await txt(o,/Booker sur RCSoft/);await shot(o,'fix');await o.click('[data-a="done"]');
  // 2 défauts : déclarer puis transférer ; blocage au 2e
  await txt(o,/Mission 2 \/ 5/);await txt(o,/CC1-C04/);await o.fill('#mi-in','S012463257');await txt(o,/aussi dans tes missions/);await shot(o,'autre');await o.click('[data-a="jump"]');await txt(o,/CC2-C01/);
  await o.fill('#mi-in','012463257');await txt(o,/1\.\s+Déclarer sur\s+MII/);await txt(o,/2\. Transférer la boxe vers PR20/);await o.click('[data-a="done"]');await txt(o,/Fait/);await shot(o,'deux');
  await o.click('[data-a="why"]');await txt(o,/Pourquoi/);await shot(o,'why');await o.click('[data-w="acc"]');
  await txt(o,/Mission 3 \/ 5/);await txt(o,/CC1-C04/);await o.click('[data-a="nf"]');await txt(o,/modules à côté/);await o.click('[data-a="nfok"]');
  await txt(o,/Mission 4 \/ 5/);await txt(o,/CF2-F05/);
  // admin : suivi en direct
  await adm.waitForFunction(()=>/3 \/ 5/.test(document.getElementById('mi-lots').textContent));const lt=await adm.innerText('#mi-lots');assert.match(lt,/012463257 · CC2-C01/);assert.match(lt,/Pas d'accès \(déjà fait : Déclarer sur MII\)/);assert.match(lt,/introuvable/);await shot(adm,'adm2');
  // redonner les 2 non corrigées à Said
  assert.equal(await adm.inputValue('#mi-w'),'b','les non corrigées d\'abord');await adm.selectOption('#mi-to','Said');await adm.click('#mi-mvb');await adm.waitForFunction(()=>/2 missions données à Said/.test(document.getElementById('mi-m').textContent));
  D=await doc(adm);assert.deepEqual(D.l[D.id].p,{Omar:2,Said:2});assert.deepEqual(Object.keys(D.d.r),['400123456']);
  await txt(o,/Mission 2 \/ 3/);
  // rechargement : la liste reprend où elle était
  await o.fill('#mi-in','014222225');await txt(o,/Libérer le HU et le booker sur\s+CF2-F05/);await o.click('[data-a="done"]');await txt(o,/ZZ-Z01/);await o.fill('#mi-in','400111222');await o.click('[data-a="done"]');await txt(o,/Missions terminées/);await txt(o,/3 corrigées/);await shot(o,'fin');
  await adm.waitForFunction(async()=>{const {F,db}=__on.fx(),l=(await F.getDoc(F.doc(db,'pub','mis'))).data().l;return JSON.stringify(Object.values(l)[0].p)==='{"Said":2}'},null,{polling:300});
  await o.click('.mift [data-a="close"]');assert.equal(await o.isVisible('#mis'),false);
  // retour puis terminer
  const X=readXlsx(await downloadTo(adm,'[data-mix]','retour.xlsx'));assert.deepEqual(X.Retour[0].slice(0,5),['N° Galia','Shopstock','Module','Action','État']);
  const R=Object.fromEntries(X.Retour.slice(1).map(r=>[r[0],r]));assert.equal(R['400123456'][4],'Corrigé');assert.equal(R['400123456'][6],'Omar');assert.match(R['400123456'][7],/^\d\d\/\d\d\/\d{4}$/);assert.equal(R['012463257'][4],'À faire');assert.equal(X.Info[0][1],'INV-20261218-0731');
  await downloadTo(adm,'[data-mie]','retour2.xlsx');await adm.waitForFunction(()=>/peut encore lire le retour/.test(document.getElementById('mi-m').textContent));
  /* v14.5 : gardée 14 jours pour l'Excel, personne dans la ligne */assert.deepEqual(await adm.evaluate(async id=>{const {F,db}=__on.fx();return [(await F.getDoc(F.doc(db,'mis',id))).data().open,Object.values((await F.getDoc(F.doc(db,'pub','mis'))).data().l).map(x=>[x.p,x.z>0])]},D.id),[false,[[{},true]]]);
  await vis(adm,'[data-mil]');assert.deepEqual(errors,[]);await reset(adm);
});

test('règles : un téléphone ne peut changer que le résultat d\'une box de la liste', async (t) => {
  const adm=await adminLogin(t);await reset(adm);await send(adm,mkFile('mis.xlsx'),'Omar');const {id}=await doc(adm);
  const {page:o}=await op(t);await o.evaluate(()=>window.__mis.load());
  const w=(u,op='updateDoc')=>o.evaluate(async([id,u,op])=>{const m=await __mis.fx();try{await m.F[op](m.F.doc(m.db,'mis',id),u);return 'écrit'}catch(e){return e.code}},[id,u,op]);
  assert.equal(await w({'r.400123456':{st:'ok',by:'Omar',t:1},k:'400123456'}),'écrit');
  assert.equal(await w({'r.999999999':{st:'ok',by:'Omar',t:1},k:'999999999'}),'permission-denied','pas dans la liste');
  assert.equal(await w({'r.400111222':{st:'ok',t:1},'r.14085688':{st:'ok',t:1},k:'400111222'}),'permission-denied','une seule box à la fois');
  assert.equal(await w({'r.400111222':{st:'zz',t:1},k:'400111222'}),'permission-denied');assert.equal(await w({'r.400111222':{st:'ok',pn:'X',t:1},k:'400111222'}),'permission-denied');
  assert.equal(await w({L:[]}),'permission-denied');assert.equal(await w({open:false}),'permission-denied');assert.equal(await w({no:'x'},'setDoc'),'permission-denied');
  assert.equal(await o.evaluate(async()=>{const m=await __mis.fx();try{await m.F.getDocs(m.F.collection(m.db,'mis'));return 'lu'}catch(e){return e.code}}),'permission-denied','pas de liste');
  await reset(adm);
});

test('caméra : le QR de la bonne box est reconnu tout seul', async (t) => {
  const adm=await adminLogin(t);await reset(adm);await send(adm,mkFile('mis1.xlsx',[ROWS[4]]),'Omar');
  const {page:o}=await op(t,{camera:true});await o.evaluate(()=>{const d=document.createElement('div');d.id='mi-h0';if(!document.getElementById('mi-h0'))document.getElementById('v-start').prepend(d);return window.__mis.load()});
  await o.click('[data-mis]');await o.click('#mis [data-n="Omar"]');await txt(o,/400 123 456/);await o.click('[data-a="cam"]');await txt(o,/Bonne box/);await reset(adm);
});

test('arabe : aucun texte français dans les missions', async (t) => {
  const adm=await adminLogin(t);await reset(adm);await send(adm,mkFile('mis.xlsx'),'Omar');
  const {page:o}=await op(t,{lang:'ar'});await o.evaluate(()=>{const d=document.createElement('div');d.id='mi-h0';if(!document.getElementById('mi-h0'))document.getElementById('v-start').prepend(d);return window.__mis.load()});
  const chk=async n=>{const x=await o.evaluate(()=>[...document.querySelectorAll('#mis *,[data-mis] *')].flatMap(e=>[...e.childNodes].filter(c=>c.nodeType===3).map(c=>c.data).concat(e.placeholder||[])).filter(s=>s.trim()&&window.__arFr(s,['Omar'])));assert.deepEqual(x,[],n)};
  await vis(o,'[data-mis]');await chk('accueil');await o.click('[data-mis]');await chk('qui');await o.click('#mis [data-n="Omar"]');await txt(o,/400 123 456/);assert.equal(await o.getAttribute('#mis','dir'),'rtl');await chk('box');await shot(o,'ar_go');
  await o.fill('#mi-in','012463257');await txt(o,/012 463 257/);await chk('autre box');await o.click('[data-a="jump"]');await o.fill('#mi-in','012463257');await txt(o,/PR20/);await chk('corriger');await shot(o,'ar_fix');await o.click('[data-a="why"]');await chk('pourquoi');await o.click('[data-a="back2"]');await o.click('[data-a="list"]');await chk('liste');await reset(adm);
});

test('vrai accueil : la tuile jaune est en haut, « Mes missions » si le nom est le sien', async (t) => {
  const adm=await adminLogin(t);await reset(adm);await send(adm,mkFile('mis.xlsx'),'Omar');
  const {page:o,errors}=await op(t);await o.addInitScript(()=>{window.__oldUI=0});await o.evaluate(()=>{const s=JSON.parse(localStorage.getItem('inv_galia_v1')||'{}');s.op='omar';localStorage.setItem('inv_galia_v1',JSON.stringify(s))});await o.reload();
  await vis(o,'#hm0 [data-mis]');assert.match(await o.textContent('#hm0 [data-mis]'),/Mes missions.*5 boxes/s); /* v12.0 : libellé court */await shot(o,'home9');
  await o.click('#hm0 [data-mis]');await txt(o,/Mission 1 \/ 5/);await o.click('[data-a="list"]');await txt(o,/012 463 257/);await shot(o,'liste');await o.click('.mix [data-a="close"]');await vis(o,'#hm0 [data-mis]');assert.deepEqual(errors,[]);await reset(adm);
});
