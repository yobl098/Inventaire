// v13.7 (Younes, 30/12/2026) : contrôle qualité un module à la fois : chaque personne libre reçoit le module le plus proche, puis le suivant dès qu'elle a fini ; jamais un module qu'elle a compté ;
// « Je ne peux pas y aller » ; module repris par un autre après 3 min sans activité ; personne décochée jamais servie ; le recomptage reste choisi par l'admin
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {emuUp,emuDown,app,adminLogin,publish}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const B='http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents/',OW={Authorization:'Bearer owner','content-type':'application/json'};
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const SHOT=process.env.SHOT,shot=async(p,n)=>{if(SHOT){await p.waitForTimeout(400);await p.screenshot({path:`${SHOT}/v137_${n}.png`})}};
const Z=n=>'ZZ-Z0'+n;
async function op(t,name,lang='fr'){const {page:p,errors}=await app(t,{lang});await p.addInitScript(()=>{window.__oldUI=0;window.__oldEcart=0;window.__noKeep=0;window.__noAuto12=1});await p.reload();await p.setViewportSize({width:390,height:664});
  p.on('dialog',d=>d.accept());p.err=errors;await p.waitForSelector('[data-lj]',{timeout:25000});await p.fill('#lv-nm',name);await p.click('[data-lj]');await k(p,'plan|stk|none');p.uid=await p.evaluate(()=>__on.fx().auth.currentUser.uid);return p}
const k=(p,x,ms=20000)=>p.waitForFunction(r=>new RegExp('^('+r+')$').test(__u12.k())&&document.getElementById('v-scan').getClientRects().length>0,x,{timeout:ms}).catch(async()=>{throw new Error('attendu '+x+' → '+await p.evaluate(()=>__u12.k()+' '+document.getElementById('m12').innerText+' '+document.getElementById('fb').textContent+' '+JSON.stringify(__v136.qcm())))});
const A=(p,a)=>p.click(`[data-a12="${a}"]:visible`),panel=(p,m)=>p.evaluate(m=>rackSeen(m,m),m),fits=async(p,w)=>{const [h,d]=await p.evaluate(()=>[document.documentElement.scrollHeight,document.documentElement.scrollWidth]);assert.ok(h<=664&&d<=390,`${w} tient (${d} × ${h})`)};
async function fill(p,m,g){await panel(p,m);await k(p,'count');await p.click('[data-k12="1"]');await A(p,'go');await k(p,'scan');await p.evaluate(g=>__handle(g),g);await p.waitForFunction(([m,g])=>__on.S().scans.some(z=>z.e===m&&'S'+z.g===g),[m,g]);await A(p,'ok')}
const gal=m=>'S40070000'+m.slice(-1);
async function mod(p,m){await p.waitForSelector(`#pick-plan [data-m="${m}"]`,{state:"attached"});await p.evaluate(m=>document.querySelector(`#pick-plan [data-m="${m}"]`).click(),m);await k(p,'cf');await fill(p,m,gal(m));await p.waitForFunction(m=>__on.S().sess.mods.some(x=>x.id===m&&x.st==='ok'),m)}
/* module affiché ET réservé */
const held=async p=>{await p.waitForFunction(u=>{const l=__v136.list()[0],q=__v136.qcm()[l];return __u12.k()==='qc'&&q&&q.uid===u&&document.getElementById('m12').textContent.includes(l)},p.uid,{timeout:25000});return p.evaluate(()=>__v136.list()[0])};
const ctl=async p=>{const m=await held(p);await A(p,'qc');await k(p,'cf');await fill(p,m,gal(m));await p.waitForFunction(m=>!__on.S().sess.mods.some(x=>x.qc&&x.id===m),m);return m};

test('règles : reprise après 3 min seulement ; version', () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');assert.match(h,/id="ver">v1[3-9]\.\d+ · /);assert.doesNotMatch(h,/qcAssign/);assert.match(fs.readFileSync(path.join(__dirname,'..','firestore.rules'),'utf8'),/duration\.value\(3, 'm'\)/);
});

test('un module à la fois, suivant automatique, refus, abandon, fin ensemble', {timeout:240000}, async t => {
  await wipe();const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const said=await op(t,'Said'),omar=await op(t,'Omar'),anas=await op(t,'Anas'),ali=await op(t,'Ali');
  for(const n of [1,2,3,4])await mod(said,Z(n));for(const n of [5,6,7])await mod(omar,Z(n));
  await adm.waitForSelector('#a-stks [data-skv="ZUND"]',{timeout:20000});await adm.click('#a-stks [data-skv="ZUND"]');await adm.waitForSelector('#a-stks [data-skq="ZUND"]');await adm.click('#a-stks [data-skq="ZUND"]');await adm.fill('#a-qcp','100');
  await adm.waitForFunction(()=>document.querySelectorAll('#a-qcc input:checked').length===4,null,{timeout:20000});/* les 4 libres, plus de limite à 4 proposés ni de répartition */
  await adm.uncheck(`#a-qcc [data-qcu="${ali.uid}"]`);await adm.waitForFunction(()=>window.__qcd.U.length===3);assert.equal(await adm.locator('#a-qca select').count(),0,'plus de répartition');if(SHOT)await adm.locator('#a-qc').screenshot({path:SHOT+'/v137_adm.png'});
  await adm.click('#a-qcgo');
  let S=await held(said),O=await held(omar),N=await held(anas);assert.equal(new Set([S,O,N]).size,3,'3 modules différents');assert.ok([Z(5),Z(6),Z(7)].includes(S)&&[Z(1),Z(2),Z(3),Z(4)].includes(O),`jamais un module compté par soi : ${S} ${O}`);
  const id=await adm.evaluate(()=>__on.S().adm.on.id),qc=await adm.evaluate(async()=>{const X=__on.fx();return (await X.F.getDocFromServer(X.F.doc(X.db,'inv',__on.S().adm.on.id))).data().qc});assert.deepEqual(qc.as,{},'aucune affectation au départ');assert.equal(qc.cu[ali.uid],0);
  await fits(anas,'Contrôle');assert.match(await anas.textContent('#m12'),/Contrôle : allez au module[\s\S]*Reste 7 modules pour l'équipe/);await shot(anas,'1_module');assert.deepEqual(await ali.evaluate(()=>__v136.list()),[],'décochée = jamais');
  /* un autre téléphone ne peut pas prendre le module réservé */
  assert.match(await anas.evaluate(m=>__v136.res(m,0).then(()=>'pris',e=>e.message),S),/déjà pris par Said/);
  /* même en écrivant directement (règle Firebase) */
  const steal=(p,m)=>p.evaluate(async([m,id])=>{const X=__on.fx(),n=X.F.serverTimestamp();return X.F.setDoc(X.F.doc(X.db,'inv',id,'q',m),{op:'x',nm:'x',uid:X.auth.currentUser.uid,st:'encours',t0:n,v:n}).then(()=>'ok',e=>e.code)},[m,id]);
  assert.equal(await steal(anas,S),'permission-denied');
  /* fini → le suivant tout de suite, sans rien toucher */
  const n1=await ctl(anas),n2=await held(anas);assert.notEqual(n1,n2);assert.ok(![S,O].includes(n2));assert.match(await anas.textContent('#m12'),/Contrôle suivant : allez à[\s\S]*Reste 6/);await fits(anas,'Suivant');await shot(anas,'2_suivant');
  /* « Je ne peux pas y aller » : rendu, un autre est donné */
  await A(omar,'pb');await shot(omar,'3_pb');await A(omar,'qno');await omar.waitForFunction(o=>__v136.list()[0]!==o,O);const O2=await held(omar);assert.notEqual(O2,O);
  assert.equal((await fetch(B+`inv/${id}/q/${O}`,{headers:OW})).status===404||(await (await fetch(B+`inv/${id}/q/${O}`,{headers:OW})).json()).fields.uid.stringValue!==omar.uid,true,'module rendu');
  /* Said pose son téléphone : 3 min sans activité → repris par Anas quand il ne reste plus que ça */
  S=await held(said);await ctl(omar);
  const old=new Date(Date.now()-400e3).toISOString();const age=()=>fetch(B+`inv/${id}/q/${S}?updateMask.fieldPaths=v&currentDocument.exists=true`,{method:'PATCH',headers:OW,body:JSON.stringify({fields:{v:{timestampValue:old}}})}).then(r=>r.status);assert.equal(await age(),200);
  await adm.waitForFunction(()=>1);const done=[n1];for(let i=0;i<8;i++){const m=await held(anas);if(m===S)break;done.push(await ctl(anas))}
  assert.equal(await held(anas),S,'module abandonné repris');await said.waitForFunction(()=>/est donné à Anas/.test(document.getElementById('fb').textContent),null,{timeout:15000});await said.waitForTimeout(6000);assert.equal(await said.evaluate(u=>Object.values(__v136.qcm()).some(q=>q.uid===u&&q.st==='encours'),said.uid),false,'téléphone abandonné : plus rien réservé tout seul');
  assert.equal(await steal(omar,S),'permission-denied','jamais son propre module, même abandonné');
  /* fin : les autres savent qui finit encore */
  await omar.evaluate(()=>0);const left=await omar.evaluate(()=>__v136.list());if(!left.length){await k(omar,'none');assert.match(await omar.textContent('#m12'),/Merci ![\s\S]*finit encore|finissent encore/);await fits(omar,'Merci');await shot(omar,'4_merci')}
  for(let i=0;i<8;i++){const l=await anas.evaluate(()=>__v136.list());if(!l.length)break;await ctl(anas);await anas.waitForTimeout(700)}
  await adm.waitForFunction(()=>{const x=document.getElementById('a-qcvf');return x&&!x.disabled&&/7 \/ 7 contrôlés/.test(document.getElementById('a-qcr').textContent)},null,{timeout:25000});
  for(const p of [said,omar,anas,ali])assert.deepEqual(p.err,[]);
});

test('écrans en arabe sans français', {timeout:90000}, async t => {
  await wipe();const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const said=await op(t,'Said'),omar=await op(t,'Omar','ar');for(const n of [1,2,3,4,5,6,7])await mod(said,Z(n));
  await adm.waitForSelector('#a-stks [data-skv="ZUND"]',{timeout:20000});await adm.click('#a-stks [data-skv="ZUND"]');await adm.click('#a-stks [data-skq="ZUND"]');await adm.fill('#a-qcp','30');await adm.waitForSelector('#a-qcgo:not([disabled])');await adm.click('#a-qcgo');
  await held(omar);const fr=p=>p.evaluate(()=>[document.getElementById('m12').innerText,document.getElementById('f12').innerText,(document.getElementById('sh12')||{}).innerText||''].filter(x=>window.__arFr(x,['Said','Omar'])));assert.deepEqual(await fr(omar),[]);await shot(omar,'5_ar');await A(omar,'pb');assert.deepEqual(await fr(omar),[]);
  assert.deepEqual(await said.evaluate(()=>__v136.list()),[],'Said a tout compté : rien pour lui');
});
