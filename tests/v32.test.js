const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
const sel=async(p,pre='s')=>Promise.all(['rk','dr','md'].map(k=>p.inputValue(`#${pre}-${k}`)));
const selTxt=(p,id)=>p.$eval(id,s=>s.options[s.selectedIndex].textContent);

test('plan → listes : un module', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=Glaçage');
  await page.click('#plan [data-m="GC1-C02"]');
  assert.deepEqual(await sel(page),['GC','GC1','GC1-C02']);
});
test('plan → listes : un côté, puis un rack', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=Glaçage');
  await page.click('#plan [data-d="GC1"]'); assert.deepEqual(await sel(page),['GC','GC1','']);
  await page.click('#plan [data-d="GC2"]'); assert.deepEqual(await sel(page),['GC','','']);
});
test('plan → listes : plusieurs modules d\'un même côté', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=Glaçage');
  for(const m of ['GC1-C01','GC1-C02','GC1-C03','GC1-C04'])await page.click(`#plan [data-m="${m}"]`);
  assert.deepEqual(await sel(page),['GC','GC1','__plan']); assert.match(await selTxt(page,'#s-md'),/Sélection sur le plan \(4\)/);
});
test('plan → listes : plusieurs racks', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=Glaçage');
  await page.click('#plan [data-m="GB1-B01"]'); await page.click('#plan [data-m="GE2-E03"]');
  assert.equal(await page.inputValue('#s-rk'),'__plan'); assert.match(await selTxt(page,'#s-rk'),/Sélection sur le plan \(2\)/);
});
test('listes → plan puis plan → listes (aller-retour)', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=Glaçage');
  await page.selectOption('#s-rk','GD'); assert.equal(await page.locator('#plan .m.s').count(),10);
  await page.click('#plan [data-d="GD2"]'); assert.deepEqual(await sel(page),['GD','GD1','']);
  await page.selectOption('#s-md','GD1-D03'); assert.equal(await page.locator('#plan .m.s').count(),1);
});
test('admin : plan et listes synchronisés', async (t) => {
  const {page} = await app(t,{admin:true}); await page.click('#b-admin');
  await page.click('#a-shops >> text=AMS'); await page.click('#a-plan [data-d="AK2"]');
  assert.deepEqual(await sel(page,'a'),['AK','AK2','']);
  await page.click('#a-plan [data-m="AK2-K01"]'); assert.deepEqual(await sel(page,'a'),['AK','AK2','__plan']);
});
