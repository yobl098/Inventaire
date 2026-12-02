const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,typeScan,validateModule,downloadXlsx}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
async function assign(page,op,{shop,rack='',demi='',mod=''}){
  await page.fill('#a-op',op); await page.click(`#a-shops >> text=${shop}`);
  if(rack)await page.selectOption('#a-rk',rack); if(demi)await page.selectOption('#a-dr',demi); if(mod)await page.selectOption('#a-md',mod);
  await page.click('#a-add');
}
const linkOf=(page,op)=>page.getAttribute(`#a-list [data-op="${op}"]`,'data-link');

test('admin : affecter des périmètres à deux opérateurs, un lien chacun', async (t) => {
  const {page} = await app(t,{admin:true}); await page.click('#b-admin');
  await assign(page,'Tarik',{shop:'Découpe',rack:'CH',demi:'CH2'});
  await assign(page,'Achraf',{shop:'Glaçage',rack:'GB'});
  const txt = await page.textContent('#a-list');
  assert.match(txt,/Tarik[\s\S]*13 modules/); assert.match(txt,/Achraf[\s\S]*10 modules/);
  assert.match(await linkOf(page,'Tarik'),/#a=/);
});
test('admin : les modules déjà affectés à un autre sont exclus (v3.6), refus si tout est pris', async (t) => {
  const {page} = await app(t,{admin:true}); await page.click('#b-admin');
  await assign(page,'Tarik',{shop:'Glaçage',rack:'GB',demi:'GB1'});
  await assign(page,'Achraf',{shop:'Glaçage',rack:'GB'});
  assert.match(await page.textContent('#a-list'),/Achraf · 5 modules[\s\S]*GB2/);
  await assign(page,'Samir',{shop:'Glaçage',rack:'GB'});
  assert.match(await page.textContent('#a-err'),/déjà affectés/); assert.doesNotMatch(await page.textContent('#a-list'),/Samir/);
});
test("opérateur : le lien n'ouvre que ses modules", async (t) => {
  const {page:adm} = await app(t,{admin:true}); await adm.click('#b-admin');
  await assign(adm,'Tarik',{shop:'Découpe',rack:'CH',demi:'CH2'});
  const link = await linkOf(adm,'Tarik');
  const {page} = await app(t,{hash:link.slice(link.indexOf('#'))});
  assert.match(await page.textContent('#asg'),/Tarik[\s\S]*13 modules/);
  assert.equal(await page.isVisible('#scope'),false);
  await page.click('#b-start');
  assert.equal(await page.textContent('#locv'),'CH2-H01'); assert.match(await page.textContent('#s-prog'),/1\s*\/\s*13/);
  assert.equal(await page.evaluate(()=>location.hash),'');
});
test("opérateur : le n° d'inventaire figure dans le rapport et l'Excel", async (t) => {
  const {page:adm} = await app(t,{admin:true}); await adm.click('#b-admin');
  await assign(adm,'Tarik',{shop:'ABL'});
  const inv = await adm.textContent('#a-inv'); const link = await linkOf(adm,'Tarik');
  const {page,errors} = await app(t,{hash:link.slice(link.indexOf('#'))});
  await page.click('#b-start'); await typeScan(page,'S400111111'); await validateModule(page,1);
  const id = inv.match(/INV-[\w-]+/)[0];
  assert.match(await page.textContent('#rtab'),new RegExp(id));
  const x = await downloadXlsx(page); assert.ok(x.Rapport.some(r=>r[0]==='Inventaire n°'&&r[1]===id));
  assert.deepEqual(errors,[]);
});
