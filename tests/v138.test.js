// v13.8 (Younes, 30/12/2026, choix B) : rack ABL 5 × 5 = 25 modules BL1-L01 → BL1-L25, en lignes ; anciens inventaires de 16 modules : Galia / module ramenés à 25, carte Galia → module pas reprise
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {emuUp,emuDown,app,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const shot=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(400);await p.screenshot({path:process.env.SHOT+'/v138_'+n+'.png'})}};
const L=n=>'BL1-L'+String(n).padStart(2,'0');
const real=async p=>{await p.addInitScript(()=>{window.__abl1=0;window.__oldUI=0;window.__oldEcart=0;window.__noKeep=0;window.__noAuto12=1});await p.reload()};

test('version, 25 modules, L25 lu, L26 refusé', async t => {
  assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v13\.([89]|\d\d)/);
  const {page:p}=await app(t);await real(p);assert.match(await p.textContent('#ver'),/^v1[3-9]\.\d+ · /);
  const r=await p.evaluate(()=>{const A=window.__abl,O=Array.from({length:16},(_,i)=>'BL1-L'+String(i+1).padStart(2,'0'));return {n:__simuMods('ABL'),r:['BL1-L25','BL1-L26'].map(v=>__rack(v)),o:A.ablAv(O),nw:A.ablAv([...O,'BL1-L17']),autre:A.ablAv(['ZZ-Z01']),k:A.ablK(O,16),k2:A.ablK([...O,'BL1-L17'],16)}});
  assert.equal(r.n.length,25);assert.equal(r.n[24],L(25));assert.equal(r.r[0],L(25));assert.notEqual(r.r[1],'BL1-L26');assert.deepEqual([r.o,r.nw,r.autre,r.k,r.k2],[16,0,0,25,16]);
});

test('ancien inventaire de 16 modules : carte Galia → module pas reprise ; un inventaire de 25 modules, oui', {timeout:60000}, async t => {
  const {page:p}=await app(t,{admin:true});await p.addInitScript(()=>{window.__abl1=0});await p.reload();
  const r=await p.evaluate(async()=>{const M=n=>Array.from({length:n},(_,i)=>'BL1-L'+String(i+1).padStart(2,'0')),out=[];const set=window.__kv.set;
    for(const n of [16,25]){await set('invl',{d:{A:{no:'INV-A',open:false,shops:['ABL'],mods:M(n),ct:1e12}},at:Date.now(),full:Date.now()});await set('g:A',{d:{400111222:{e:'BL1-L06',g:'400111222'}}});out.push((await __gmb.build(['ABL'])).m)}return out});
  assert.deepEqual(r,[{},{'BL1-L06':'400111222'}]);
});

test('admin publie ABL (25) + ZUND, un opérateur compte L25, TV', {timeout:120000}, async t => {
  await wipe();const {page:a,errors}=await app(t,{admin:true,v10:true,v102:true,v103:true,v13:true});a.on('dialog',d=>d.accept());await a.addInitScript(()=>{window.__abl1=0});await a.reload();await a.setViewportSize({width:390,height:664});
  const kind=k=>a.waitForFunction(k=>window.__u13&&window.__u13.k()===k,k,{timeout:20000}),C=x=>a.click(`#a13 [data-a13="${x}"]`);
  await a.click('#b-admin');await kind('login');await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await kind('prep');assert.match((await a.innerText('#a13 [data-s="ABL"]')).replace(/\s+/g,' '),/ABL 25 modules/);
  /* « Comme hier » enregistré avec l'ancien rack entier → les 25 modules d'aujourd'hui */
  await a.click('#a13 [data-s="ABL"]');await a.click('#a13 [data-s="ZUND"]');assert.match(await a.innerText('#a13 [data-a13="pub"]'),/32 modules/);assert.deepEqual(await a.evaluate(()=>__on.S().adm.rows[0].c.find(c=>c.s==='ABL')),{s:'ABL',r:'BL',d:'',m:''},'rack entier, pas une liste de 16');
  await C('pub');await a.waitForSelector('#sh13 #by13');await a.fill('#by13','Younes');await a.click('#sh13 [data-a13="bys"]');await kind('dep');const id=await a.evaluate(()=>__on.S().adm.on.id);
  const {page:p}=await app(t,{});p.on('dialog',d=>d.accept());await real(p);await p.setViewportSize({width:390,height:664});await p.waitForSelector('[data-lj]',{timeout:25000});await p.fill('#lv-nm','Said');await p.click('[data-lj]');
  await a.waitForSelector('#a13 [data-jok]',{timeout:20000});await a.click('#a13 [data-jok]');await a.waitForFunction(()=>!document.querySelector('#a13 [data-jok]'));await C('top');await kind('dir');
  await p.waitForSelector('#pick-stk [data-stk="ABL"]',{timeout:20000});await p.click('#pick-stk [data-stk="ABL"]');await p.waitForSelector('#pick-plan [data-m="BL1-L25"]');assert.equal(await p.locator('#pick-plan .g4 .m').count(),25);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390&&[...document.querySelectorAll('#pick-plan .g4 .m')].every(x=>x.getBoundingClientRect().right<=390)),'5 colonnes visibles sur le téléphone');await shot(p,'plan');
  await p.click('#pick-plan [data-m="BL1-L25"]');await p.waitForFunction(()=>__u12.k()==='cf');await p.evaluate(()=>rackSeen('BL1-L25','BL1-L25'));await p.waitForFunction(()=>__u12.k()==='count');await p.click('[data-k12="1"]');await p.click('[data-a12="go"]:visible');await p.waitForFunction(()=>__u12.k()==='scan');await p.evaluate(()=>__handle('S400712345'));await p.waitForFunction(()=>__on.S().scans.length===1);await p.click('[data-a12="ok"]:visible');await p.waitForFunction(()=>__on.S().sess.mods.some(x=>x.id==='BL1-L25'&&x.st==='ok'));
  await a.waitForFunction(()=>/ABL\s*1\s*\/\s*25/.test(document.getElementById('a13').innerText),null,{timeout:20000}).catch(async()=>{throw new Error('admin : '+await a.innerText('#a13'))});await shot(a,'direct');await a.click('#a13 [data-t="map"]');await shot(a,'carte');assert.deepEqual(errors,[]);
  const {page:tv}=await app(t,{search:'?tv='+id,v10:true,v102:true,v103:true,v13:true});await tv.addInitScript(()=>{window.__abl1=0});await tv.reload();await tv.setViewportSize({width:1280,height:720});await tv.waitForFunction(()=>/ABL/.test(document.getElementById('v-tv').innerText)&&document.querySelectorAll('#v-tv .sk13').length===2&&/ABL\s*1\s*\/\s*25/.test(document.getElementById('v-tv').innerText),null,{timeout:20000});await shot(tv,'tv');
  assert.ok(await tv.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth));
});
