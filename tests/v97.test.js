// v9.7 : ① critère « contrôle trop rapide » retiré ; ② libération d'un module : les scans de l'ancien opérateur
// arrivés après l'effacement ne restent plus (cas AH1-H04, AMS 11/12 : 16 DOUBLONS chez le suivant).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const libre=async(adm,shops=['ZUND'])=>{await adm.click('#a-mode [data-v="libre"]');for(const s of shops)await adm.click(`#a-shops >> text=${s}`);await adm.click('#a-add')};
const off=p=>p.evaluate(()=>{window.__oldEcart=0;window.__noKeep=0});

test('① plus de « contrôle trop rapide » (admin et Excel)', () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  assert.doesNotMatch(h,/qcFast|QCFAST|qcfast/);assert.doesNotMatch(h,/trop rapide/i);
});

test('② libération : le téléphone efface ses scans, l\'admin repasse et n\'efface que ceux de l\'ancien', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await libre(adm);await publish(adm);
  const id=await adm.evaluate(()=>__on.S().adm.on.id);
  const gl=m=>adm.evaluate(async([id,m])=>{const {F,db}=__on.fx(),q=await F.getDocs(F.query(F.collection(db,'inv',id,'g'),F.where('e','==',m)));return q.docs.map(d=>d.data().uid)},[id,m]);
  const waitN=async(m,n)=>{for(let i=0;i<60;i++){if((await gl(m)).length===n)return;await adm.waitForTimeout(250)}assert.equal((await gl(m)).length,n,m)};
  // Said : 2 scans dans ZZ-Z02 puis téléphone fermé (scans « fantômes » restés sur le serveur)
  const b=await operator(t,await linkOf(adm,'Libre (tous)'),'Said');await off(b);b.on('dialog',d=>d.accept());
  await b.click('#pick-plan [data-m="ZZ-Z02"]');await count(b,2);for(const g of ['S400970011','S400970012'])await typeScan(b,g);await nG(b,2);
  await waitN('ZZ-Z02',2);const said=(await gl('ZZ-Z02'))[0];
  assert.equal(await adm.evaluate(a=>__relSweep(...a),[id,'ZZ-Z02',said]),0,'module encore tenu par Said : rien effacé');
  await b.close();
  await adm.evaluate(async id=>{const {F,db}=__on.fx();await F.deleteDoc(F.doc(db,'inv',id,'m','ZZ-Z02'))},id);
  assert.equal(await adm.evaluate(a=>__relSweep(...a),[id,'ZZ-Z02','quelqu-un-d-autre']),0,'jamais les scans d\'un autre');
  assert.equal((await gl('ZZ-Z02')).length,2);
  assert.equal(await adm.evaluate(a=>__relSweep(...a),[id,'ZZ-Z02',said]),2,'2e passage : scans de l\'ancien effacés');
  assert.equal((await gl('ZZ-Z02')).length,0);
  // Omar : téléphone ouvert, l'admin libère → le téléphone efface lui-même ses scans du serveur
  const a=await operator(t,await linkOf(adm,'Libre (tous)'),'Omar');await off(a);a.on('dialog',d=>d.accept());
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,3);for(const g of ['S400970001','S400970002','S400970003'])await typeScan(a,g);await nG(a,3);
  await waitN('ZZ-Z01',3);
  await adm.evaluate(async id=>{const {F,db}=__on.fx();await F.deleteDoc(F.doc(db,'inv',id,'m','ZZ-Z01'))},id);/* verrou seul : comme un effacement qui a raté les derniers scans */
  await waitN('ZZ-Z01',0);
  assert.equal(await a.evaluate(()=>__on.S().scans.filter(z=>z.e==='ZZ-Z01').length),0);
});
