// v6.15 : score de l'opérateur à la fin de chaque module (rythme s/Galia, niveau, évolution).
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count,typeScan}=require('./harness');
async function go(t,lang){const a=await openApp({lang});t.after(()=>a.browser.close());const p=a.page;
  await p.evaluate(()=>localStorage.setItem('inv_rythme',JSON.stringify({})));
  await startInventory(p,{shop:'Glaçage',rack:'GB',demi:'GB1'});return p}
test('fin de module → carte « Votre rythme », niveau, évolution vs dernier inventaire ; caméra = carte masquée', async (t) => {
  const p=await go(t);const who=await p.evaluate(()=>String(__on.S().sess.nm||__on.S().sess.op||'?').trim().toLowerCase());
  await p.evaluate(w=>localStorage.setItem('inv_rythme',JSON.stringify({[w]:{cur:{inv:'ANCIEN',s:99}}})),who);
  await count(p,2);await typeScan(p,'S400615001');await typeScan(p,'S400615002');await p.click('#b-end');
  await p.waitForSelector('#score:not(.hide)');
  assert.match(await p.textContent('#score-t'),/^⏱ Votre rythme : \d+,\d s \/ Galia$/);
  const b=await p.textContent('#score-b');
  assert.match(b,/Module GB1-B0\d : 2 Galia · \d+,\d s \/ Galia/);assert.match(b,/⭐ Expert · bravo !/);assert.match(b,/▼ \d+,\d s plus rapide que le dernier inventaire/);
  const H=await p.evaluate(()=>JSON.parse(localStorage.getItem('inv_rythme')));assert.equal(Object.values(H)[0].prev.s,99);
  if(process.env.SHOT)await p.locator('#score').screenshot({path:process.env.SHOT+'/score.png'});
  await count(p,1);await p.click('#b-cam');await p.waitForSelector('#score.hide',{state:'attached'});
});
test('niveau « À former » et textes en arabe', async (t) => {
  const p=await go(t,'ar');await count(p,1);
  await p.evaluate(()=>{const m=__on.S().sess.mods[__on.S().sess.cur];m.ts=Date.now()-20000});
  await typeScan(p,'S400615003');await p.click('#b-end');await p.waitForSelector('#score:not(.hide)');
  await p.waitForTimeout(300);
  assert.match(await p.textContent('#score-t'),/الريتم ديالك : \d+,\d ث \/ Galia/);
  assert.match(await p.textContent('#score-b'),/خاصك تكوين · باقي \d+,\d ث باش تولي ✅ متمكّن/);/* v8.15 : niveaux en arabe */
  if(process.env.SHOT)await p.locator('#score').screenshot({path:process.env.SHOT+'/score_ar.png'});
});
