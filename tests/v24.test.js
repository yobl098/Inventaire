const {test,after}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,typeScan,closeInventory,downloadXlsx}=require('./harness');
const open=[];after(async()=>{for(const b of open)await b.close()});
async function app(o){const a=await openApp(o);open.push(a.browser);return a}

test('durée moyenne par Galia en X.XX s', async () => {
  const {page} = await app();
  await startInventory(page,{rack:'C01',shop:'Glaçage'});
  await typeScan(page,'S400111111'); await typeScan(page,'S400111112');
  await closeInventory(page,2);
  assert.match(await page.textContent('#rtab'), /Durée moyenne par Galia\s*\d+\.\d{2} s/);
  const x = await downloadXlsx(page);
  const row = x.Rapport.find(r=>r[0]==='Durée moyenne par Galia (s)');
  assert.ok(row,'ligne Excel absente'); assert.equal(typeof row[1],'number');
});
test('0 Galia : durée moyenne = —', async () => {
  const {page,errors} = await app();
  await startInventory(page,{rack:'C01',shop:'Glaçage'});
  await closeInventory(page,0);
  assert.match(await page.textContent('#rtab'), /Durée moyenne par Galia\s*—/);
  assert.deepEqual(errors,[]);
});
