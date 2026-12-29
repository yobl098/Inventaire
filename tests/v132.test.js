// v13.2 (Younes, 28/12/2026) : ① message clair si le fichier missions ne contient pas la fiabilité ; ② recomptage jamais donné à la même personne, même sur un 2e téléphone ;
// ③ n° des boxes à chercher chez l'admin (l'opérateur recompte toujours à l'aveugle) ; ④ jamais 100 % quand le recomptage n'est pas fait.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),XLSX=require('xlsx');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,app,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const V13={v10:true,v102:true,v103:true,v13:true};
const kind=(p,k,ms=20000)=>p.waitForFunction(k=>window.__u13&&window.__u13.k()===k,k,{timeout:ms});
const sees=(p,re,ms=20000,sel='#a13')=>p.waitForFunction(([r,s])=>new RegExp(r).test(document.querySelector(s).innerText.replace(/\s+/g,' ')),[re.source,sel],{timeout:ms}).catch(async e=>{throw new Error(re+' absent : '+(await p.evaluate(s=>document.querySelector(s).innerText.replace(/\s+/g,' '),sel)).slice(0,700))});
const C=(p,a,r='#a13')=>p.click(`${r} [data-a13="${a}"]`);
const shot=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(300);await p.screenshot({path:process.env.SHOT+'/v132_'+n+'.png'})}};
const emo=(p,sel='#a13')=>p.evaluate(s=>(document.querySelector(s).innerText.match(/\p{Extended_Pictographic}/gu)||[]).join(''),sel);
const fits=async(p,n)=>{const r=await p.evaluate(()=>[document.documentElement.scrollHeight-innerHeight,document.documentElement.scrollWidth-innerWidth]);assert.ok(r[0]<=1&&r[1]<=0,`${n} tient sans défiler (${r})`);assert.equal(await emo(p),'',n+' sans emoji')};
async function admin(t){const {page:a,errors}=await app(t,{admin:true,...V13});a.on('dialog',d=>d.accept());await a.setViewportSize({width:390,height:664});
  await a.click('#b-admin');await kind(a,'login');assert.ok(await a.isVisible('#a-pass'));assert.ok(await a.isHidden('#a-statut'));await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await kind(a,'prep');return {a,errors}}


test('contrôle : autre personne seulement, box à chercher, pas de faux 100 %', {timeout:150000}, async (t) => {
  await wipe();const {a,errors}=await admin(t);await a.click('#a13 [data-s="ABL"]');await C(a,'pub');await sees(a,/Votre nom/,5000,'#sh13');await a.fill('#by13','Younes');await C(a,'bys','#sh13');await kind(a,'dep');
  const link=await a.getAttribute('#a-list [data-op="Libre (tous)"]','data-link');
  const op=async n=>{const {page}=await app(t,{hash:link.slice(link.indexOf('#'))});page.on('dialog',d=>d.accept());await page.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));await page.fill('#op',n);await page.click('#b-start');return page};
  const enter=async n=>{const p=await op(n);await a.waitForSelector('#a13 [data-jok], .ac13 [data-jok]',{timeout:20000});await a.click('#a13 [data-jok]');return p};
  const said=await enter('Said');await sees(a,/Équipe prête 1 /);const omar=await enter('Omar');const said2=await enter('said '),omar2=await enter('Omar'),anas=await enter('Anas');await a.waitForFunction(()=>!document.querySelector('#a13 [data-jok]'));await C(a,'top');await kind(a,'dir');
  const take=async(p,m)=>{await p.waitForSelector(`#pick-plan [data-m="${m}"]`,{timeout:20000});await p.click(`#pick-plan [data-m="${m}"]`)};
  await said.waitForSelector('#pick-plan [data-m]',{timeout:20000});
  const G=['014401537','400153709','014387151'];const first=await said.evaluate(()=>document.querySelector('#pick-plan [data-m]')&&document.querySelector('#pick-plan [data-m]').dataset.m);
  const mods=await said.evaluate(()=>[...new Set([...document.querySelectorAll('#pick-plan [data-m]')].map(x=>x.dataset.m))]);let k=0;
  for(const m of mods){await take(said,m);const L=m===first?G:['4000000'+String(++k).padStart(2,'0')];await count(said,L.length);for(const g of L){await typeScan(said,'S'+g);await said.waitForFunction(g=>__on.S().scans.some(z=>z.g===g),g)}await said.click('#b-end');await said.waitForFunction(m=>!__on.S().sess.mods.some(x=>x.id===m&&x.st==='todo'),m,{timeout:15000})}
  await sees(a,/ABL est terminé/);await C(a,'val');await sees(a,/ABL est validé/);
  /* le 2e téléphone de Said (nom écrit autrement) : jamais proposé pour un module de Said */
  await a.click('#a13 [data-a13="qcn"]');await kind(a,'pg');await a.fill('#a-qcp','1');
  await a.waitForFunction(()=>(window.__qcd||{}).C&&window.__qcd.C.length===5,null,{timeout:20000});
  const U=async p=>p.evaluate(()=>__on.fx().auth.currentUser.uid),uS=await U(said),uS2=await U(said2),uO=await U(omar);
  const r=await a.evaluate(([s,s2,o])=>{const f=window.__qcSame2(),m=window.__qcd.P[0].id;return {ss:f(s,s2),so:f(s,o),vide:f('',''),as:window.__qcAssign([m],[s2,o]),seul:window.__qcAssign([m],[s2])[m],mine:window.__qcd.C.find(c=>c.uid===s2).mine,m}},[uS,uS2,uO]);
  assert.deepEqual([r.ss,r.so,r.vide],[true,false,false]);assert.equal(r.as[r.m],uO);assert.equal(r.seul,'','personne plutôt que l\'auteur');assert.equal(r.mine,1);
  /* contrôle du module aux 3 boxes, par Omar : il manque 014401537 */
  await a.evaluate(async([m,o])=>{const FX=__on.fx(),S=__on.S(),id=S.adm.on.id;await FX.F.updateDoc(FX.F.doc(FX.db,'inv',id),{qc:{p:1,t:Date.now(),mods:[m],as:{[m]:o},cn:{[o]:'Omar'},r:{[m]:'rnd'},sh:{ABL:{p:1,t:Date.now(),n:1}}}})},[first,uO]);
  await kind(a,'qc').catch(async()=>{await C(a,'back');await kind(a,'qc')});
  await omar.waitForFunction(()=>(window.__qcl||[]).length===1,null,{timeout:20000});await omar.click('#pick-qcok');await count(omar,2);for(const g of G.slice(1)){await typeScan(omar,'S'+g);await omar.waitForFunction(g=>__on.S().scans.some(z=>z.q&&z.g===g),g)}await omar.click('#b-end');
  await sees(a,/ne correspond pas Pas retrouvée au contrôle : 014401537 Une autre personne doit le recompter/);await fits(a,'Contrôle');await shot(a,'manque');
  /* recomptage : Omar (2e téléphone) et Said (2 téléphones) exclus, Anas seul possible */
  assert.ok(omar2);await a.waitForFunction(()=>{const b=document.querySelector('#a13 [data-a13="rc"]');return b&&/Anas/.test(b.textContent)},null,{timeout:20000});
  await a.click('#a13 [data-k="rc"]');await sees(a,/Pas retrouvée au contrôle : 014401537 Qui le recompte/,5000,'#sh13');
  assert.equal(await a.locator('#sh13 [data-a13="rc"]').count(),1,'une seule personne possible');assert.equal((await a.innerText('#sh13')).match(/a fait le module/g).length,2);assert.equal((await a.innerText('#sh13')).match(/a fait ①/g).length,2);await shot(a,'choix');
  await a.click('#sh13 [data-a13="rc"]');await sees(a,/recomptage à faire Pas retrouvée au contrôle : 014401537/);await a.waitForTimeout(2500);assert.match(await a.innerText('#a13'),/014401537/,'le n° reste affiché pendant le recomptage');await fits(a,'Recomptage');await shot(a,'attente');
  await anas.waitForFunction(()=>(window.__qcl||[]).length===1,null,{timeout:20000});assert.doesNotMatch(await anas.evaluate(()=>document.body.innerText),/014401537/,'recomptage à l\'aveugle');
  /* arrêt sans recomptage : le vrai résultat reste */
  await C(a,'pg');await kind(a,'pg');await a.click('#a-qcsk');await a.click('[data-qcskr="tel"]');const tot=2/3;
  await a.waitForFunction(()=>/ABL VALIDÉ/.test(document.getElementById('a-qcr').textContent),null,{timeout:20000});const x=await a.textContent('#a-qcr');
  assert.match(x,/fiabilité 66,7 % sur 1 module/);assert.match(x,/⏭ 1 recomptage non fait/);assert.doesNotMatch(x,/100 %|non contrôlé/);assert.ok(tot<1);
  const v=await a.evaluate(async()=>{const FX=__on.fx(),S=__on.S();return (await FX.F.getDocFromServer(FX.F.doc(FX.db,'inv',S.adm.on.id))).data().qc.vf.ABL.f});assert.equal(v,66.7);
  assert.match((await a.evaluate(()=>window.__qcXlsSk()))[2][2],/recomptage non fait/);assert.deepEqual(errors,[]);
});

test('fichier missions sans fiabilité : message clair ; ancien Excel sans SAP par shopstock (v13.5)', {timeout:90000}, async (t) => {
  const {a}=await admin(t);const out=path.join(__dirname,'out');fs.mkdirSync(out,{recursive:true});
  const mk=(n,S)=>{const wb=XLSX.utils.book_new();for(const [k,r] of Object.entries(S))XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),k);const p=path.join(out,n);XLSX.writeFile(wb,p);return p};
  const Mi=[['N° Galia','Shopstock','Module','Action'],['014387151','Glaçage','GE2-E05','Transférer la boxe de PR10 à PR20 · Booker sur RCSoft : GE2-E05']],B='body',no='INV-20261228-0938-GLACAGE',Info=[['N° inventaire',no]];
  await a.click('#a13 .h13');await a.click('#a13 [data-p="mis"]');
  await a.setInputFiles('#mi-file',mk('m1.xlsx',{Missions:Mi,Info}));await sees(a,/Ce fichier ne contient pas la fiabilité.*Rien n'a changé.*1 mission/,20000,B);assert.equal(await a.evaluate(()=>window.__aud.get().length),0);await shot(a,'sans');
  await a.setInputFiles('#mi-file',mk('m2.xlsx',{Missions:[Mi[0]],Info}));await sees(a,/ne contient pas la fiabilité/,20000,B);
  await a.setInputFiles('#mi-file',mk('m3.xlsx',{Missions:Mi,Info,Audit:[['Date','N° inventaire','Shopstock','Boxes','OK','Non déclaré','Transfert','Mauvais emplacement','Non booké','Introuvable'],['2026-12-28',no,'Glaçage',780,778,0,2,0,2,0]],'Fiabilité':[['Date','SL','Fiabilité %','Net %','Qté +','Qté -'],['2026-12-18','PR20',99.64,-.31,45,-637]]}));
  await sees(a,/Fiabilité du 28\/12 enregistrée Glaçage 99,7 % \(SAP manquant\) SAP manquant : ce fichier vient d'un ancien Excel/,20000,B);await shot(a,'avec');
  await a.setInputFiles('#mi-file',mk('m4.xlsx',{Autre:[['x']]}));await sees(a,/Colonnes N° Galia, Module et Action introuvables/,20000,B);assert.equal(await a.locator('#mi-new .miau').count(),0,'v13.5 : la page Fiabilité a aussi un encadré .miau (#au-old)');
  assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
});
