// v13.3 (Younes, 28/12/2026) : mauvais emplacement RCSoft = la mission dit l'ancien emplacement (Excel V8.5) ; les fichiers V8.2 à V8.4 sont toujours lus.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');
const {emuUp,emuDown,app,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const OUT=path.join(__dirname,'out'),shot=async(p,n)=>{if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/v133_${n}.png`})};
const ROWS=[['014085688','Découpe','CC1-C04','Libérer le HU de CD1-D02-N01 et le booker sur CC1-C04'],['014222225','Découpe','CF2-F05','Libérer le HU de CD2-D07-N03 et le booker sur CF2-F05'],
  ['400111222','AMS','AL2-L04','Déclarer sur MII · Transférer la boxe de PR20 à PR30 · Libérer le HU de GC1-C01-N02 et le booker sur AL2-L04'],['014333444','Découpe','CC2-C01','Libérer le HU et le booker sur CC2-C01']];
function mkFile(name,rows=ROWS){fs.mkdirSync(OUT,{recursive:true});const wb=XLSX.utils.book_new(),f=path.join(OUT,name);XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['N° Galia','Shopstock','Module','Action'],...rows]),'Missions');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['N° inventaire','INV-20261228-0938']]),'Info');XLSX.writeFile(wb,f);return f}
const vis=(p,s)=>p.waitForSelector(s,{state:'visible'});
const reset=adm=>adm.evaluate(async()=>{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','mis'),{l:{},t:1});await F.setDoc(F.doc(db,'pub','ops'),{L:[],t:Date.now()})});
const send=async(adm,f)=>{await adm.evaluate(()=>window.__ck.page('mis'));await adm.setInputFiles('#mi-file',f);await vis(adm,'#mi-send');const pv=(await adm.innerText('#mi-new')).replace(/\s+/g,' ');await shot(adm,'adm');await adm.fill('#mi-who','Omar');await adm.click('#mi-send');await adm.waitForFunction(()=>/envoyée/.test(document.getElementById('mi-m').textContent));return pv};
const op=async(t,o={})=>{const a=await app(t,{v10:true,...o});await a.page.evaluate(()=>{const d=document.createElement('div');d.id='mi-h0';if(!document.getElementById('mi-h0'))document.getElementById('v-start').prepend(d);return window.__mis.load()});await a.page.click('[data-mis]');await a.page.click('#mis [data-n="Omar"]');await a.page.setViewportSize({width:390,height:664});return a};
const card=p=>p.evaluate(()=>document.querySelector('#mis .mia').innerText.replace(/\s+/g,' ').trim());
const scan=async(p,g)=>{await p.waitForFunction(g=>document.getElementById('mis').innerText.replace(/ /g,'').includes(g),g);await p.fill('#mi-in',g);await vis(p,'#mis .mia')};
const fits=async(p,n)=>{const f=await p.evaluate(()=>{const b=document.querySelector('[data-a="why"]').getBoundingClientRect(),c=document.querySelector('#mis .mia');return {b:b.bottom,h:innerHeight,w:c.scrollWidth-c.clientWidth}});assert.ok(f.b<=f.h&&f.w<=0,`${n} ${JSON.stringify(f)}`)};

test('lecture : ancien emplacement gardé, anciennes phrases inchangées', async (t) => {
  const {page}=await app(t),A=s=>page.evaluate(s=>window.__mis.act(s),s);
  assert.deepEqual(await A(ROWS[0][3]),{a:['R'],s:'',o:'CD1-D02-N01'});
  assert.deepEqual(await A(ROWS[2][3]),{a:['D','T','R'],s:'PR30',f:'PR20',o:'GC1-C01-N02'});
  assert.deepEqual(await A('Libérer le HU de zone quai 2 et le booker sur CC1-C04'),{a:['R'],s:'',o:'ZONE QUAI 2'},'emplacement écrit autrement');
  assert.deepEqual(await A(ROWS[3][3]),{a:['R'],s:''});assert.deepEqual(await A('Rebooker au module CC1-C04'),{a:['R'],s:''});
  assert.deepEqual(await A('Transférer la boxe de PR30 à PR20'),{a:['T'],s:'PR20',f:'PR30'});
});

test('admin → téléphone → retour : les 2 emplacements, l\'écran tient', {timeout:120000}, async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await reset(adm);const pv=await send(adm,mkFile('m133.xlsx'));
  assert.match(pv,/Libérer le HU de l'ancien emplacement et le booker sur le module scanné Découpe 2/,'même action = 1 seule ligne');
  const L=await adm.evaluate(async()=>{const {F,db}=__on.fx(),l=(await F.getDoc(F.doc(db,'pub','mis'))).data().l;return (await F.getDoc(F.doc(db,'mis',Object.keys(l)[0]))).data().L});
  assert.equal(L.find(x=>x.g==='014085688').o,'CD1-D02-N01');assert.ok(!('o' in L.find(x=>x.g==='014333444')));for(const x of L)assert.ok(Object.keys(x).every(k=>['g','e','a','s','f','o','p'].includes(k)),'rien d\'autre en ligne');
  const {page:p,errors}=await op(t),left=new Set(ROWS.map(r=>r[0]));
  while(left.size){const g=await p.waitForFunction(L=>{const s=document.getElementById('mis').innerText.replace(/ /g,'');return document.querySelector('#mi-in')&&L.find(g=>s.includes(g))},[...left]).then(h=>h.jsonValue());left.delete(g);await scan(p,g);
    if(g==='400111222'){assert.equal(await card(p),'1. Déclarer sur MII');await fits(p,'3 défauts');await p.click('[data-a="done"]');await p.waitForFunction(()=>/^2\./.test(document.querySelector('#mis .mia').innerText));await p.click('[data-a="done"]');await p.waitForFunction(()=>/^3\./.test(document.querySelector('#mis .mia').innerText));
      assert.equal(await card(p),'3. Libérer le HU de GC1-C01-N02 et le booker sur AL2-L04');await shot(p,'trois');await fits(p,'3e défaut');assert.ok(await p.evaluate(()=>{const b=[...document.querySelectorAll('#mis .mia>b')].pop().getBoundingClientRect(),d=document.querySelector('[data-a="done"]').getBoundingClientRect();return b.bottom<=d.top}),'le nouvel emplacement est visible au-dessus du bouton')}
    else{const w=ROWS.find(r=>r[0]===g)[3];assert.equal(await card(p),w);await fits(p,g);await shot(p,g)}
    await p.click('[data-a="done"]')}
  await p.waitForFunction(()=>window.__mis.st().st==='end');assert.deepEqual(errors,[]);
  await adm.waitForFunction(()=>/4 \/ 4/.test(document.getElementById('mi-lots').textContent));const R=Object.fromEntries(readXlsx(await downloadTo(adm,'[data-mix]','r133.xlsx')).Retour.slice(1).map(r=>[r[0],r]));
  assert.equal(R['014085688'][3],ROWS[0][3]);assert.equal(R['014333444'][3],ROWS[3][3]);assert.equal(R['014085688'][4],'Corrigé');await reset(adm);
});

test('arabe : les 2 emplacements, aucun texte français', async (t) => {
  const adm=await adminLogin(t);await reset(adm);await send(adm,mkFile('m133b.xlsx',ROWS.slice(0,1)));const {page:p}=await op(t,{lang:'ar'});await scan(p,'014085688');
  assert.match(await card(p),/حيّد HU من CD1-D02-N01 وبوكيه ف CC1-C04/);await fits(p,'arabe');await shot(p,'ar');
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#mis *')].flatMap(e=>[...e.childNodes].filter(c=>c.nodeType===3).map(c=>c.data)).filter(s=>s.trim()&&window.__arFr(s,['Omar']))),[]);await reset(adm);
});
