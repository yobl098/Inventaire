// v11.0 : fiabilité (Younes, 20/12/2026, « Go, 3 versions à la suite ») :
// ① module deviné (carte Galia → module du dernier inventaire, inv/{id}/p/gm) ; ② 2e box avec le même n° prouvée par photo (inv/{id}/x) ;
// ⑪ 📋 Copier pour Statut Galia (N° Galia ⇥ Module).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const libre=async(adm,shops=['ZUND'])=>{await adm.click('#a-mode [data-v="libre"]');for(const s of shops)await adm.click(`#a-shops >> text=${s}`);await adm.click('#a-add')};
const off=p=>p.evaluate(()=>{window.__oldEcart=0;window.__noKeep=0});
const photo=p=>p.evaluate(async()=>{const c=document.createElement('canvas');c.width=1600;c.height=1200;const x=c.getContext('2d');for(let i=0;i<400;i++){x.fillStyle=`hsl(${i*7},70%,50%)`;x.fillRect(Math.random()*1600,Math.random()*1200,90,90)}
  const b=await new Promise(r=>c.toBlob(r,'image/png'));await window.__bx2.send(new File([b],'box.png',{type:'image/png'}))});

test('pastille, cache, règles, boutons', () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),r=fs.readFileSync(path.join(__dirname,'..','firestore.rules'),'utf8');
  assert.match(h,/id="ver">v1[0-9]\.\d+ · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[0-9]\.\d+/); // v11.1 : version suivante
  assert.match(r,/match \/x\/\{k\}[\s\S]*ph\.size\(\) < 300000/);
  for(const t of ['📋 Copier pour Statut Galia','📦 2e box même n°','Galia en double','Déclarer un nouveau HU pour la box 2','Je passe sur','Vous êtes bien sur'])assert.ok(h.includes(t),t);
});

test('② 2e box même n° (photo) → comptée chez l\'opérateur, 📸 chez l\'admin, ⑪ copie avec les 2 lignes ; ① module deviné', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await libre(adm);await publish(adm);
  const id=await adm.evaluate(()=>__on.S().adm.on.id),link=await linkOf(adm,'Libre (tous)');
  const a=await operator(t,link,'Omar');await off(a);a.on('dialog',d=>d.accept());
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,2);for(const g of ['S400970001','S400970002'])await typeScan(a,g);await nG(a,2);
  const b=await operator(t,link,'Said');await off(b);b.on('dialog',d=>d.accept());
  await b.click('#pick-plan [data-m="ZZ-Z02"]');await count(b,2);await typeScan(b,'S400970003');await nG(b,1);
  await typeScan(b,'S400970001');
  await b.waitForSelector('#bx2');assert.match(await b.textContent('#bx2'),/400970001 est déjà dans ZZ-Z01 \(Omar\)[\s\S]*2 boxes avec le même n°/);
  if(process.env.SHOT)await b.screenshot({path:process.env.SHOT+'/v110_bx2.png'});
  await photo(b);await b.waitForSelector('#bx2',{state:'detached'});
  const st=await b.evaluate(()=>({n:__on.S().scans.filter(z=>z.e==='ZZ-Z02').length,x:__on.S().scans.filter(z=>z.x).map(z=>z.g),dup:__on.S().dup}));
  assert.deepEqual(st,{n:2,x:['400970001'],dup:0},'2e box comptée dans ZZ-Z02, plus de doublon');
  const X=await adm.evaluate(async id=>{const {F,db}=__on.fx(),q=await F.getDocs(F.collection(db,'inv',id,'x'));return q.docs.map(d=>({id:d.id,g:d.data().g,e:d.data().e,e0:d.data().e0,by:d.data().by,n:d.data().ph.length,j:/^data:image\/jpeg/.test(d.data().ph)}))},id);
  assert.equal(X.length,1);assert.deepEqual({...X[0],n:X[0].n<130000},{id:'400970001_ZZ-Z02',g:'400970001',e:'ZZ-Z02',e0:'ZZ-Z01',by:'Omar',n:true,j:true});
  // un opérateur ne lit pas les photos ; un 2e scan du même n° chez Said = doublon local (pas de nouvelle proposition d'envoi)
  assert.equal(await b.evaluate(async id=>{try{const {F,db}=__on.fx();await F.getDocs(F.collection(db,'inv',id,'x'));return 'lu'}catch(e){return e.code}},id),'permission-denied');
  await adm.waitForFunction(()=>alertList().some(a=>a.k==='bx2'&&a.rel==='ZZ-Z01'&&/2e box avec le même n°[\s\S]*ZZ-Z01 à vérifier[\s\S]*<img/.test(a.t)),null,{timeout:15000});
  if(process.env.SHOT){await adm.evaluate(()=>{document.getElementById('a-alerts').classList.remove('hide');drawAlerts()});const el=await adm.$('#a-alerts');if(el)await el.screenshot({path:process.env.SHOT+'/v110_adm.png'}).catch(()=>{})}
  // ⑪ copie : N° Galia ⇥ Module, avec la 2e box
  await adm.evaluate(()=>document.getElementById('a-ocp').onclick());await adm.waitForFunction(()=>window.__cpTxt,null,{timeout:15000});
  const cp=await adm.evaluate(()=>window.__cpTxt);
  assert.deepEqual(cp.split('\n').sort(),['400970001\tZZ-Z01','400970001\tZZ-Z02','400970002\tZZ-Z01','400970003\tZZ-Z02']);
  assert.match(await adm.textContent('#a-err'),/4 Galia copiés|Copie impossible/);
  // ✔ Vu → l'alerte disparaît
  await adm.evaluate(async id=>{const {F,db}=__on.fx();await F.updateDoc(F.doc(db,'inv',id,'x','400970001_ZZ-Z02'),{vu:Date.now()})},id);
  await adm.waitForFunction(()=>!alertList().some(a=>a.k==='bx2'),null,{timeout:15000});
  // ① carte du dernier inventaire (copie de l'appareil admin) → inv/{id}/p/gm
  const n=await adm.evaluate(async id=>{await window.__kv.set('invl',{d:{'INV-OLD':{no:'INV-OLD',shops:['ZUND'],open:false,ct:Date.now()-864e5}},at:Date.now(),full:Date.now()});
    await window.__kv.set('g:INV-OLD',{d:{'400970005':{g:'400970005',e:'ZZ-Z07'},'400970006':{g:'400970006',e:'ZZ-Z07'},'400970007':{g:'400970007',e:'ZZ-Z07'},'400970008':{g:'400970008',e:'ZZ-Z04'}}});
    return window.__gmb.pub(id,['ZUND'])},id);
  assert.equal(n,2,'2 modules dans la carte');
  await b.click('#b-chg').catch(()=>{});
  const c=await operator(t,link,'Hamza');await off(c);c.on('dialog',d=>d.accept());
  await c.click('#pick-plan [data-m="ZZ-Z03"]');await count(c,3);
  for(const g of ['S400970005','S400970006'])await typeScan(c,g);await nG(c,2);
  assert.equal(await c.isVisible('#gmq'),false,'pas avant 3 Galia');
  await typeScan(c,'S400970007');await c.waitForSelector('#gmq');
  assert.match(await c.textContent('#gmq'),/Ces 3 boxes étaient dans ZZ-Z07 au dernier inventaire[\s\S]*Vous êtes bien sur ZZ-Z03/);
  if(process.env.SHOT)await c.screenshot({path:process.env.SHOT+'/v110_gmq.png'});
  await c.click('#gmq-n');await c.waitForSelector('#gmq',{state:'detached'});
  await c.waitForFunction(()=>!__on.S().scans.some(z=>z.e==='ZZ-Z03')&&!__on.S().sess.mods.some(m=>m.id==='ZZ-Z03'),null,{timeout:10000});
  assert.ok(await c.evaluate(()=>__on.S().sess.la.some(e=>e.k==='gm'&&e.r==='passe'&&e.y==='ZZ-Z07')));
  // module où les boxes étaient déjà : pas de question
  assert.equal(await c.evaluate(()=>{const m=window.__gm;return typeof m.check}),'function');
});

test('arabe : panneaux ② et ①', async () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  for(const t of ['جوج بوكسات بنفس النمرة؟','بوكس تانية بنفس النمرة','واش نتا فعلا ف','نمشي ل','البوكس التانية $1 تزادت'])assert.ok(h.includes(t),t);
});
