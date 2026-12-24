// v13.1 (Younes, 24/12/2026) : missions, 1 action = 1 phrase courte sans étapes ; transfert « de PR30 à PR20 » (Excel V8.3) ; les fichiers de l'Excel V8.2 sont toujours lus.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');
const {emuUp,emuDown,app,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const OUT=path.join(__dirname,'out'),shot=async(p,n)=>{if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/v131_${n}.png`})};
const ROWS=[['400123456','AMS','AL2-L04','Booker sur RCSoft : AL2-L04'],['014085688','Découpe','CC1-C04','Libérer le HU et le booker sur CC1-C04'],['014222225','Découpe','CF2-F05','Libérer le HU et le booker sur CF2-F05'],
  ['012463257','Découpe','CC2-C01','Déclarer sur MII · Transférer la boxe vers PR20'],['400111222','ZUND','ZZ-Z01','Transférer la boxe de PR20 à PR30'],['400111333','ZUND','ZZ-Z02','Chercher le HU dans MII et RCSoft']];
function mkFile(name,rows=ROWS){fs.mkdirSync(OUT,{recursive:true});const wb=XLSX.utils.book_new(),f=path.join(OUT,name);XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['N° Galia','Shopstock','Module','Action'],...rows]),'Missions');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['N° inventaire','INV-20261218-0731']]),'Info');XLSX.writeFile(wb,f);return f}
const vis=(p,s)=>p.waitForSelector(s,{state:'visible'}),txt=(p,re)=>p.waitForFunction(r=>new RegExp(r).test(document.getElementById('mis').innerText),re.source);
const reset=adm=>adm.evaluate(async()=>{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','mis'),{l:{},t:1});await F.setDoc(F.doc(db,'pub','ops'),{L:[],t:Date.now()})});
const load=async(adm,f)=>{await adm.evaluate(()=>window.__ck.page('mis'));await adm.setInputFiles('#mi-file',f);await vis(adm,'#mi-send')};
const send=async adm=>{await adm.fill('#mi-who','Omar');await adm.click('#mi-send');await adm.waitForFunction(()=>/envoyée/.test(document.getElementById('mi-m').textContent))};
const op=async(t,o={})=>{const a=await app(t,{v10:true,...o});await a.page.evaluate(()=>{const d=document.createElement('div');d.id='mi-h0';if(!document.getElementById('mi-h0'))document.getElementById('v-start').prepend(d);return window.__mis.load()});await a.page.click('[data-mis]');await a.page.click('#mis [data-n="Omar"]');return a};
const card=p=>p.evaluate(()=>document.querySelector('#mis .mia').innerText.replace(/\s+/g,' ').trim());

test('pastille, cache, lecture des phrases V8.3 et V8.2', async (t) => {
  assert.match(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),/id="ver">v13\.[1-9]\d* · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v13\.[1-9]/);
  const {page}=await app(t),A=s=>page.evaluate(s=>window.__mis.act(s),s);
  for(const [s,r] of [['Déclarer sur MII',{a:['D'],s:''}],['Transférer la boxe de PR30 à PR20',{a:['T'],s:'PR20',f:'PR30'}],['Transférer la boxe vers PR20',{a:['T'],s:'PR20'}],['Libérer le HU et le booker sur CC1-C04',{a:['R'],s:''}],['Booker sur RCSoft : CI2-I01',{a:['B'],s:''}],['Chercher le HU dans MII et RCSoft',{a:['C'],s:''}],
    ['Déclarer sur MII · Transférer la boxe de PR20 à PR30 · Libérer le HU et le booker sur ZZ-Z01',{a:['D','T','R'],s:'PR30',f:'PR20'}],['Déclarer le HU dans MES · Transférer le HU vers PR20',{a:['D','T'],s:'PR20'}],['Rebooker au module CC1-C04',{a:['R'],s:''}]])assert.deepEqual(await A(s),r,s);
});

test('admin → téléphone → retour : une phrase par box, sans étapes, tout tient dans l\'écran', {timeout:120000}, async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await reset(adm);await load(adm,mkFile('m131.xlsx'));
  const pv=(await adm.innerText('#mi-new')).replace(/\s+/g,' ');assert.match(pv,/6 missions/);assert.match(pv,/Libérer le HU et le booker sur le module scanné Découpe 2/,'même action = 1 seule ligne');assert.match(pv,/Transférer la boxe de PR20 à PR30/);await shot(adm,'adm');await send(adm);
  const L=await adm.evaluate(async()=>{const {F,db}=__on.fx(),l=(await F.getDoc(F.doc(db,'pub','mis'))).data().l;return (await F.getDoc(F.doc(db,'mis',Object.keys(l)[0]))).data().L});
  assert.equal(L.find(x=>x.g==='400111222').f,'PR20');assert.ok(!('f' in L.find(x=>x.g==='012463257')));for(const x of L)assert.ok(Object.keys(x).every(k=>['g','e','a','s','f','p'].includes(k)),'rien d\'autre en ligne');
  const {page:p,errors}=await op(t);await p.setViewportSize({width:390,height:664});
  const one=async(g,re,n)=>{await p.waitForFunction(g=>document.getElementById('mis').innerText.replace(/ /g,'').includes(g),g);await p.fill('#mi-in',g);await vis(p,'#mis .mia');assert.match(await card(p),re);assert.equal(await p.locator('#mis ol,#mis li').count(),0,'plus d\'étapes');
    const f=await p.evaluate(()=>{const b=document.querySelector('[data-a="why"]').getBoundingClientRect(),c=document.querySelector('#mis .mia');return {b:b.bottom,h:innerHeight,w:c.scrollWidth-c.clientWidth}});assert.ok(f.b<=f.h&&f.w<=0,`${n} ${JSON.stringify(f)}`);await shot(p,n)};
  await one('400123456',/^Booker sur RCSoft : AL2-L04$/,'booker');await p.click('[data-a="done"]');
  await one('014085688',/^Libérer le HU et le booker sur CC1-C04$/,'liberer');await p.click('[data-a="done"]');
  await one('012463257',/^1\. Déclarer sur MII$/,'declarer');await p.click('[data-a="done"]');await txt(p,/Fait/);assert.equal(await card(p),'2. Transférer la boxe vers PR20');await shot(p,'transfert2');await p.click('[data-a="done"]');
  await p.click('[data-a="list"]');await txt(p,/Transférer la boxe de PR20 à PR30/);await shot(p,'liste');await p.click('[data-a="next"]');
  await one('014222225',/^Libérer le HU et le booker sur CF2-F05$/,'liberer2');await p.click('[data-a="done"]');
  await one('400111222',/^Transférer la boxe de PR20 à PR30$/,'transfert');await p.click('[data-a="done"]');
  await one('400111333',/^Chercher le HU dans MII et RCSoft$/,'chercher');await p.click('[data-a="done"]');await txt(p,/Missions terminées/);assert.deepEqual(errors,[]);
  await adm.waitForFunction(()=>/6 \/ 6/.test(document.getElementById('mi-lots').textContent));const X=readXlsx(await downloadTo(adm,'[data-mix]','r131.xlsx')).Retour,R=Object.fromEntries(X.slice(1).map(r=>[r[0],r]));
  assert.equal(R['400111222'][3],'Transférer la boxe de PR20 à PR30');assert.equal(R['012463257'][3],'Déclarer sur MII + Transférer la boxe vers PR20');assert.ok(X.slice(1).every(r=>r[4]==='Corrigé'));await reset(adm);
});

test('arabe : phrases courtes, aucun texte français', async (t) => {
  const adm=await adminLogin(t);await reset(adm);await load(adm,mkFile('m131.xlsx'));await send(adm);const {page:p}=await op(t,{lang:'ar'});await p.setViewportSize({width:390,height:664});
  const fr=()=>p.evaluate(()=>[...document.querySelectorAll('#mis *')].flatMap(e=>[...e.childNodes].filter(c=>c.nodeType===3).map(c=>c.data)).filter(s=>s.trim()&&window.__arFr(s,['Omar'])));
  for(const g of ['400123456','014085688','012463257','014222225','400111222','400111333']){await p.waitForFunction(g=>document.getElementById('mis').innerText.replace(/ /g,'').includes(g),g);await p.fill('#mi-in',g);await vis(p,'#mis .mia');assert.deepEqual(await fr(),[],g);await shot(p,'ar_'+g);
    await p.click('[data-a="done"]');if(g==='012463257'){await p.waitForFunction(()=>/PR20/.test(document.querySelector('#mis .mia')?.innerText||''));await p.click('[data-a="done"]')}}
  await p.waitForFunction(()=>window.__mis.st().st==='end');assert.deepEqual(await fr(),[]);await reset(adm);
});
