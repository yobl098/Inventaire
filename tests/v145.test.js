// v14.5 (Younes, 31/12/2026, photo de l'Excel : « aucune mission dans l'app ») : « Terminer » garde la mission 14 jours pour l'Excel
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');const {emuUp,emuDown,app,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const V={v10:true,v102:true,v103:true,v13:true},shot=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(300);await p.screenshot({path:`${process.env.SHOT}/v145_${n}.png`})}};
const K=(p,x)=>p.waitForFunction(x=>__u13.k()===x,x,{timeout:25000}),vis=(p,s)=>p.waitForSelector(s,{state:'visible',timeout:20000}),lots=(p,re)=>p.waitForFunction(r=>new RegExp(r,'s').test(document.getElementById('a-mis').innerText),re.source,{timeout:20000});
const AH=['Date','N° inventaire','Shopstock','Boxes','OK','Non déclaré','Transfert','Mauvais emplacement','Non booké','Introuvable'];
function mk(no,rows,aud){const wb=XLSX.utils.book_new(),f=path.join(os.tmpdir(),`m145_${no}_${rows.length}.xlsx`),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),n);add('Missions',[['N° Galia','Shopstock','Module','Action'],...rows.map(([g,e])=>[g,'',e,'Déclarer sur MII'])]);add('Info',[['N° inventaire',no]]);if(aud)add('Audit',[AH,...aud.map(s=>['30/12/2026',no,s,50,50,0,0,0,0,0])]);XLSX.writeFile(wb,f);return f}
async function admin(t){const {page:a,errors}=await app(t,{admin:true,...V});a.on('dialog',d=>d.accept());await a.setViewportSize({width:390,height:664});await a.click('#b-admin');await K(a,'login');await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await K(a,'prep');
  await a.evaluate(async()=>{const {F,db}=__on.fx(),L=[];for(const [n,p] of [['Rachid','1111'],['Mouhcine','2222'],['Younes','3333']])L.push({n,h:await __acc.h(n,p),l:4});await F.setDoc(F.doc(db,'pub','ops'),{L,t:1});await __v111.accLoad()});await a.evaluate(()=>__u13.go('pg','mis'));a.err=errors;return a}
const send=async(a,f,who)=>{await a.setInputFiles('#mi-file',f);await vis(a,'#mi-send');const pv=await a.innerText('#mi-new');await a.selectOption('#mi-who',who);await a.click('#mi-send');await a.waitForFunction(()=>/envoyées? à/.test(document.getElementById('mi-m').textContent),null,{timeout:20000});return pv};
const base=a=>a.evaluate(async()=>{const {F,db}=__on.fx(),l=(await F.getDoc(F.doc(db,'pub','mis'))).data().l,o={};(await F.getDocs(F.collection(db,'mis'))).forEach(s=>{const d=s.data();o[d.no]={open:d.open,n:d.L.length,ks:d.ks.length,par:d.par||''}});return {l:Object.fromEntries(Object.values(l).map(x=>[x.no,x.p])),o}});
async function phone(t,op){const {page:p,errors}=await app(t,V);await p.addInitScript(o=>{window.__oldUI=0;window.__noAuto12=1;if(!sessionStorage.__o){sessionStorage.__o=1;localStorage.setItem('inv_galia_v1',JSON.stringify({scans:[],op:o}))}},op);await p.reload();await p.setViewportSize({width:390,height:664});p.err=errors;await p.waitForFunction(()=>window.__mis.pub()&&__acc.get()&&__acc.get().L.length,null,{timeout:20000});await p.waitForTimeout(400);return p}
const G='INV-20261229-1201-GLACAGE',AM='INV-20261228-1233-AMS',G2='INV-20261230-0900-GLACAGE',GEN='INV-20261230-1500';



const raw=a=>a.evaluate(async()=>{const {F,db}=__on.fx(),l=(await F.getDoc(F.doc(db,'pub','mis'))).data().l,m={};(await F.getDocs(F.collection(db,'mis'))).forEach(s=>{const d=s.data();m[d.no]={open:d.open,fin:d.fin>0,r:Object.values(d.r||{}).map(z=>z.st)}});return {l,m}});
test('Terminer : plus rien sur les téléphones ni en cours chez l\'admin, mais l\'Excel lit encore le retour', {timeout:180000}, async t => {
  await wipe();const a=await admin(t);await send(a,mk(G,[['400200001','GB1-B03'],['400200002','GB1-B03']]),'Mouhcine');await send(a,mk(AM,[['400100001','AE2-E02']]),'Rachid');
  const z=await phone(t,'Mouhcine');await vis(z,'[data-mis]');await z.click('[data-mis]');await z.fill('#mi-pin','2222');await z.waitForFunction(()=>/Mission 1 \/ 2/.test(document.getElementById('mis').innerText));await z.fill('#mi-in','400200001');await z.click('[data-a="done"]');await z.waitForFunction(()=>/Mission 2 \/ 2/.test(document.getElementById('mis').innerText));
  await lots(a,/Glaçage, 29\/12\s+1 restante/);const id=Object.entries((await raw(a)).l).find(q=>q[1].no===G)[0];
  const X=readXlsx(await downloadTo(a,`[data-mie="${id}"]`,'t145.xlsx'));assert.equal(X.Retour.length,3);await lots(a,/peut encore lire le retour/);
  let b=await raw(a);assert.deepEqual(b.m[G],{open:false,fin:true,r:['ok']});assert.deepEqual(b.l[id].p,{});assert.ok(b.l[id].z>0);
  // téléphone : la mission s'arrête, plus rien sur l'accueil
  await z.waitForFunction(()=>/retirée par l'admin|Aucune mission pour toi/.test(document.getElementById('mis').innerText),null,{timeout:20000});await z.click('.mix [data-a="close"]');await z.waitForFunction(()=>!document.querySelector('[data-mis]'),null,{timeout:20000});
  // l'Excel : liste publique, puis mission lue avec un accès anonyme (lignes sans zéro devant)
  const E='http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents/',tk=await z.evaluate(()=>__mis.fx().then(f=>f.auth.currentUser.getIdToken()));
  const pub=await (await fetch(E+'pub/mis')).json(),ids=Object.keys(pub.fields.l.mapValue.fields);assert.ok(ids.includes(id));const m=await (await fetch(E+'mis/'+id,{headers:{Authorization:'Bearer '+tk}})).json();assert.equal(m.fields.r.mapValue.fields['400200001'].mapValue.fields.st.stringValue,'ok');
  // un téléphone ne peut plus rien changer
  assert.equal(await z.evaluate(async id=>{const {F,db}=await __mis.fx();try{await F.updateDoc(F.doc(db,'mis',id),{'r.400200002':{st:'ok',by:'x',t:1},k:'400200002'});return 'oui'}catch(e){return e.code}},id),'permission-denied');
  // page admin : rangée dans « Finies », « terminée », même après rechargement et après un nouvel envoi
  await a.goto(a.url().split('?')[0].split('#')[0]+'?admin');await K(a,'prep');await a.evaluate(()=>__u13.go('pg','mis'));await lots(a,/AMS, 28\/12\s+1 restante.*Finies : 1 mission/);await a.click('#mi-fin summary');await lots(a,/Glaçage, 29\/12\s+terminée.*1 pas finie/);await shot(a,'finies');
  assert.equal(readXlsx(await downloadTo(a,'#mi-fin [data-mix]','r145.xlsx')).Retour[1][4],'Corrigé');
  await a.evaluate(()=>{document.getElementById('mi-up').open=true});await send(a,mk(G2,[['400200002','GB1-B03']]),'Rachid');b=await raw(a);assert.ok(b.l[id]&&b.l[id].z,'ligne gardée après un nouvel envoi');assert.equal(Object.values(b.l).filter(x=>!x.z).length,2);
  // plus de 14 jours : ligne et mission retirées
  await a.evaluate(async id=>{const {F,db}=__on.fx(),r=F.doc(db,'pub','mis'),d=(await F.getDoc(r)).data();d.l[id].z=Date.now()-15*864e5;await F.setDoc(r,d);await F.updateDoc(F.doc(db,'mis',id),{fin:Date.now()-15*864e5})},id);
  await a.goto(a.url().split('?')[0].split('#')[0]+'?admin');await K(a,'prep');await a.evaluate(()=>__u13.go('pg','mis'));await a.waitForFunction(async id=>!(await __on.fx().F.getDoc(__on.fx().F.doc(__on.fx().db,'mis',id))).exists(),id,{polling:400,timeout:20000});
  await send(a,mk('INV-20261231-0800-ZUND',[['400300002','ZZ-Z01']]),'Rachid');assert.ok(!(await raw(a)).l[id]);assert.deepEqual(a.err.concat(z.err).filter(e=>!/sessionStorage|permission|insufficient/i.test(String(e))),[]);
});
