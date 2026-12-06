// v6.5 : toucher un opérateur dans le Suivi live affiche ses modules (avec Libérer).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const end=p=>p.click('#b-end'); // clic direct (la page défile pendant le clic de Playwright)
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
// v7.25 : lignes opérateurs en div (plus de tableau)
test('opérateur touché → panneau de ses modules, Libérer depuis le panneau, Fermer', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Oussama'),b=await operator(t,h,'Tarik');
  await a.click('#pick-plan [data-m="ZZ-Z01"]');await count(a,1);await typeScan(a,'S400650001');await nG(a,1);await end(a);await a.waitForSelector('#pick:not(.hide)');
  await a.click('#pick-plan [data-m="ZZ-Z02"]');await count(a,1);await typeScan(a,'S400650002');await nG(a,2);await end(a);await a.waitForSelector('#pick:not(.hide)');
  await b.click('#pick-plan [data-m="ZZ-Z03"]');await count(b,1);await typeScan(b,'S400650003');await nG(b,1);await end(b);await b.waitForSelector('#pick:not(.hide)');
  await adm.waitForFunction(()=>document.querySelectorAll('#a-ops [data-opr]').length===2&&/ZZ-Z03/.test(document.getElementById('a-mlist').textContent));
  const op=await adm.getAttribute('#a-ops [data-opr]:has-text("Oussama")','data-opr');
  await adm.click(`#a-ops tr[data-opr="${op}"]`);
  await adm.waitForSelector('#a-opan');
  const ids=await adm.$$eval('#a-opan [data-rel]',e=>e.map(x=>x.dataset.rel));
  assert.deepEqual(ids,['ZZ-Z02','ZZ-Z01'],'v7.25 : le plus récent en premier');
  assert.match(await adm.textContent('#a-opan'),/Modules de .*Oussama.* · 2/);
  if(process.env.SHOT)await adm.screenshot({path:process.env.SHOT+'/opan.png',fullPage:true});
  adm.once('dialog',d=>d.accept());await adm.click('#a-opan [data-rel="ZZ-Z02"]');
  await adm.waitForFunction(()=>{const p=document.getElementById('a-opan');return p&&p.querySelectorAll('[data-rel]').length===1});
  await adm.click('#a-opan [data-opx]');await adm.waitForFunction(()=>!document.getElementById('a-opan'));
});
