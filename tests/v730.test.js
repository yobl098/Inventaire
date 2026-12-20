// v7.30 : 🧮 simulateur, ⚙️ réglages par shopstock : 🤖 Auto (historique gardé sur le téléphone) ou ✏️ Personnalisé
// (total de Galia du stock → Galia / module déduit, s / Galia, % écart libérer + relire, % recomptage contrôle), 📍 s / module, 🛡️ marge Firebase.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const txt=(p,sel,re,ms=20000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});

test('calcul détaillé : Galia, modules, contrôle, écarts, écritures', async (t) => {
  const adm=await adminLogin(t);
  const r=await adm.evaluate(()=>{const S=window.__simu,t0=Date.UTC(2026,11,6,13);S.setA({});
    const P={'Découpe':{g:6400,s:7,e:5,q:10},'ZUND':{g:105,s:7,e:0,q:0}},o={sh:['Découpe','ZUND'],k:{'Découpe':10,'ZUND':1},P,tm:30,mg:80,t0};
    const c=S.calc(o),z=S.calc({...o,sh:['ZUND']});
    const a=S.auto('AMS',30);S.setA({'AMS':{gm:16.6,r:9,e:4,n:2}});const b=S.auto('AMS',30);
    return {G:c.G,D:c.L[0].d,gm:c.L[0].gm,zw:z.w,zd:z.D,mg:c.mg,a,b}});
  assert.equal(r.G,6505);assert.ok(Math.abs(r.gm-6400/424)<1e-9,'Galia / module = total ÷ 424 (v10.9 : 424 modules)');
  assert.ok(Math.abs(r.D-43*(6400/424*7+30)*1.15*1000)<1,'⌈424 ÷ 10⌉ modules × (Galia × 7 s + 30 s) × (1 + 5 % + 10 %)');
  assert.equal(r.zd,7*(15*7+30)*1000,'ZUND : 1 opérateur, 7 modules, sans contrôle ni écart');
  assert.equal(r.zw,Math.round(105*1.2+7*5),'1,2 écriture / Galia + 5 / module');assert.equal(r.mg,.8);
  assert.deepEqual(r.a,{g:112*27,s:6,e:5,q:10,n:0},'sans historique : capacité max, 6 s, 5 %, 10 % (calage v8.0)');
  assert.deepEqual(r.b,{g:Math.round(112*16.6),s:Math.round((9-30/16.6)*2)/2,e:4,q:10,n:2},'avec historique : Galia mesurés, rythme sans le temps des modules');
});

test('écran : Auto grisé, Personnalisé, total Galia → par module, orange, Revenir à Auto, capacité max',{skip:'v10.5 : ancien simulateur remplacé (voir v105.test.js)'}, async (t) => {
  const adm=await adminLogin(t);await adm.evaluate(()=>{window.__allOpen=false});
  await adm.click('#a-simu>summary');await txt(adm,'#su-tot',/Total 11.469 Galia/);
  assert.ok(await adm.evaluate(()=>document.querySelector('#su-mode [data-m="auto"]').classList.contains('on')));
  assert.equal(await adm.isDisabled('#su-par [data-s="Découpe"][data-f="g"]'),true,'Auto : cases grisées');
  await txt(adm,'#su-par',/÷ 379 mod\. =18 \/ mod\./);
  await adm.click('#su-mode [data-m="perso"]');assert.equal(await adm.isDisabled('#su-par [data-s="Découpe"][data-f="g"]'),false);
  await adm.fill('#su-par [data-s="Découpe"][data-f="g"]','6400');await adm.dispatchEvent('#su-par [data-s="Découpe"][data-f="g"]','change');
  await txt(adm,'#su-par',/÷ 379 mod\. =16,9 \/ mod\.[\s\S]*auto 6.822/);await txt(adm,'#su-tot',/Total 11.047 Galia/);
  assert.ok(await adm.evaluate(()=>document.querySelector('#su-par [data-s="Découpe"][data-f="g"]').classList.contains('ch')),'case changée en orange');
  await adm.fill('#su-par [data-s="AMS"][data-f="s"]','8');await adm.dispatchEvent('#su-par [data-s="AMS"][data-f="s"]','change');
  await adm.fill('#su-mg','70');await adm.dispatchEvent('#su-mg','change');await txt(adm,'#su-res',/marge de 70 %|Lectures/);
  assert.equal(await adm.evaluate(()=>JSON.parse(localStorage.getItem('inv_simu')).P['Découpe'].g),6400,'gardé sur le téléphone');
  if(process.env.SHOT)await adm.locator('#a-simu').screenshot({path:process.env.SHOT+'/v730_simu.png'});
  await adm.click('#su-auto');await txt(adm,'#su-tot',/Total 11.469 Galia/);assert.equal(await adm.isDisabled('#su-par [data-s="AMS"][data-f="s"]'),true);
  await adm.click('#su-sh [data-s="Découpe"]');await adm.click('#su-max');
  assert.ok(await adm.evaluate(()=>document.querySelector('#su-mode [data-m="perso"]').classList.contains('on')));await txt(adm,'#su-tot',/Total 4.647 Galia/);
});
