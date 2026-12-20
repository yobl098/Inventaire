const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
const n=async(p,sel)=>p.locator(sel).count();

test('plan : cocher 2 modules non voisins → 2 modules, scan dans l\'ordre du plan', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=Glaçage');
  await page.click('#plan [data-m="GB1-B04"]'); await page.click('#plan [data-m="GB1-B02"]');
  assert.match(await page.textContent('#i-scope'),/2 modules/);
  assert.equal(await n(page,'#plan .m.s'),2);
  await page.click('#b-start');
  assert.equal(await page.textContent('#locv'),'GB1-B02'); assert.match(await page.textContent('#s-prog'),/1\s*\/\s*2/);
});
test('plan : toucher un rack coche tout le rack, retoucher le retire ; toucher un côté', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=Glaçage');
  await page.click('#plan [data-r="GB"]'); assert.match(await page.textContent('#i-scope'),/10 modules/);
  await page.click('#plan [data-r="GB"]'); assert.equal(await n(page,'#plan .m.s'),0);
  await page.click('#plan [data-d="GE2"]'); assert.match(await page.textContent('#i-scope'),/6 modules/);
});
test('listes déroulantes et plan synchronisés', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=Glaçage');
  assert.equal(await n(page,'#plan .m.s'),58);
  await page.selectOption('#s-rk','GB'); await page.selectOption('#s-dr','GB1');
  assert.equal(await n(page,'#plan .m.s'),5);
  await page.click('#plan [data-m="GB1-B05"]'); assert.match(await page.textContent('#i-scope'),/4 modules/);
});
test('AMS et Découpe : plans complets (112 et 424 modules, v10.9 : racks CN + CO1)', async (t) => {
  const {page} = await app(t);
  await page.click('#shops >> text=AMS'); assert.equal(await n(page,'#plan .m'),112);
  await page.click('#shops >> text=Découpe'); assert.equal(await n(page,'#plan .m'),424);
});
test('zoom : ➕ agrandit les cases, ➖ les réduit', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=Découpe');
  const w=async()=>(await page.locator('#plan [data-m="CA1-A01"]').boundingBox()).width;
  const w0=await w(); await page.click('#pz-in'); const w1=await w(); await page.click('#pz-out'); await page.click('#pz-out'); const w2=await w();
  assert.ok(w1>w0 && w2<w0, `${w0} ${w1} ${w2}`);
});
test('admin : modules affectés en bleu et non cochables ; lien avec sélection libre', async (t) => {
  const {page} = await app(t,{admin:true}); await page.click('#b-admin');
  await page.fill('#a-op','Tarik'); await page.click('#a-shops >> text=Glaçage');
  await page.click('#a-plan [data-m="GB1-B01"]'); await page.click('#a-plan [data-m="GB1-B03"]'); await page.click('#a-add');
  assert.match(await page.textContent('#a-list'),/Tarik[\s\S]*2 modules/);
  await page.fill('#a-op','Achraf');
  assert.ok(await page.locator('#a-plan [data-m="GB1-B01"].a').count());
  await page.click('#a-plan [data-m="GB1-B01"]'); assert.match(await page.textContent('#a-err'),/déjà affecté.*Tarik/);
  const l = await page.getAttribute('#a-list [data-op="Tarik"]','data-link');
  const {page:op} = await app(t,{hash:l.slice(l.indexOf('#'))});
  assert.match(await op.textContent('#asg'),/2 modules/); await op.click('#b-start');
  assert.equal(await op.textContent('#locv'),'GB1-B01');
});
