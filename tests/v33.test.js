const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
async function app(t,o){const a=await openApp(o);t.after(()=>a.browser.close());return a}
const y=async(p,s)=>(await p.locator(s).first().boundingBox()).y;
test('AMS : contour en L et côtés dans l\'ordre du schéma', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=AMS');
  assert.equal(await page.locator('#plan .m').count(),112);
  assert.equal(await page.locator('#plan .zone-l').count(),3);
  assert.ok(await y(page,'#plan [data-m="AD1-D01"]') < await y(page,'#plan [data-m="AD2-D01"]'),'AD1 au-dessus de AD2');
  assert.ok(await y(page,'#plan [data-m="AC2-C01"]') < await y(page,'#plan [data-m="AC1-C01"]'),'AC2 au-dessus de AC1');
  assert.ok(await y(page,'#plan [data-m="AG1-G01"]') < await y(page,'#plan [data-m="AG2-G01"]'),'AG1 au-dessus de AG2');
  assert.equal((await page.textContent('#plan [data-m="AL2-L01"]')).trim(),'L01','adresse courte');
  const x=async s=>(await page.locator(s).first().boundingBox()).x;
  assert.ok(Math.abs(await x('#plan [data-m="AL2-L01"]') - await x('#plan [data-m="AH2-H02"]'))<4,'L01 au-dessus de H02');
  assert.ok(await x('#plan [data-r="AL"]') > await x('#plan [data-r="AH"]')+10,'nom du rack AL décalé à droite');
  assert.ok(await y(page,'#plan [data-m="AL2-L01"]') < await y(page,'#plan [data-m="AH2-H01"]'),'zone du haut au-dessus');
});
test('signature et icône', async (t) => {
  const {page} = await app(t);
  assert.match(await page.textContent('#credit'),/Développé par B\. Younes en collaboration avec Claude Code/);
  const ic = await page.getAttribute('link[rel="apple-touch-icon"]','href');
  assert.match(ic,/^data:image\/png;base64,/); assert.ok(ic.length>3000);
  assert.ok(await page.locator('link[rel="icon"]').count());
});
test('Glaçage : contour, GA décalé d\'une case, ZZ grisé non sélectionnable', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=Glaçage');
  assert.equal(await page.locator('#plan .box').count(),1);
  assert.equal(await page.locator('#plan [data-m]').count(),58);
  assert.equal(await page.locator('#plan .m.x').count(),7);
  // v4.8 : A01 au niveau de B01, B01 une case sous F01, Z01 au niveau de F01 ; ordre ZZ, GF … GA ; noms en dessous
  // v4.9 : mêmes positions, numéros décroissants de haut en bas
  assert.ok(Math.abs(await y(page,'#plan [data-m="GA1-A04"]') - await y(page,'#plan [data-m="GB1-B05"]'))<3,'GA en haut au niveau de B (A04 = B05)');
  assert.ok(await y(page,'#plan [data-m="GB1-B05"]') > await y(page,'#plan [data-m="GF1-F06"]')+10,'GB une case sous GF');
  assert.ok(Math.abs(await y(page,'#plan [data-m="GF1-F01"]') - await y(page,'#plan [data-m="GB1-B01"]'))<3,'bas alignés (F01 = B01)');
  assert.ok(Math.abs(await y(page,'#plan .m.x >> text=Z07') - await y(page,'#plan [data-m="GF1-F06"]'))<3,'Z07 au niveau de F06');
  assert.ok(await y(page,'#plan [data-m="GF1-F06"]') < await y(page,'#plan [data-m="GF1-F01"]'),'F06 en haut, F01 en bas');
  const xx=async s=>(await page.locator(s).first().boundingBox()).x;
  assert.ok(await xx('#plan .m.x >> text=Z07') < await xx('#plan [data-m="GF1-F01"]'),'ZZ à gauche');
  assert.ok(await xx('#plan [data-m="GF1-F01"]') < await xx('#plan [data-m="GA1-A01"]'),'GF avant GA');
  assert.ok(await y(page,'#plan [data-r="GB"]') > await y(page,'#plan [data-m="GB1-B01"]'),'nom du rack en dessous');
  assert.ok(await y(page,'#plan [data-d="GB1"]') > await y(page,'#plan [data-m="GB1-B01"]'),'demi-rack en dessous');
  const avant=await page.locator('#plan .m.s').count(); await page.locator('#plan .m.x').first().click();
  assert.equal(await page.locator('#plan .m.s').count(),avant); assert.equal(await page.locator('#plan .m.x.s').count(),0);
});
test('Zund : ZZ sélectionnable, Glaçage grisé à gauche', async (t) => {
  const {page} = await app(t); await page.click('#shops >> text=ZUND');
  assert.equal(await page.locator('#plan [data-m]').count(),7);
  assert.equal(await page.locator('#plan .m.x').count(),58);
  const x=async s=>(await page.locator(s).first().boundingBox()).x;
  assert.ok(await x('#plan [data-m="ZZ-Z01"]') < await x('#plan .m.x'),'ZZ à gauche (v4.8)');
});
test('Découpe et ABL : contour', async (t) => {
  const {page} = await app(t);
  await page.click('#shops >> text=Découpe'); assert.equal(await page.locator('#plan .box').count(),1);
  await page.click('#shops >> text=ABL'); assert.equal(await page.locator('#plan .box').count(),1);
});
