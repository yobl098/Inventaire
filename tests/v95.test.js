// v9.5 : caméra du panneau de module (et des étiquettes) collée en haut de l'écran, en entier (avant : placée au milieu, coupée en bas sur l'iPhone)
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('caméra du panneau de module en haut de l\'écran, en entier', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const A=await openApp({emu:true,camera:true,hash:await linkOf(adm,'Libre (tous)')});t.after(()=>A.browser.close());const op=A.page;op.setDefaultTimeout(10000);
  await op.setViewportSize({width:390,height:664});
  await op.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));await op.fill('#op','Omar');await op.click('#b-start');
  await op.click('#pick-plan [data-m="ZZ-Z01"]');await op.waitForSelector('#pcf:not(.hide)');
  await op.evaluate(()=>{document.documentElement.style.overflowAnchor='none';document.body.style.overflowAnchor='none';scrollTo(0,0)});/* comme l'iPhone */
  await op.click('#cf-cam');await op.waitForSelector('#camw:not(.hide)');
  await op.waitForFunction(()=>{const r=document.getElementById('camw').getBoundingClientRect();return Math.abs(r.top-8)<24},null,{timeout:5000});
  await op.waitForTimeout(1500);
  const r=await op.evaluate(()=>{const r=document.getElementById('camw').getBoundingClientRect();return {top:r.top,bot:r.bottom,h:innerHeight}});
  assert.ok(Math.abs(r.top-8)<24,`caméra collée en haut (top ${r.top})`);assert.ok(r.bot<=r.h,`caméra entière (bas ${r.bot} / ${r.h})`);
  if(process.env.SHOT)await op.screenshot({path:process.env.SHOT+'/v95.png'});
});
