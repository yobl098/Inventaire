// v4.9 : classement de l'équipe (image PNG à partager), AMS en ordre décroissant.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const fs=require('fs');
const {count,typeScan,downloadTo}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('classement : bouton à la fin, image avec tous les opérateurs, partage', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');
  for(const z of ['Z01','Z02','Z03'])await adm.click(`#a-plan [data-m="ZZ-${z}"]`);await adm.click('#a-add');await publish(adm);
  assert.equal(await adm.isVisible('#a-rank'),false,'pas de classement avant la fin');
  const h=await linkOf(adm,'Libre (tous)'),a=await operator(t,h,'Tarik'),b=await operator(t,h,'Omar');let k=0;
  const mod=async(p,m,n)=>{await p.click(`#pick-plan [data-m="${m}"]`);await count(p,n);for(let i=0;i<n;i++)await typeScan(p,`S4009${String(k++).padStart(5,'0')}`);await p.waitForFunction(n=>document.getElementById('locn').textContent==String(n),n);await p.click('#b-end');await p.waitForSelector('#pick:not(.hide)')};
  await mod(a,'ZZ-Z01',2);await mod(b,'ZZ-Z02',1);await mod(a,'ZZ-Z03',2);
  await adm.waitForFunction(()=>/Terminé/.test(document.getElementById('a-badge').textContent));
  assert.ok(await adm.isVisible('#a-rank'));await adm.click('#a-rank');await adm.waitForSelector('#a-rankw:not(.hide)');
  if(process.env.SHOT){const u=await adm.evaluate(()=>document.getElementById('a-rimg').src);require('fs').writeFileSync(process.env.SHOT+'/rank.png',Buffer.from(u.split(',')[1],'base64'))}const sz=await adm.evaluate(()=>{const i=document.getElementById('a-rimg');return [i.naturalWidth,i.naturalHeight,i.src.slice(0,22)]});
  assert.equal(sz[0],800);assert.ok(sz[1]>800);assert.equal(sz[2],'data:image/png;base64,');
  const f=await downloadTo(adm,'#a-rshare','classement.png');assert.ok(fs.statSync(f).size>20000);
  const R=await adm.evaluate(async()=>{const r=await window.__st().rankData();return r.L.map(o=>[o.nm,o.n])});
  assert.deepEqual(R.map(x=>x[0]).sort(),['Omar','Tarik']);assert.equal(R.find(x=>x[0]==='Tarik')[1],4);
});
