// v10.9 · Vitesse + racks : Découpe CN + CO1 (424 modules) ; ④ plan de départ conseillé (vitesse de chacun par stock) ; ⑤ renfort vers le stock qui finira le plus tard ;
// ③ « 🔓 Libérer les 2 modules » + cause probable dans l'alerte doublons ; ⑦ classement dans le rapport en image.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {openApp}=require('./harness');
const H=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');

test('pastille, cache, rapport en image', () => {
  assert.match(H,/<span class="ver" id="ver">v1[0-9]\.\d+ · \d\d\/\d\d\/20\d\d<\/span>/);
  assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v(10\.9|1\d\.)/);
  assert.match(H,/🏆 Classement des inventoristes/);assert.match(H,/🖼️ Partager le rapport en image/);
});

test('racks CN + CO1, cause des doublons, plan de départ, renfort, libérer les 2', async (t) => {
  const a=await openApp();t.after(()=>a.browser.close());const p=a.page;await p.addInitScript(()=>{window.__abl1=0});await p.reload();
  const r=await p.evaluate(()=>{const D=allMods('Découpe');return {n:D.length,cn:D.filter(m=>m.rk==='CN').length,co:D.filter(m=>m.rk==='CO').map(m=>m.id),rk:window.__rack('PTOCO1-O15-N02'),
    cz:[['CD1-D06','CD2-D06'],['CD1-D06','CD2-D04'],['CD1-D06','CD1-D07'],['CD1-D06','CE1-E06'],['CD1-D06','AD1-D06']].map(x=>window.__dupCause(...x))}});
  assert.equal(r.n,424);assert.equal(r.cn,30);assert.equal(r.co.length,15);assert.equal(r.co[0],'CO1-O01');assert.equal(r.rk,'CO1-O15');
  assert.deepEqual(r.cz,['même module, côté opposé du rack','côté opposé du même rack','module voisin','rack en face (de l\'autre côté de l\'allée)','']);
  await p.click('#shops >> text=Découpe');assert.equal(await p.locator('#plan .pv.ph').count(),0,'plus de place vide « pas encore construit »');
  assert.equal(await p.locator('#plan [data-m="CN2-N15"]').count(),1);
  // ④ plan de départ : Lamghari lent en Découpe mais correct en ABL → ABL ; Achraf et Zakaria rapides en Découpe → Découpe
  const pd=await p.evaluate(()=>{const mk=(nm,sh,s,k)=>Array.from({length:k},(_,i)=>{const id=allMods(sh)[i].id,t0=Date.UTC(2026,11,10,8)+i*6e5;return {id,nm,op:nm,st:'ok',n:20,t0,t1:t0+20*s*1000}});
    localStorage.setItem('inv_hc',JSON.stringify({A:{m:[...mk('Achraf','Découpe',2,10),...mk('Zakaria','Découpe',2.2,10),...mk('Lamghari','Découpe',6,5),...mk('Lamghari','ABL',3,5)]}}));
    const V=window.__v109,S=window.__on.S(),a0=S.adm,g0=V.get();S.adm={on:{id:'X'},rows:[]};V.set({INVD:{no:'INV-T',shops:['Découpe','ABL'],mods:[...allMods('Découpe'),...allMods('ABL')].map(m=>m.id),open:true},ML:[],PRES:[{uid:'u1',nm:'Achraf'},{uid:'u2',nm:'Lamghari'},{uid:'u3',nm:'Zakaria'}]});
    try{const P=window.__pd.plan(),h=pdHtml();return {A:P.A.map(x=>[x.sh,x.P.map(q=>q.nm).sort()]),mn:P.mn,h}}finally{S.adm=a0;V.set({INVD:g0.INVD,ML:g0.ML,PRES:g0.PRES})}});
  assert.deepEqual(pd.A,[['Découpe',['Achraf','Zakaria']],['ABL',['Lamghari']]]);assert.ok(pd.mn>5&&pd.mn<300,'estimation '+pd.mn);
  assert.match(pd.h,/🚀 Plan de départ conseillé/);assert.match(pd.h,/Conseil seulement/);assert.match(pd.h,/Fin estimée/);assert.match(pd.h,/Proposer aux téléphones/);
  // badge « ⭐ Conseillé pour vous » sur le choix du stock
  const bd=await p.evaluate(()=>{const V=window.__v109,g0=V.get();V.set({FX:{auth:{currentUser:{uid:'u2'}}},ONINV:{shops:['Découpe','ABL'],mods:[...allMods('Découpe'),...allMods('ABL')].map(m=>m.id),vs:{},pd:{a:{u2:'ABL'},t:1}}});try{return stkPick()}finally{V.set({FX:g0.FX,ONINV:g0.ONINV})}});
  assert.equal((bd.match(/Conseillé pour vous/g)||[]).length,1);assert.match(bd,/data-stk="ABL"[^>]*>[^]*?⭐ Conseillé pour vous/);
  // ⑤ renfort : Découpe a plus de modules libres mais 4 personnes dessus ; ABL 6 libres, personne → ABL
  const rf=await p.evaluate(()=>{const V=window.__v109,o0=V.get().OPM,OPM={};const D=allMods('Découpe').map(m=>m.id),B=allMods('ABL').map(m=>m.id);D.slice(0,D.length-8).forEach(id=>OPM[id]={st:'ok',uid:'z'});D.slice(D.length-8,D.length-4).forEach((id,i)=>OPM[id]={st:'encours',uid:'p'+i});B.slice(0,10).forEach(id=>OPM[id]={st:'ok',uid:'z'});
    V.set({OPM});try{const t=rfTarget({shops:['AMS','Découpe','ABL'],mods:[...D,...B],vs:{}},'AMS');return {sh:t.sh,p:t.p,mn:t.mn}}finally{V.set({OPM:o0})}});
  assert.equal(rf.sh,'ABL');assert.equal(rf.p,0);assert.ok(rf.mn>=1);
  // ③ alerte doublons : module validé avec 3 boxes d'un autre module → 🔓 Libérer les 2 + cause
  const al=await p.evaluate(()=>{const V=window.__v109,g0=V.get();V.set({INVD:{open:true,mode:'libre',mods:[]},ML:[{id:'CD2-D06',st:'ok',op:'Achraf',nm:'Achraf',xd:{'CD1-D06':3},t0:1,t1:2},{id:'CD1-D06',st:'ok',op:'Anas',nm:'Anas',t0:1,t1:2}]});
    try{return alertList().filter(x=>x.k==='dup').map(x=>({r2x:x.r2x,cz:x.cz}))}finally{V.set({ML:g0.ML,INVD:g0.INVD})}});
  assert.deepEqual(al,[{r2x:'CD1-D06|CD2-D06',cz:'même module, côté opposé du rack'}]);
});
