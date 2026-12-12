// v9.8 : 📈 fiabilité du stock (admin) : 4 chiffres par SL tapés à la main, gardés sur le téléphone seulement,
// courbe, 📅 prochain inventaire complet (🔴 < 90 % tous les jours · 🟠 90–98 % tous les 3 jours · 🟢 ≥ 98 % 1× / semaine), sauvegarde / restauration Excel.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {emuUp,emuDown,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);

test('code : rien dans Firebase pour la fiabilité', () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),i=h.indexOf("const FIK='inv_fiab_v1'"),j=h.indexOf('window.__fiab=',i);
  assert.ok(i>0&&j>i);const b=h.slice(i,j);assert.doesNotMatch(b,/FX\.|fbase\(|setDoc|updateDoc|addDoc/,'aucun appel Firebase');
});

test('saisie, règle du prochain inventaire, carte, historique, restauration', async (t) => {
  const adm=await adminLogin(t);
  await adm.evaluate(()=>localStorage.removeItem('inv_fiab_v1'));
  await adm.evaluate(()=>{document.getElementById('a-fiab').open=true});
  await adm.waitForSelector('#fi-cards .fic');
  assert.match(await adm.textContent('#fi-cards'),/Aucun résultat/);
  // saisie par le formulaire (virgule décimale, Qté − tapée sans signe)
  await adm.evaluate(()=>{document.getElementById('fi-formd').open=true});
  await adm.fill('#fi-d','2026-12-08');await adm.selectOption('#fi-sl','PR20');await adm.fill('#fi-f','85,5');await adm.fill('#fi-n','-1');await adm.fill('#fi-p','40');await adm.fill('#fi-m','110');
  await adm.click('#fi-save');assert.match(await adm.textContent('#fi-msg'),/Enregistré/);
  await adm.fill('#fi-d','2026-12-11');await adm.fill('#fi-f','87,5');await adm.fill('#fi-n','0');await adm.fill('#fi-p','72');await adm.fill('#fi-m','72');await adm.click('#fi-save');
  const L=await adm.evaluate(()=>window.__fiab.get());
  assert.deepEqual(L,[{d:'2026-12-08',sl:'PR20',f:85.5,n:-1,p:40,m:-110},{d:'2026-12-11',sl:'PR20',f:87.5,n:0,p:72,m:-72}]);
  // fiabilité obligatoire et entre 0 et 100
  await adm.fill('#fi-f','120');await adm.click('#fi-save');assert.match(await adm.textContent('#fi-msg'),/obligatoires/);
  assert.equal((await adm.evaluate(()=>window.__fiab.get())).length,2);
  // même date + même SL = remplacée
  await adm.evaluate(()=>window.__fiab.add({d:'2026-12-11',sl:'PR20',f:'87.5',n:0,p:72,m:72}));assert.equal((await adm.evaluate(()=>window.__fiab.get())).length,2);
  // règle du prochain inventaire complet
  const nx=await adm.evaluate(()=>{const F=window.__fiab,now=new Date(2026,11,11,10).getTime();
    F.add({d:'2026-12-11',sl:'PR30',f:95,n:0,p:0,m:0});const a=F.next('PR20',now),b=F.next('PR30',now);
    F.add({d:'2026-12-11',sl:'PR30',f:98,n:0,p:0,m:0});const c=F.next('PR30',now);
    const late=F.next('PR20',new Date(2026,11,14,10).getTime());F.add({d:'2026-12-11',sl:'PR30',f:95,n:0,p:0,m:0});
    return {a:[a.d,a.txt],b:[b.d,b.dj],c:[c.d,c.dj],late:late.txt,e:F.next('PR30x')}});
  assert.deepEqual(nx.a,['2026-12-12','demain'],'🔴 < 90 % → tous les jours');
  assert.deepEqual(nx.b,['2026-12-14',3],'🟠 90–98 % → tous les 3 jours');
  assert.deepEqual(nx.c,['2026-12-18',7],'🟢 ≥ 98 % → 1× / semaine');
  assert.match(nx.late,/en retard de 2 j/);assert.equal(nx.e,null);
  // carte affichée
  await adm.evaluate(()=>window.__fiab.draw());
  const c20=await adm.textContent('#fi-cards [data-fsl="PR20"]');
  assert.match(c20,/87,5 %/);assert.match(c20,/🔴/);assert.match(c20,/▲ 2,0 pt/);assert.match(c20,/\+72/);assert.match(c20,/-72/);assert.match(c20,/Prochain inventaire complet/);
  assert.equal(await adm.locator('#fi-cards [data-fsl="PR20"] svg polyline').count(),1,'courbe');
  assert.match(await adm.textContent('#fi-cards [data-fsl="PR30"]'),/95 %.*🟠/s);
  // historique + suppression
  assert.match(await adm.textContent('#fi-hist summary'),/Historique \(3\)/);
  adm.once('dialog',d=>d.accept());await adm.evaluate(()=>document.querySelector('#fi-hist details').open=true);
  await adm.click('#fi-hist [data-fdel="2026-12-08|PR20"]');assert.equal((await adm.evaluate(()=>window.__fiab.get())).length,2);
  // restauration depuis les lignes d'une sauvegarde Excel (dates ISO ou JJ/MM/AAAA)
  const n=await adm.evaluate(()=>{localStorage.removeItem('inv_fiab_v1');return window.__fiab.restore([['Date','SL','Fiabilité %','Écart net %','Qté +','Qté −'],['2026-12-04','PR20','91,2','0,5','10','-4'],['05/12/2026','PR30',99,0,0,0],['x','PR99',50,0,0,0]])});
  assert.equal(n,2);assert.deepEqual((await adm.evaluate(()=>window.__fiab.get())).map(x=>[x.d,x.sl,x.f,x.m]),[['2026-12-04','PR20',91.2,-4],['2026-12-05','PR30',99,0]]);
  // rien n'est écrit dans Firebase : la donnée reste dans localStorage
  assert.ok(await adm.evaluate(()=>!!localStorage.getItem('inv_fiab_v1')));
  if(process.env.SHOT){await adm.evaluate(()=>{localStorage.removeItem('inv_fiab_v1');const F=window.__fiab;[['2026-11-20',84],['2026-11-27',88],['2026-12-04',91.2],['2026-12-11',93.5]].forEach(([d,f])=>F.add({d,sl:'PR20',f,n:-0.4,p:30,m:52}));[['2026-12-04',82],['2026-12-11',86]].forEach(([d,f])=>F.add({d,sl:'PR30',f,n:-3,p:40,m:110}));F.draw()});
    await adm.setViewportSize({width:390,height:900});await adm.locator('#a-fiab').scrollIntoViewIfNeeded();await adm.locator('#a-fiab').screenshot({path:path.join(process.env.SHOT,'v98.png')})}
  assert.equal(await adm.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'pas de débordement');
});
