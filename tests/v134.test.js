// v13.4 : les bugs trouvés le 28/12/2026 : ① 2 inventaires de suite sans fermer l'app, ② box vue juste avant « Module fini », ③ 2e box même n° (refaire, retirer, rendre, libérer, contrôle, Excel),
// ④ PIN (réseau coupé à l'ouverture, nouveau compte, lien avec un nom déjà connu), ⑤ date de publication, ⑥ ⑦ contrôle qualité de l'Excel (autre inventaire, plusieurs stocks), ⑧ recomptage confirmé = VALIDÉ, ⑨ inventaire rouvert
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {count,typeScan}=require('./harness'),{emuUp,emuDown,app,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const BASE='http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents/',OWN={authorization:'Bearer owner','content-type':'application/json'};
const V=x=>x===null?{nullValue:null}:typeof x==='number'?{integerValue:String(x)}:typeof x==='boolean'?{booleanValue:x}:typeof x==='string'?{stringValue:x}:x instanceof Date?{timestampValue:x.toISOString()}:Array.isArray(x)?{arrayValue:{values:x.map(V)}}:{mapValue:{fields:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,V(v)]))}};
const put=async(p,o)=>{const r=await fetch(BASE+p,{method:'PATCH',headers:OWN,body:JSON.stringify(V(o).mapValue)});assert.ok(r.ok,p+' '+r.status)};
const ids=async p=>((await (await fetch(BASE+p+'?pageSize=300',{headers:OWN})).json()).documents||[]).map(d=>d.name.split('/').pop()).sort();
const field=async(p,f)=>{const v=((await (await fetch(BASE+p,{headers:OWN})).json()).fields||{})[f];return v&&Object.values(v)[0]};
const until=async(f,ms=8000)=>{const t=Date.now();let v;while(Date.now()-t<ms){v=await f();if(v)return v;await new Promise(r=>setTimeout(r,150))}return v};
const g=n=>'4007'+String(n).padStart(5,'0');
const mk=(a,id,shops,o={})=>a.evaluate(async([id,shops,o])=>{const {F,db,auth}=__on.fx(),mods=shops.flatMap(s=>allMods(s).map(m=>m.id)),D=(...p)=>F.doc(db,'inv',id,...p);
  await F.setDoc(D(),{no:id.slice(0,-5),dt:'01/12/2026',mode:'libre',mods,ops:{},shops,open:true,by:auth.currentUser.uid,cb:'Younes',ct:Date.now(),t:F.serverTimestamp(),appr:false,...o});await F.setDoc(D('p','s'),{s:{},k:''});return mods},[id,shops,o]);
/* module validé par Omar (et contrôlé par Said si q) écrit directement dans la base */
const seed=async(id,m,gl,q)=>{const t=new Date();await put(`inv/${id}/m/${m}`,{op:'Omar',nm:'Omar',uid:'uO',st:'ok',n:gl.length,pre:gl.length,t0:new Date(t-60e3),t1:t});for(const x of gl)await put(`inv/${id}/g/${+x}`,{g:x,e:m,op:'Omar',nm:'Omar',uid:'uO',src:'QR',t});if(q)await ctl(id,m,q)};
const ctl=(id,m,gl,nm='Said',uid='uS')=>put(`inv/${id}/q/${m}`,{op:nm,nm,uid,st:'ok',gl,n:gl.length,pre:gl.length,t0:new Date(),t1:new Date()});
const upd=(a,id,o)=>a.evaluate(([id,o])=>{const {F,db}=__on.fx();return F.updateDoc(F.doc(db,'inv',id),o)},[id,o]);
const qcOf=(mods,shops,o={})=>{const t=Date.now();return {vs:Object.fromEntries(shops.map(s=>[s,t])),qc:{p:5,t,mods,as:Object.fromEntries(mods.map(m=>[m,'uS'])),cn:{uS:'Said',uA:'Anas'},sh:Object.fromEntries(shops.map(s=>[s,{p:5,t,n:1}])),...o}}};
const open=async(a,id)=>{await a.evaluate(async id=>{const {F,db}=__on.fx(),d=await F.getDoc(F.doc(db,'inv',id));window.__admOpen({...d.data(),id})},id);await a.waitForFunction(id=>__on.S().adm.on&&__on.S().adm.on.id===id,id);await a.waitForTimeout(1200)};
const xls=async a=>{await a.evaluate(()=>{window.__wb=null;if(!window.__w0){window.__w0=XLSX.write;XLSX.write=(w,o)=>{window.__wb=w;return window.__w0(w,o)}}document.getElementById('a-oxls').onclick()});await a.waitForFunction(()=>window.__wb,null,{timeout:15000});
  return a.evaluate(()=>Object.fromEntries(window.__wb.SheetNames.map(n=>[n,XLSX.utils.sheet_to_json(window.__wb.Sheets[n],{header:1})])))};
const row=(R,k)=>(R.find(r=>r[0]===k)||[])[1];
const join=async(p,id,nm)=>{await p.evaluate(([id,nm])=>{__on.S().op=nm;document.getElementById('op').value=nm;join12(id,'')},[id,nm]);await p.waitForFunction(()=>!document.getElementById('pick').classList.contains('hide')&&document.querySelector('#pick-plan [data-m]'))};
const phone=async(t,id,nm)=>{const {page:p,errors}=await app(t,{});p.on('dialog',d=>d.accept());p.err=errors;if(id)await join(p,id,nm);return p};
const photo=p=>p.evaluate(async()=>{const c=document.createElement('canvas');c.width=300;c.height=200;c.getContext('2d').fillRect(0,0,99,99);const f=await new Promise(r=>c.toBlob(r,'image/png'));await window.__bx2.send(new File([f],'b.png',{type:'image/png'}))});
const n=(p,k)=>p.waitForFunction(k=>__on.S().scans.length===k,k);

test('pastille et cache',()=>{const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),v=/id="ver">(v[\d.]+) · /.exec(h)[1];assert.ok(+v.slice(1)>=13.4);assert.ok(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8').includes("'galia-"+v+"'"))});

test('① 2 inventaires de suite sans fermer l\'app : le 2e top départ ouvre le plan (vraie interface)',{timeout:90000},async t=>{await wipe();const a=await adminLogin(t);
  const M=await mk(a,'INV-A-aaaa',['ZUND'],{go:true});const {page:p,errors}=await app(t,{});await p.addInitScript(()=>{window.__oldUI=0;window.__oldEcart=0;window.__noAuto12=1});await p.reload();p.on('dialog',d=>d.accept());
  const go=async(id)=>{await p.evaluate(id=>{__on.S().op='Said';document.getElementById('op').value='Said';join12(id,'')},id);await p.waitForFunction(()=>document.getElementById('pick').classList.contains('gow2'));await a.evaluate(id=>{const {F,db}=__on.fx();return F.updateDoc(F.doc(db,'inv',id),{gt:F.serverTimestamp()})},id);
    await p.waitForFunction(()=>!document.getElementById('pick').classList.contains('gow2')&&/^(plan|stk)$/.test(__u12.k()),null,{timeout:12000})};
  await go('INV-A-aaaa');assert.ok(M.length);await p.evaluate(()=>document.getElementById('b-quit-ok').onclick());await p.waitForFunction(()=>!__on.S().sess);
  await mk(a,'INV-B-bbbb',['ABL'],{go:true});await go('INV-B-bbbb');
  /* l'écoute suit bien le 2e : l'ancien clôturé ne change rien, le 2e clôturé se voit tout de suite */await upd(a,'INV-A-aaaa',{open:false});await p.waitForTimeout(1200);assert.notEqual(await p.evaluate(()=>__u12.k()),'clos');await upd(a,'INV-B-bbbb',{open:false});await p.waitForFunction(()=>__u12.k()==='clos');assert.deepEqual(errors,[])});

test('② box vue juste avant « Module fini » : attendue, puis comptée ; module rendu ou refait : jamais gardée en ligne',{timeout:90000},async t=>{await wipe();const a=await adminLogin(t),id='INV-Z-zzzz',M=await mk(a,id,['ZUND']);const p=await phone(t,id,'Said');
  await p.click(`#pick-plan [data-m="${M[0]}"]`);await count(p,2);for(const i of [1,2]){await typeScan(p,'S'+g(i));await n(p,i)}
  await p.route(/127\.0\.0\.1:8080/,async r=>{await new Promise(k=>setTimeout(k,500));r.continue().catch(()=>{})});
  await p.evaluate(x=>{__handle(x);document.getElementById('b-end').onclick()},'S'+g(3));await p.waitForSelector('#clo:not(.hide)');assert.match(await p.textContent('#i-clo'),/3 scannés ≠ 2 comptés/);assert.equal(await p.evaluate(()=>__on.S().sess.mods[0].st),'todo','pas validé à 2 avec 3 en base');
  /* on retire la 3e : les 2 restantes = comptées → validé, base = téléphone */await p.evaluate(x=>document.querySelector(`#i-clo [data-rm="${x}"]`).click(),g(3));await p.waitForFunction(()=>__on.S().sess.mods[0].st==='ok');
  assert.deepEqual(await until(async()=>{const L=await ids(`inv/${id}/g`);return L.length===2&&L}),[String(+g(1)),String(+g(2))]);
  /* module rendu pendant l'envoi */await p.waitForFunction(()=>__on.S().sess.cur<0);await p.click(`#pick-plan [data-m="${M[1]}"]`);await count(p,2);await p.evaluate(x=>{__handle(x);document.getElementById('b-chg').onclick()},'S'+g(4));await p.waitForTimeout(3500);
  assert.equal((await ids(`inv/${id}/g`)).length,2,'rendu : rien ne reste en ligne');assert.equal(await p.evaluate(()=>__on.S().scans.length),2);
  /* refait pendant l'envoi */await p.click(`#pick-plan [data-m="${M[2]}"]`);await count(p,2);await p.evaluate(x=>{__handle(x);redoMod('Autre','autre')},'S'+g(5));await p.waitForTimeout(3500);assert.equal((await ids(`inv/${id}/g`)).length,2,'refait : rien ne reste en ligne');
  /* la même box ensuite : acceptée (pas de doublon avec elle-même) */await p.unroute(/127\.0\.0\.1:8080/);await count(p,1);await typeScan(p,'S'+g(5));await n(p,3);await p.click('#b-end');await p.waitForFunction(m=>__on.S().sess.mods.some(x=>x.id===m&&x.st==='ok'),M[2]);assert.deepEqual(p.err,[])});

test('③ 2e box même n° : refaire, retirer, rendre, libérer → photo effacée puis renvoyée ; règles',{timeout:100000},async t=>{await wipe();const a=await adminLogin(t);a.on('dialog',d=>d.accept());const id='INV-C-cccc',M=await mk(a,id,['ZUND']),X=()=>ids(`inv/${id}/x`);await open(a,id);
  const o=await phone(t,id,'Omar'),b=await phone(t,id,'Bilal');await o.click(`#pick-plan [data-m="${M[0]}"]`);await count(o,1);await typeScan(o,'S'+g(1));await n(o,1);await o.click('#b-end');
  const two=async(k)=>{await count(b,k);await typeScan(b,'S'+g(1));await b.waitForSelector('#bx2');await photo(b);await n(b,1);await until(async()=>(await X()).length===1)},key=`${+g(1)}_${M[1]}`;
  await b.click(`#pick-plan [data-m="${M[1]}"]`);await two(2);assert.deepEqual(await X(),[key]);
  await b.evaluate(()=>redoMod('Erreur de comptage','comptage'));assert.deepEqual(await until(async()=>{const L=await X();return !L.length&&L}),[],'refaire efface la photo');await two(1);assert.deepEqual(await X(),[key],'photo renvoyée et acceptée');
  await b.evaluate(()=>document.getElementById('b-undo').onclick());await until(async()=>!(await X()).length);assert.deepEqual(await X(),[],'retirer efface la photo');assert.deepEqual(await ids(`inv/${id}/g`),[String(+g(1))],'la box 1 reste');
  await typeScan(b,'S'+g(1));await b.waitForSelector('#bx2');await photo(b);await n(b,1);await b.evaluate(()=>document.getElementById('b-chg').onclick());await until(async()=>!(await X()).length);assert.deepEqual(await X(),[],'rendre efface la photo');
  await b.waitForFunction(()=>__on.S().sess.cur<0);await b.click(`#pick-plan [data-m="${M[1]}"]`);await two(1);
  /* règles : un autre opérateur ne lit, ne change et n'efface pas la photo ; son auteur peut la renvoyer */const R=(p,uid)=>p.evaluate(async([id,k,uid])=>{const {F,db,auth}=__on.fx(),d=F.doc(db,'inv',id,'x',k),T=f=>f().then(()=>'oui',e=>e.code);return [await T(()=>F.getDoc(d)),await T(()=>F.updateDoc(d,{ph:'data:x',uid:auth.currentUser.uid})),uid?'':await T(()=>F.deleteDoc(d))]},[id,key,uid]);
  assert.deepEqual(await R(o),['permission-denied','permission-denied','permission-denied']);assert.deepEqual((await R(b,1)).slice(0,2),['permission-denied','oui']);
  await a.waitForTimeout(1500);await a.evaluate(m=>{const b=document.createElement('button');b.dataset.rel=m;document.getElementById('a-mlist').appendChild(b);b.click()},M[1]);await until(async()=>!(await X()).length);assert.deepEqual(await X(),[],'libérer efface la photo');assert.deepEqual(await ids(`inv/${id}/m`),[M[0]])});

test('③ ⑧ 2e box : contrôle juste = 100 %, comptée une seule fois après un recomptage ; recomptage confirmé = VALIDÉ',{timeout:90000},async t=>{await wipe();const a=await adminLogin(t);a.on('dialog',d=>d.accept());const id='INV-X-xxxx',M=await mk(a,id,['ZUND']),now=new Date();let k=1;for(const m of M)await seed(id,m,[g(k++)]);
  await put(`inv/${id}/m/${M[1]}`,{op:'Omar',nm:'Omar',uid:'uO',st:'ok',n:2,pre:2,t0:now,t1:now});await put(`inv/${id}/x/${+g(1)}_${M[1]}`,{g:g(1),e:M[1],e0:M[0],by:'Omar',uid:'uO',nm:'Omar',op:'Omar',ph:'data:image/png;base64,AA',t:now});await ctl(id,M[1],[g(2),g(1)]);
  await upd(a,id,qcOf([M[1]],['ZUND']));await open(a,id);await a.waitForFunction(()=>window.__qcf&&window.__qcf.f!=null);assert.deepEqual(await a.evaluate(()=>[__qcf.f,__qcf.ext.length,__qcf.miss.length]),[100,0,0]);
  let W=await xls(a);assert.equal(row(W['Synthèse'],'Galia scannés'),M.length+1);assert.equal(row(W['Contrôle qualité'],'Fiabilité (%)'),100);assert.ok(W['Galia en double']);
  /* recompté : la liste confirmée contient déjà les 2 boxes */await upd(a,id,{['qc.h']:{[M[1]]:[{u:'uS',nm:'Said',gl:[g(2)],n:1,pre:1,t0:1,t1:2}]},['qc.cf']:{[M[1]]:[g(2),g(1)]}});await ctl(id,M[1],[g(2),g(1)],'Anas','uA');await a.waitForTimeout(1500);
  W=await xls(a);assert.equal(row(W['Synthèse'],'Galia scannés'),M.length+1,'pas comptée deux fois');assert.equal(W['Galia'].filter(r=>r[1]===M[1]).length,2);assert.equal(row(W['Synthèse'],'Résultat'),'VALIDÉ');assert.ok(W['Anomalies'].some(r=>r[0]==='Corrigé par recomptage'),'la correction reste écrite');
  /* un module jamais fait = toujours NON VALIDÉ */await a.evaluate(([id,m])=>{const {F,db}=__on.fx();return F.deleteDoc(F.doc(db,'inv',id,'m',m))},[id,M[4]]);await a.waitForTimeout(800);assert.equal(row((await xls(a))['Synthèse'],'Résultat'),'NON VALIDÉ')});

test('⑥ ⑦ Excel : contrôle qualité de CET inventaire, tous ses stocks',{timeout:90000},async t=>{await wipe();const a=await adminLogin(t);a.on('dialog',d=>d.accept());const Z=await mk(a,'INV-Q-aaaa',['ZUND']);await mk(a,'INV-R-bbbb',['ABL']);await mk(a,'INV-G-gggg',['ZUND','Glaçage']);const L=await a.evaluate(()=>allMods('Glaçage')[0].id);
  await seed('INV-Q-aaaa',Z[0],[g(1),g(2)],[g(1)]);await upd(a,'INV-Q-aaaa',qcOf([Z[0]],['ZUND']));await seed('INV-G-gggg',Z[0],[g(1),g(2)],[g(1)]);await seed('INV-G-gggg',L,[g(3),g(4),g(5),g(6)],[g(3),g(4),g(5)]);await upd(a,'INV-G-gggg',qcOf([Z[0],L],['ZUND','Glaçage']));
  await open(a,'INV-Q-aaaa');await a.waitForFunction(()=>window.__qcf&&window.__qcf.f===50);await open(a,'INV-R-bbbb');assert.equal((await xls(a))['Contrôle qualité'],undefined,'inventaire sans contrôle : pas de feuille');
  await open(a,'INV-G-gggg');const C=(await xls(a))['Contrôle qualité'];assert.equal(row(C,'Fiabilité (%)'),66.7);assert.equal(row(C,'Manquants au contrôle'),2);assert.deepEqual(C.find(r=>r[0]==='ZUND'),['ZUND',50,1,1,0,1]);assert.deepEqual(C.find(r=>r[0]==='Glaçage'),['Glaçage',75,3,1,0,1]);assert.deepEqual(C.filter(r=>r[2]==='manquant au contrôle').map(r=>r[1]).sort(),[Z[0],L].sort())});

test('④ PIN : réseau coupé à l\'ouverture, nouveau compte sans recharger, lien avec un nom déjà connu',{timeout:100000},async t=>{await wipe();const a=await adminLogin(t),id='INV-P-pppp';await mk(a,id,['ZUND']);
  const acc=L=>a.evaluate(async L=>{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','ops'),{L:await Promise.all(L.map(async([n,p])=>({n,h:await window.__acc.h(n,p),l:4}))),t:Date.now()});await F.setDoc(F.doc(db,'pub','live'),{l:{['INV-P-pppp']:{no:'INV-P',shops:['ZUND'],mode:'libre',cb:'Younes',ct:Date.now(),n:7,ops:[],u:{}}}})},L);await acc([['Said','1234']]);
  const {page:p}=await app(t,{});await p.addInitScript(()=>{window.__oldUI=0;window.__noAuto12=1});p.on('dialog',d=>d.accept());await p.route(/pub\/ops/,r=>r.abort());await p.reload();await p.waitForSelector('#lv [data-lj]',{timeout:25000});
  if(await p.isVisible('#lv-nm'))await p.fill('#lv-nm','Said');await p.click('#lv [data-lj]');await p.waitForFunction(()=>/Réseau indisponible/.test(document.getElementById('i-start').textContent));assert.equal(await p.evaluate(()=>!!__on.S().sess),false,'pas d\'entrée sans la liste des comptes');
  await p.unroute(/pub\/ops/);await p.waitForFunction(()=>window.__acc.get()&&window.__acc.get().L.length===1,null,{timeout:12000});await p.click('#lv [data-lj]');await p.waitForSelector('#pn-p');assert.equal(await p.evaluate(()=>!!__on.S().sess),false);
  /* compte ajouté par l'admin : dans la liste sans recharger */await p.click('[data-a12="x"]:visible');await acc([['Said','1234'],['Anas','4321']]);await p.evaluate(()=>{OPST=0});await p.click('#lv [data-lj]');await p.waitForSelector('#pn-s');assert.deepEqual(await p.$$eval('#pn-s option',L=>L.map(x=>x.textContent).slice(1)),['Anas','Said']);
  await p.selectOption('#pn-s','Anas');await p.fill('#pn-p','4321');await p.waitForFunction(()=>__on.S().sess&&__on.S().sess.nm==='Anas');
  /* lien + nom déjà connu */const {page:q}=await app(t,{});await q.addInitScript(()=>{window.__oldUI=0;window.__noAuto12=1});q.on('dialog',d=>d.accept());await q.evaluate(()=>{__on.S().op='Said';save()});const u=q.url().split('#')[0]+'#o='+id;await q.goto('about:blank');await q.goto(u);
  await q.waitForSelector('#asg-go:visible');await q.click('#asg-go');await q.waitForSelector('#pn-p');assert.equal(await q.evaluate(()=>!!__on.S().sess),false,'le lien demande aussi le PIN');await q.fill('#pn-p','1234');await q.waitForFunction(()=>__on.S().sess&&__on.S().sess.nm==='Said')});

test('⑤ date du jour de la publication (aussi pour les anciens) ; ⑨ rouvert : pas reclôturé tout seul',{timeout:80000},async t=>{await wipe();const a=await adminLogin(t);a.on('dialog',d=>d.accept());const today=await a.evaluate(()=>new Date().toLocaleDateString('fr-FR'));
  await a.evaluate(()=>{const S=__on.S();S.adm.dt='24/12/2020';S.adm.mode='libre';S.adm.rows=[{op:'Libre (tous)',c:[{s:'ZUND'}]}];document.getElementById('a-by').value='Younes';document.getElementById('a-pub').onclick()});await a.waitForFunction(()=>__on.S().adm.on);const id=await a.evaluate(()=>__on.S().adm.on.id);
  assert.equal(await field('inv/'+id,'dt'),today);await mk(a,'INV-O-oooo',['ABL']);await open(a,'INV-O-oooo');assert.equal(row((await xls(a))['Synthèse'],'Date'),today,'ancien inventaire : date de publication, pas celle écrite');
  const old=Date.now()-3*3600e3;await mk(a,'INV-V-vvvv',['ZUND'],{ct:old,open:false});await open(a,'INV-V-vvvv');await a.evaluate(()=>document.getElementById('a-reopen').onclick());await until(async()=>(await field('inv/INV-V-vvvv','open'))===true);
  await a.evaluate(()=>window.__openList(1));await a.waitForTimeout(2500);assert.equal(await field('inv/INV-V-vvvv','open'),true,'rouvert : reste ouvert');
  /* liste chargée AVANT la réouverture (sans heure de réouverture) : pareil */await a.evaluate(async ct=>{__v100.setOpl([{id:'INV-V-vvvv',no:'INV-V',ct,open:true}]);await window.__autoClose()},old);assert.equal(await field('inv/INV-V-vvvv','open'),true,'vieille liste : reste ouvert');
  /* 1 h sans scan après la réouverture : clôture automatique comme avant */await upd(a,'INV-V-vvvv',{ra:Date.now()-2*3600e3});await a.evaluate(()=>window.__openList(1));assert.equal(await until(async()=>(await field('inv/INV-V-vvvv','open'))===false),true)});
