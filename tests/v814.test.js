// v8.14 · 🧮 mode Auto du simulateur : inventaires généraux découpés par stock, historique relu tout seul à l'ouverture, source affichée par stock.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('Auto : inventaire général découpé par stock + source affichée',{skip:'v10.5 : ancien simulateur remplacé (voir v105.test.js)'}, async (t) => {
  const adm=await adminLogin(t);
  // 1) ouverture : l'historique est relu tout seul (une fois par session)
  await adm.evaluate(()=>{document.getElementById('a-simu').open=true});
  await adm.waitForFunction(()=>document.getElementById('a-hres').textContent.length>0);await adm.waitForFunction(()=>!document.getElementById('su-hl'));
  await adm.evaluate(()=>{document.getElementById('a-simu').open=false});
  // 2) historique gardé sur l'appareil : 1 inventaire général Découpe + AMS, 1 AMS seul, 1 ouvert
  const res=await adm.evaluate(async()=>{
    const now=Date.now(),D=864e5,mk=(ids,t0,n)=>ids.map((id,i)=>({id,st:'ok',n,nm:'Ali',op:'User 1',t0:t0+i*60e3,t1:t0+i*60e3+n*5000}));
    const dec=window.__simuMods('Découpe').slice(0,10),ams=window.__simuMods('AMS').slice(0,8);
    const invl={d:{G1:{open:false,shops:['Découpe','AMS'],ct:now-D},A1:{open:false,shops:['AMS'],ct:now-2*D},O1:{open:true,shops:['Glaçage'],ct:now}}};
    await window.__kv.set('invl',invl);
    localStorage.setItem('inv_hc',JSON.stringify({G1:{c:'1',m:[...mk(dec,now-D,20),...mk(ams,now-D+3600e3,30)]},A1:{c:'1',m:mk(ams,now-2*D,30)}}));
    await window.__simu.load();return {dec:window.__simu.auto('Découpe',45),ams:window.__simu.auto('AMS',45),gl:window.__simu.auto('Glaçage',45)}});
  assert.equal(res.dec.n,1,'Découpe : l\'inventaire général compte');assert.equal(res.ams.n,2,'AMS : général + seul');assert.equal(res.gl.n,0,'ouvert = ignoré');
  assert.equal(res.dec.g,Math.round(379*20),'20 Galia / module × 379');
  await adm.evaluate(()=>{document.getElementById('a-simu').open=true});
  await adm.waitForFunction(()=>/🤖 1 inv\./.test(document.getElementById('su-par').textContent));
  const txt=await adm.textContent('#su-par');assert.ok(/🤖 2 inv\./.test(txt));assert.ok(/⚠️ défaut/.test(txt));
  if(process.env.SHOT)await adm.locator('#su-par').screenshot({path:process.env.SHOT+'/v814_su.png'});
});
