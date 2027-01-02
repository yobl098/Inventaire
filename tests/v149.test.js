// v14.9 (Younes, 02/01/2027) : missions « réimprimer l'étiquette » (QR non lu pendant l'inventaire, Excel V9.7) : emplacement RCSoft affiché, finie seulement quand la caméra lit le nouveau QR.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');
const {emuUp,emuDown,app,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const OUT=path.join(__dirname,'out'),shot=async(p,n)=>{if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/v149_${n}.png`})};
const E="Réimprimer l'étiquette";
const R1=['400123456','ZUND','ZZ-Z02',`${E} (RCSoft : ZZ-Z02-N03)`],R2=['400111222','ZUND','ZZ-Z03',`${E} (RCSoft : aucun)`],R3=['014333444','ABL','BL1-L07',E],
  R4=['014222225','Découpe','CF2-F05',`Déclarer sur MII · Libérer le HU de CD2-D07-N03 et le booker sur CF2-F05 · ${E} (RCSoft : CD2-D07-N03)`];
function mkFile(name,rows){fs.mkdirSync(OUT,{recursive:true});const wb=XLSX.utils.book_new(),f=path.join(OUT,name);XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['N° Galia','Shopstock','Module','Action'],...rows]),'Missions');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['N° inventaire','INV-20270102-0938']]),'Info');XLSX.writeFile(wb,f);return f}
const vis=(p,s)=>p.waitForSelector(s,{state:'visible'}),txt=(p,r)=>p.waitForFunction(([s,f])=>new RegExp(s,f).test(document.getElementById('mis').innerText.replace(/\s+/g,' ')),[r.source,r.flags]);
const reset=adm=>adm.evaluate(async()=>{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','mis'),{l:{},t:1});await F.setDoc(F.doc(db,'pub','ops'),{L:[],t:Date.now()})});
const send=async(adm,f)=>{await adm.evaluate(()=>window.__ck.page('mis'));await adm.setInputFiles('#mi-file',f);await vis(adm,'#mi-send');const pv=(await adm.innerText('#mi-new')).replace(/\s+/g,' ');await adm.fill('#mi-who','Omar');await adm.click('#mi-send');await adm.waitForFunction(()=>/envoyée/.test(document.getElementById('mi-m').textContent));return pv};
const op=async(t,o={})=>{const a=await app(t,{v10:true,...o});await a.page.evaluate(()=>{const d=document.createElement('div');d.id='mi-h0';if(!document.getElementById('mi-h0'))document.getElementById('v-start').prepend(d);return window.__mis.load()});await a.page.click('[data-mis]');await a.page.click('#mis [data-n="Omar"]');await a.page.setViewportSize({width:390,height:664});return a};
const fits=async(p,n)=>{const f=await p.evaluate(()=>{const m=document.getElementById('mis'),l=document.querySelector('#mis .mila').getBoundingClientRect(),b=document.querySelector('#mis .mift').getBoundingClientRect();return {ok:l.bottom<=b.top+1&&b.bottom<=innerHeight+1&&m.scrollWidth<=m.clientWidth,l:l.bottom,b:b.top}});assert.ok(f.ok,`${n} ${JSON.stringify(f)}`)};

test('lecture : code E, emplacement RCSoft, les autres actions ne changent pas', async (t) => {
  const {page}=await app(t),A=s=>page.evaluate(s=>window.__mis.act(s),s);
  assert.match(await page.textContent('#ver'),/^v1(4\.9|4\.\d\d|[5-9]\.)/);
  assert.deepEqual(await A(R1[3]),{a:['E'],s:'',q:'ZZ-Z02-N03'});assert.deepEqual(await A(R2[3]),{a:['E'],s:'',q:'-'});assert.deepEqual(await A(E),{a:['E'],s:''});
  assert.deepEqual(await A(R4[3]),{a:['D','R','E'],s:'',o:'CD2-D07-N03',q:'CD2-D07-N03'});
  assert.deepEqual(await A(`Chercher le HU dans MII et RCSoft · ${E} (RCSoft : aucun)`),{a:['C','E'],s:'',q:'-'});
  assert.deepEqual(await A('Booker sur RCSoft : GA1-A01'),{a:['B'],s:''});
});

test('admin → téléphone : RCSoft affiché, numéro tapé ou autre QR refusé, bon QR = fini ; retour Excel', {timeout:120000}, async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await reset(adm);const pv=await send(adm,mkFile('m149.xlsx',[R1,R2,R3,R4]));
  assert.match(pv,/Réimprimer l'étiquette et la coller \S+ 1 · ZUND 2 3/,'1 seule ligne pour toutes les étiquettes');
  const L=await adm.evaluate(async()=>{const {F,db}=__on.fx(),l=(await F.getDoc(F.doc(db,'pub','mis'))).data().l;return (await F.getDoc(F.doc(db,'mis',Object.keys(l)[0]))).data().L});
  for(const x of L)assert.ok(Object.keys(x).every(k=>['g','e','a','s','f','o','q','p'].includes(k)),'rien d\'autre en ligne');
  const {page:p,errors}=await op(t),code=(g,c)=>p.evaluate(([g,c])=>window.__mis.code(g,c),[g,c]);
  // ABL : pas de ligne RCSoft
  await txt(p,/BL1-L07/);assert.equal(await p.$('#mi-rc'),null);assert.equal(await p.$('#mi-in'),null,'pas de saisie à la main');await fits(p,'ABL');await code('S014333444',1);await txt(p,/QR lu, étiquette bonne/);
  // Découpe : box confirmée au numéro, 2 actions, puis l'étiquette
  await txt(p,/CF2-F05/);await p.fill('#mi-in','014222225');await txt(p,/1\. Déclarer sur MII/);await p.click('[data-a="done"]');await txt(p,/2\. Libérer/);await p.click('[data-a="done"]');await txt(p,/Emplacement RCSoft CD2-D07-N03/);await fits(p,'3 actions');await shot(p,'trois');
  await code('014222225',0);await txt(p,/Emplacement RCSoft/);assert.equal(await p.evaluate(()=>window.__mis.st().st),'fix','numéro tapé = pas fini');
  await p.click('[data-a="why"]');assert.equal(await p.$('#mis [data-w="ill"]'),null);assert.equal(await p.$('#mis [data-a="nf"]'),null,'box déjà trouvée');await shot(p,'pb');await p.click('[data-w="imp"]');
  // ZUND
  await txt(p,/Emplacement RCSoft ZZ-Z02-N03/);await fits(p,'ZUND');await shot(p,'qr');await code('S400999888',1);await txt(p,/Mauvaise étiquette, autre numéro : 400 999 888/);await shot(p,'faux');await code('S400123456',1);
  await txt(p,/ZZ-Z03/);await txt(p,/Non booké sur RCSoft/);await shot(p,'suivante');await fits(p,'non booké');
  await p.click('[data-a="why"]');await p.click('[data-a="nf"]');await p.click('[data-a="back"]');await txt(p,/Non booké sur RCSoft/);await p.click('[data-a="why"]');await p.click('[data-a="nf"]');await p.click('[data-a="nfok"]');
  await p.waitForFunction(()=>window.__mis.st().st==='end');assert.deepEqual(errors,[]);
  await adm.waitForFunction(()=>/4 \/ 4/.test(document.getElementById('mi-lots').textContent));const R=Object.fromEntries(readXlsx(await downloadTo(adm,'[data-mix]','r149.xlsx')).Retour.slice(1).map(r=>[r[0],r]));
  assert.equal(R['400123456'][4],'Corrigé');assert.equal(R['400123456'][3],"Réimprimer l'étiquette et la coller (RCSoft : ZZ-Z02-N03)");assert.equal(R['014333444'][4],'Corrigé');assert.equal(R['400111222'][4],'Introuvable');
  assert.equal(R['014222225'][4],'Bloqué');assert.match(R['014222225'][5],/Imprimante en panne \(déjà fait : Déclarer sur MII \+ Libérer/);await reset(adm);
});

test('vraie caméra : le nouveau QR termine la mission', async (t) => {
  const adm=await adminLogin(t);await reset(adm);await send(adm,mkFile('m149c.xlsx',[R1]));const {page:p}=await op(t,{camera:true});
  await txt(p,/Scanner le nouveau QR/);await p.click('[data-a="cam"]');await txt(p,/QR lu, étiquette bonne : 400 123 456/);assert.equal(await p.evaluate(()=>window.__mis.st().st),'end');await shot(p,'fin');await reset(adm);
});

test('arabe : aucun texte français, écran qui tient à 360', async (t) => {
  const adm=await adminLogin(t);await reset(adm);await send(adm,mkFile('m149b.xlsx',[R1,R2]));const {page:p}=await op(t,{lang:'ar'}),chk=async n=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#mis *')].flatMap(e=>[...e.childNodes].filter(c=>c.nodeType===3).map(c=>c.data)).filter(s=>s.trim()&&window.__arFr(s,['Omar']))),[],n);
  await txt(p,/ZZ-Z02-N03/);await p.setViewportSize({width:360,height:640});await chk('étiquette');await fits(p,'arabe');await shot(p,'ar');await p.click('[data-a="why"]');await chk('problème');await p.click('[data-a="back2"]');
  await p.evaluate(()=>window.__mis.code('S400999888',1));await chk('mauvaise');await p.evaluate(()=>window.__mis.code('S400123456',1));await txt(p,/ZZ-Z03/);await chk('suivante');await reset(adm);
});
