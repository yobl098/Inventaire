// v14.4 (Younes, 31/12/2026 : « il me donne des missions, juste après 5 sec il me donne rien ») : lignes de pub/mis dont la mission n'existe plus
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');const {emuUp,emuDown,app,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const V={v10:true,v102:true,v103:true,v13:true},shot=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(300);await p.screenshot({path:`${process.env.SHOT}/v144_${n}.png`})}};
const K=(p,x)=>p.waitForFunction(x=>__u13.k()===x,x,{timeout:25000}),vis=(p,s)=>p.waitForSelector(s,{state:'visible',timeout:20000}),lots=(p,re)=>p.waitForFunction(r=>new RegExp(r,'s').test(document.getElementById('a-mis').innerText),re.source,{timeout:20000});
const AH=['Date','N° inventaire','Shopstock','Boxes','OK','Non déclaré','Transfert','Mauvais emplacement','Non booké','Introuvable'];
function mk(no,rows,aud){const wb=XLSX.utils.book_new(),f=path.join(os.tmpdir(),`m144_${no}_${rows.length}.xlsx`),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),n);add('Missions',[['N° Galia','Shopstock','Module','Action'],...rows.map(([g,e])=>[g,'',e,'Déclarer sur MII'])]);add('Info',[['N° inventaire',no]]);if(aud)add('Audit',[AH,...aud.map(s=>['30/12/2026',no,s,50,50,0,0,0,0,0])]);XLSX.writeFile(wb,f);return f}
async function admin(t){const {page:a,errors}=await app(t,{admin:true,...V});a.on('dialog',d=>d.accept());await a.setViewportSize({width:390,height:664});await a.click('#b-admin');await K(a,'login');await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await K(a,'prep');
  await a.evaluate(async()=>{const {F,db}=__on.fx(),L=[];for(const [n,p] of [['Rachid','1111'],['Mouhcine','2222'],['Younes','3333']])L.push({n,h:await __acc.h(n,p),l:4});await F.setDoc(F.doc(db,'pub','ops'),{L,t:1});await __v111.accLoad()});await a.evaluate(()=>__u13.go('pg','mis'));a.err=errors;return a}
const send=async(a,f,who)=>{await a.setInputFiles('#mi-file',f);await vis(a,'#mi-send');const pv=await a.innerText('#mi-new');await a.selectOption('#mi-who',who);await a.click('#mi-send');await a.waitForFunction(()=>/envoyées? à/.test(document.getElementById('mi-m').textContent),null,{timeout:20000});return pv};
const base=a=>a.evaluate(async()=>{const {F,db}=__on.fx(),l=(await F.getDoc(F.doc(db,'pub','mis'))).data().l,o={};(await F.getDocs(F.collection(db,'mis'))).forEach(s=>{const d=s.data();o[d.no]={open:d.open,n:d.L.length,ks:d.ks.length,par:d.par||''}});return {l:Object.fromEntries(Object.values(l).map(x=>[x.no,x.p])),o}});
async function phone(t,op){const {page:p,errors}=await app(t,V);await p.addInitScript(o=>{window.__oldUI=0;window.__noAuto12=1;if(!sessionStorage.__o){sessionStorage.__o=1;localStorage.setItem('inv_galia_v1',JSON.stringify({scans:[],op:o}))}},op);await p.reload();await p.setViewportSize({width:390,height:664});p.err=errors;await p.waitForFunction(()=>window.__mis.pub()&&__acc.get()&&__acc.get().L.length,null,{timeout:20000});await p.waitForTimeout(400);return p}
const G='INV-20261229-1201-GLACAGE',AM='INV-20261228-1233-AMS',G2='INV-20261230-0900-GLACAGE',GEN='INV-20261230-1500';



test('missions fantômes : retirées une fois, avec un message ; la vraie mission reste', {timeout:180000}, async t => {
  await wipe();const a=await admin(t);await send(a,mk(AM,[['400100001','AE2-E02'],['400100002','AE2-E02']]),'Rachid');
  await a.evaluate(async()=>{const {F,db}=__on.fx(),r=F.doc(db,'pub','mis'),l=(await F.getDoc(r)).data().l;l['MIS-20261229-1201-fantomefanto']={no:'INV-20261229-1201-GLACAGE',t:5,p:{Mouhcine:8}};l['MIS-20261228-0843-fantomefant2']={no:'INV-20261228-0843-GLACAGE',t:4,p:{}};await F.setDoc(r,{l,t:Date.now()})});
  // opérateur : 8 annoncées, mission effacée → 0 après ouverture, sans l'admin
  const u=a.url();await a.goto('about:blank');const z=await phone(t,'Mouhcine');await z.waitForSelector('[data-mis]',{state:'visible'});await z.click('[data-mis]');await z.waitForSelector('#mi-pin');await z.fill('#mi-pin','2222');
  await z.waitForFunction(()=>/Aucune mission/.test(document.getElementById('mis').innerText),null,{timeout:20000});await z.click('[data-a="close"]:not(.mil)');await z.waitForTimeout(1200);assert.equal(await z.locator('[data-mis]:visible').count(),0);
  await a.goto(u.split('?')[0].split('#')[0]+'?admin');await a.waitForFunction(()=>window.__u13&&__on.fx()&&__on.fx().auth.currentUser,null,{timeout:25000});await a.evaluate(()=>__u13.go('pg','mis'));
  await lots(a,/1 mission déjà terminée restait affichée/);await shot(a,'corrigee');await lots(a,/AMS, 28\/12\s+2 restantes/);assert.ok(!/GLACAGE|Glaçage/.test(await a.innerText('#a-mis')));
  assert.deepEqual((await base(a)).l,{[AM]:{Rachid:2}});assert.deepEqual(a.err.filter(e=>!/sessionStorage/.test(String(e))),[]);
});
