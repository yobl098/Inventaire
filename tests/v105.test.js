// v10.5 : ① texte non agrandi sur iPhone (phrases coupées) ; ② « 👤 Une action par personne » en cartes ; ③ 📉 régularité en % + 🐢 module le plus lent ;
// ④ nouveau simulateur : une seule entrée (👷 opérateurs ou ⏱ durée), appris sur les inventaires réels (présence), l'ancien est retiré.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {emuUp,emuDown,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const H=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');

test('pastille, cache, text-size-adjust, cartes, ancien simulateur retiré', () => {
  assert.match(H,/<span class="ver" id="ver">v1[0-9]\.\d+ · \d\d\/\d\d\/20\d\d<\/span>/);
  assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[0-9]\.\d+/);
  assert.match(H,/html\{-webkit-text-size-adjust:100%;text-size-adjust:100%\}/);
  assert.match(H,/<div id="a-dgc">/);assert.doesNotMatch(H,/<table class="lblt" id="a-dga">/,'plus de tableau (id en double avec le bouton Dérogations)');
  for(const id of ['su-mode','su-par','su-org','su-best','su-prop','su-ops','su-t1'])assert.doesNotMatch(H,new RegExp(`id="${id}"`),id);
});

test('régularité : écart-type ÷ moyenne pondérée, modules ≥ 5 Galia, module le plus lent', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true,v103:true});
  const r=await adm.evaluate(()=>{const t=1e9,V=[{id:'A1',nm:'Omar',t0:t,t1:t+40e3,n:10},{id:'A2',nm:'omar',t0:t,t1:t+60e3,n:10},{id:'A3',nm:'Omar',t0:t,t1:t+90e3,n:3},{id:'B1',nm:'Said',t0:t,t1:t+50e3,n:10}];
    return [window.__rgOf(V,'Omar'),window.__rgOf(V,'Said')]});
  assert.equal(Math.round(r[0].cv),20);assert.equal(r[0].m,2);assert.equal(r[0].sl.id,'A2');assert.equal(r[1],null,'1 seul module : pas de régularité');
});

test('simulateur : opérateurs → durée, durée → opérateurs, apprentissage', async (t) => {
  const adm=await adminLogin(t,{v10:true,v102:true,v103:true});
  const r=await adm.evaluate(()=>{const S=window.__sm,sh=['Découpe','AMS','Glaçage','ABL','ZUND'];
    const f=S.fit([{t:3e9,g:7810,m:548,N:10,pres:7810*5.6e3,du:96.7*60e3,gs:{AMS:{g:1480,k:100}}},{t:2e9,g:2000,m:140,N:4,pres:2000*7e3,du:80*60e3,gs:{}},{t:1e9,g:50,m:5,N:1,pres:1e5,du:1e5,gs:{}}]);
    S.set(null);const d=S.data(sh);
    return {f,G:d.G,d10:S.dur(sh,10)/60e3,d4:S.dur(sh,4)/60e3,n75:S.need(sh,75*60e3),n60:S.need(sh,60*60e3),dp:[S.dp(548,10),S.dp(20,10)]}});
  assert.equal(r.f.n,2,'inventaire < 100 Galia ignoré');assert.ok(Math.abs(r.f.v-(3*5.6+2*7)/5)<1e-9,'poids 3 / 2');assert.equal(r.f.gm.AMS,14.8);assert.ok(r.f.prec>=0);
  assert.ok(r.G>7000&&r.G<8800,'≈ 7 800 Galia : '+r.G);assert.equal(r.dp[0],.78);assert.ok(Math.abs(r.dp[1]-.29)<1e-9);
  assert.ok(r.d10>80&&r.d10<110,'10 opérateurs ≈ 1 h 34 : '+r.d10);assert.ok(r.d4>200,'4 opérateurs > 3 h 20');
  assert.ok(r.n75>=12&&r.n75<=14,'75 min → 13 : '+r.n75);assert.ok(r.n60>r.n75);
  await adm.evaluate(()=>window.__ck.page('simu'));
  await adm.evaluate(()=>{const d=document.getElementById('a-simu');d.open=true;d.dispatchEvent(new Event('toggle'))});
  await adm.waitForFunction(()=>/Durée/.test((document.getElementById('sm-out')||{}).textContent||''),null,{timeout:20000});
  await adm.click('#sm-np');assert.equal(await adm.textContent('#sm-n'),'11');
  await adm.click('#sm-mode [data-m="d"]');
  await adm.waitForFunction(()=>/Il faut\s+\d+ opérateurs?/.test(document.getElementById('sm-out').textContent),null,{timeout:10000});
  assert.match(await adm.textContent('#a-simu'),/Durée selon le nombre d'opérateurs[\s\S]*🧠/);
  if(process.env.SHOT){await adm.setViewportSize({width:400,height:900});await adm.locator('#a-simu').screenshot({path:process.env.SHOT+'/sim_d.png'});await adm.click('#sm-mode [data-m="n"]');await adm.locator('#a-simu').screenshot({path:process.env.SHOT+'/sim_n.png'});await adm.click('#sm-mode [data-m="d"]')}
  assert.match(await adm.textContent('#a-simu'),/Répartition conseillée : Découpe \d+/);
});
