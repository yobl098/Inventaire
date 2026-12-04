// v6.17 : classement en direct dans la carte « Votre rythme » (place dans l'équipe, 1er / 2e).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
async function mod(p,id,G,wait){await p.click(`#pick-plan [data-m="${id}"]`);await count(p,G.length);await p.waitForTimeout(wait);
  for(const g of G)await typeScan(p,g);await nG(p,G.length);await p.click('#b-end');await p.waitForSelector('#score:not(.hide)')}
test('classement en direct : rapide 1er, lent 2e', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Said');
  await mod(a,'ZZ-Z01',['S400617001','S400617002'],200);
  assert.equal(await a.textContent('#score-r'),'','seul dans l\'équipe : pas de classement');
  const b=await operator(t,h,'Omar');
  await mod(b,'ZZ-Z02',['S400617011','S400617012'],3500);
  await b.waitForFunction(()=>/Vous êtes 2e sur 2/.test(document.getElementById('score-r').textContent),null,{timeout:15000});
  assert.match(await b.textContent('#score-r'),/1er : Said · \d+,\d s \/ Galia/);
  if(process.env.SHOT)await b.locator('#score').screenshot({path:process.env.SHOT+'/rank_op.png'});
  // Said, carte toujours ouverte : mis à jour en direct → 1er sur 2
  await a.waitForFunction(()=>/🥇 Vous êtes 1er sur 2 !/.test(document.getElementById('score-r').textContent),null,{timeout:15000});
  assert.match(await a.textContent('#score-r'),/2e : Omar/);
});
