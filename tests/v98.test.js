// v9.8 → v13.5 : 📈 fiabilité (admin) : règle du prochain comptage (< 90 % tous les jours · 90 à 99 % tous les 3 jours · ≥ 99 % 1× / semaine),
// anciens résultats PR20 / PR30 : plus affichés, gardés dans la sauvegarde Excel. (La saisie à la main et les cartes PR20 / PR30 ont disparu en v13.5.)
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {emuUp,emuDown,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);

test('code : aucun appel Firebase dans la page Fiabilité', () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),i=h.indexOf("const FIK='inv_fiab_v1'"),j=h.indexOf('window.__fiab=',i);
  assert.ok(i>0&&j>i);const b=h.slice(i,j);assert.doesNotMatch(b,/FX\.|fbase\(|setDoc|updateDoc|addDoc/,'aucun appel Firebase');
  for(const x of ['fi-cards','fi-formd','fi-save','fi-hist'])assert.ok(!h.includes(`id="${x}"`),x+' retiré');
});

test('prochain comptage selon le statut ; anciens PR20 / PR30 gardés pour la sauvegarde seulement', async (t) => {
  const adm=await adminLogin(t);
  const nx=await adm.evaluate(()=>{const X=window.__aud,now=new Date(2026,11,18,10).getTime(),r=(sp,n)=>{const q=X.next({d:'2026-12-18',no:'I',sh:'AMS',g:1000,ok:1000,nd:0,tr:0,me:0,nb:0,nf:0,sp},n||now);return [q.d,q.dj,q.f,q.txt]};
    return {a:r(89.99),b:r(90),c:r(96.99),d:r(97),e:r(95,new Date(2026,11,23,10).getTime()),f:r(95,new Date(2026,11,22,10).getTime()),g:r(95,new Date(2026,11,21,10).getTime())}});
  assert.deepEqual(nx.a,['2026-12-19',1,'tous les jours','demain'],'< 90 % → tous les jours');
  assert.deepEqual(nx.b.slice(0,3),['2026-12-21',3,'2× / semaine']);assert.deepEqual(nx.c.slice(0,3),['2026-12-21',3,'2× / semaine'],'v14.6 : 96,99 % : pas encore à l\'objectif global (97 %)');
  assert.deepEqual(nx.d.slice(0,3),['2026-12-25',7,'1× / semaine'],'v14.6 : ≥ 97 % → 1× / semaine');
  assert.equal(nx.e[3],'en retard de 2 jours');assert.equal(nx.f[3],'en retard de 1 jour');assert.equal(nx.g[3],"aujourd'hui");
  const n=await adm.evaluate(()=>{localStorage.removeItem('inv_fiab_v1');return window.__fiab.restore([['Date','SL','Fiabilité %','Écart net %','Qté +','Qté −'],['2026-12-04','PR20','91,2','0,5','10','-4'],['05/12/2026','PR30',99,0,0,0],['x','PR99',50,0,0,0]])});
  assert.equal(n,2);assert.deepEqual((await adm.evaluate(()=>window.__fiab.get())).map(x=>[x.d,x.sl,x.f,x.m]),[['2026-12-04','PR20',91.2,-4],['2026-12-05','PR30',99,0]]);
  await adm.evaluate(()=>{document.getElementById('a-fiab').open=true;window.__aud.draw()});assert.doesNotMatch(await adm.innerText('#a-fiab'),/PR20|PR30/,'plus de PR20 / PR30 dans la page');
});
