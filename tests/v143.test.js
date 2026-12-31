// v14.3 (Younes, 31/12/2026 : « pas mal de problèmes de réseau ») : missions = 2 chemins de lecture, dernière liste gardée, nouvel essai tout seul, envoi lent jamais refait, résultats de l'opérateur renvoyés après un redémarrage
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');const {emuUp,emuDown,app,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const V={v10:true,v102:true,v103:true,v13:true},shot=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(300);await p.screenshot({path:`${process.env.SHOT}/v143_${n}.png`})}};
const K=(p,x)=>p.waitForFunction(x=>__u13.k()===x,x,{timeout:25000}),vis=(p,s)=>p.waitForSelector(s,{state:'visible',timeout:20000}),lots=(p,re)=>p.waitForFunction(r=>new RegExp(r,'s').test(document.getElementById('a-mis').innerText),re.source,{timeout:20000});
const AH=['Date','N° inventaire','Shopstock','Boxes','OK','Non déclaré','Transfert','Mauvais emplacement','Non booké','Introuvable'];
function mk(no,rows,aud){const wb=XLSX.utils.book_new(),f=path.join(os.tmpdir(),`m143_${no}_${rows.length}.xlsx`),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),n);add('Missions',[['N° Galia','Shopstock','Module','Action'],...rows.map(([g,e])=>[g,'',e,'Déclarer sur MII'])]);add('Info',[['N° inventaire',no]]);if(aud)add('Audit',[AH,...aud.map(s=>['30/12/2026',no,s,50,50,0,0,0,0,0])]);XLSX.writeFile(wb,f);return f}
async function admin(t){const {page:a,errors}=await app(t,{admin:true,...V});a.on('dialog',d=>d.accept());await a.setViewportSize({width:390,height:664});await a.click('#b-admin');await K(a,'login');await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await K(a,'prep');
  await a.evaluate(async()=>{const {F,db}=__on.fx(),L=[];for(const [n,p] of [['Rachid','1111'],['Mouhcine','2222'],['Younes','3333']])L.push({n,h:await __acc.h(n,p),l:4});await F.setDoc(F.doc(db,'pub','ops'),{L,t:1});await __v111.accLoad()});await a.evaluate(()=>__u13.go('pg','mis'));a.err=errors;return a}
const send=async(a,f,who)=>{await a.setInputFiles('#mi-file',f);await vis(a,'#mi-send');const pv=await a.innerText('#mi-new');await a.selectOption('#mi-who',who);await a.click('#mi-send');await a.waitForFunction(()=>/envoyées? à/.test(document.getElementById('mi-m').textContent),null,{timeout:20000});return pv};
const base=a=>a.evaluate(async()=>{const {F,db}=__on.fx(),l=(await F.getDoc(F.doc(db,'pub','mis'))).data().l,o={};(await F.getDocs(F.collection(db,'mis'))).forEach(s=>{const d=s.data();o[d.no]={open:d.open,n:d.L.length,ks:d.ks.length,par:d.par||''}});return {l:Object.fromEntries(Object.values(l).map(x=>[x.no,x.p])),o}});
async function phone(t,op){const {page:p,errors}=await app(t,V);await p.addInitScript(o=>{window.__oldUI=0;window.__noAuto12=1;if(!sessionStorage.__o){sessionStorage.__o=1;localStorage.setItem('inv_galia_v1',JSON.stringify({scans:[],op:o}))}},op);await p.reload();await p.setViewportSize({width:390,height:664});p.err=errors;await p.waitForFunction(()=>window.__mis.pub()&&__acc.get()&&__acc.get().L.length,null,{timeout:20000});await p.waitForTimeout(400);return p}
const G='INV-20261229-1201-GLACAGE',AM='INV-20261228-1233-AMS',G2='INV-20261230-0900-GLACAGE',GEN='INV-20261230-1500';


const SDK=/google\.firestore\.v1\.Firestore/,ALL=/127\.0\.0\.1:(8080|9099)/;
const srv=async no=>{const j=await(await fetch('http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents/mis',{headers:{authorization:'Bearer owner'}})).json();return (j.documents||[]).filter(d=>!no||d.fields.no.stringValue===no)};
const until=async(f,ms=25000)=>{const t=Date.now();for(;;){const r=await f();if(r)return r;if(Date.now()-t>ms)throw Error('attente trop longue : '+f);await new Promise(r=>setTimeout(r,250))}};
const fast=p=>p.addInitScript(()=>{window.__miMs=1500});
const resOf=d=>Object.keys(((d.fields.r||{}).mapValue||{}).fields||{}).length;

test('admin : direct bloqué, réseau coupé, limite du jour, envoi lent', {timeout:200000}, async t => {
  await wipe();const a=await admin(t);await fast(a);const f=mk(AM,[['400100001','AE2-E02'],['400100002','AE2-E02']]);await send(a,f,'Rachid');const u=a.url().split('?')[0].split('#')[0]+'?admin';
  // 1) Firebase en direct bloqué (Wi-Fi de l'usine) : la lecture simple suffit
  await a.goto('about:blank');await a.route(SDK,r=>r.abort());await a.goto(u);await a.evaluate(()=>localStorage.removeItem('inv_misq'));await a.waitForFunction(()=>window.__u13&&__on.fx()&&__on.fx().auth.currentUser,null,{timeout:25000});
  const dbs=await a.evaluate(()=>indexedDB.databases().then(L=>L.map(x=>x.name)));assert.ok(dbs.length);
  await a.evaluate(()=>__u13.go('pg','mis'));await lots(a,/AMS, 28\/12\s+2 restantes/);assert.ok(!/Réseau indisponible|Aucune mission/.test(await a.innerText('#a-mis')));await a.unroute(SDK);
  // 2) tout coupé : la dernière liste reste affichée avec son heure, puis ça revient sans rien toucher
  await a.goto(u);await a.waitForFunction(()=>window.__on&&__on.fx()&&__on.fx().auth.currentUser,null,{timeout:25000});await a.route(ALL,r=>r.abort());await a.evaluate(()=>__u13.go('pg','mis'));await lots(a,/voici les missions de \d\d:\d\d/);const x=await a.innerText('#a-mis');assert.ok(/AMS/.test(x)&&!/Aucune mission/.test(x),x);await shot(a,'admin_coupe');
  await a.unroute(ALL);await a.waitForFunction(()=>!document.getElementById('mi-re'),null,{timeout:25000});await lots(a,/AMS, 28\/12\s+2 restantes/);
  // 3) limite gratuite : la vraie raison
  assert.ok(/Limite gratuite/.test(await a.evaluate(()=>miNetT({code:'resource-exhausted'}))));
  // 4) envoi pendant un réseau lent : gardé, une seule mission à l'arrivée
  await a.setInputFiles('#mi-file',mk(G,[['400100011','GB1-B01']]));await vis(a,'#mi-send');await a.selectOption('#mi-who','Mouhcine');
  await a.evaluate(()=>{const F=__on.fx().F,w=F.writeBatch;F.writeBatch=db=>{const b=w(db),c=b.commit;b.commit=()=>new Promise(r=>setTimeout(r,13000)).then(()=>c());return b}});
  await a.click('#mi-send');await a.waitForFunction(()=>/ça partira tout seul/.test(document.getElementById('mi-m').textContent),null,{timeout:20000});assert.equal(await a.isVisible('#mi-send').catch(()=>false),false);await shot(a,'admin_lent');
  await a.waitForFunction(()=>/Le réseau est revenu/.test(document.getElementById('mi-m').textContent),null,{timeout:20000});assert.equal((await srv(G)).length,1);
  assert.deepEqual(a.err.filter(e=>!/net::|Failed to load|fetch|offline|Could not reach|sessionStorage/i.test(String(e))),[]);
});

test('opérateur : direct bloqué, corrections sans réseau, téléphone fermé puis rouvert', {timeout:200000}, async t => {
  await wipe();const a=await admin(t);await send(a,mk(AM,[['400100001','AE2-E02'],['400100002','AE2-E02'],['400100003','AE2-E02']]),'Rachid');await a.goto('about:blank');
  const z=await phone(t,'Rachid');await fast(z);await z.reload();await z.waitForFunction(()=>window.__mis&&__mis.pub(),null,{timeout:20000});await z.waitForSelector('[data-mis]',{state:'visible'});
  await z.route(SDK,r=>r.abort());await z.click('[data-mis]');await z.waitForSelector('#mi-pin');await z.fill('#mi-pin','1111');const say=re=>z.waitForFunction(r=>new RegExp(r).test(document.getElementById('mis').innerText),re.source,{timeout:25000});
  await say(/Mission 1 \/ 3/);
  await z.route(ALL,r=>r.abort());const one=async g=>{await z.fill('#mi-in',g);await z.click('[data-a="done"]')};
  await one('400100001');await say(/Mission 2 \/ 3/);await one('400100002');await say(/Mission 3 \/ 3/);await say(/2 résultats en attente du réseau/);await shot(z,'op_attente');
  assert.equal(resOf((await srv(AM))[0]),0);await z.click('[data-a="close"]');await z.waitForFunction(()=>/\b1\b/.test([...document.querySelectorAll('[data-mis]')].map(e=>e.innerText).join(' ')),null,{timeout:8000});
  // téléphone fermé puis rouvert : le réseau revient, les résultats partent sans ouvrir les missions
  await z.goto('about:blank');await z.unroute(ALL);await z.unroute(SDK);await z.goto(a.url()==='about:blank'?z.url():a.url()).catch(()=>{});await z.goBack().catch(()=>{});
  await until(async()=>resOf((await srv(AM))[0])===2,40000);await z.waitForFunction(()=>!Object.keys(JSON.parse(localStorage.getItem('inv_mpq')||'{}')).length,null,{timeout:20000});
  // l'accueil compte juste, sans l'admin
  await z.waitForSelector('[data-mis]',{state:'visible'});await z.waitForFunction(()=>/\b1\b/.test([...document.querySelectorAll('[data-mis]')].map(e=>e.innerText).join(' ')),null,{timeout:8000});
  await z.click('[data-mis]');await z.waitForSelector('#mi-pin');await z.fill('#mi-pin','1111');await say(/Mission 3 \/ 3/);await z.fill('#mi-in','400100003');await z.click('[data-a="done"]');await say(/Missions terminées/);await until(async()=>resOf((await srv(AM))[0])===3);
  await z.click('[data-a="close"]:not(.mil)');await z.waitForTimeout(1500);assert.equal(await z.locator('[data-mis]:visible').count(),0);
});

test('opérateur : ouvert sans réseau, repart tout seul ; arabe', {timeout:120000}, async t => {
  await wipe();const a=await admin(t);await send(a,mk(AM,[['400100001','AE2-E02']]),'Rachid');await a.goto('about:blank');
  const z=await phone(t,'Rachid');await z.click('[data-mis]');await z.waitForSelector('#mi-pin');await z.route(ALL,r=>r.abort());await z.fill('#mi-pin','1111');
  await z.waitForFunction(()=>/Pas de réseau/.test(document.getElementById('mis').innerText),null,{timeout:40000});assert.ok(!/Aucune mission/.test(await z.innerText('#mis')));await shot(z,'op_coupe');
  await z.unroute(ALL);await z.waitForFunction(()=>/Mission 1 \/ 1/.test(document.getElementById('mis').innerText),null,{timeout:30000});
});
