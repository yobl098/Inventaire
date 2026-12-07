// v8.6 : ① 🔁 « Comme hier » (dernière répartition publiée en 1 touche) ; ② ⏏ clôture auto d'un inventaire ouvert sans scan depuis 1 h ;
// ③ ⏱ durée proposée par le simulateur (« 🆕 Préparer » remplit la Durée).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,adminLogin,publish}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);

test('🔁 Comme hier + ⏱ durée du simulateur', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  assert.ok(await adm.isHidden('#a-hier'),'rien à reprendre au début');
  // ③ simulateur → Durée (105 min = 100 min arrondi au 1/4 h)
  await adm.evaluate(()=>{window.__suBest={res:{L:[{s:'ABL',k:1,d:100*60e3}]}};const b=document.createElement('button');b.dataset.prep='ABL';b.id='tprep';document.getElementById('su-prop').appendChild(b)});
  await adm.click('#a-mode [data-v="libre"]');await adm.evaluate(()=>document.getElementById('tprep').click());
  assert.equal(await adm.inputValue('#a-dur'),'105');assert.ok(await adm.isVisible('#a-dur'),'mode Durée');
  await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  await adm.selectOption('#a-dur','90');await publish(adm);
  await adm.click('#a-new');
  await adm.waitForSelector('#a-hier:not(.hide)');
  assert.match(await adm.textContent('#a-hier'),/Comme hier : (ZUND|ABL\+ZUND|ZUND\+ABL) · Libre · 1 h 30/);
  if(process.env.SHOT)await adm.locator('#a-prepc').screenshot({path:process.env.SHOT+'/v86_hier.png'});
  await adm.evaluate(()=>{window.__objm('h');document.getElementById('a-dur').value=''});
  await adm.click('#a-hier');
  const r=await adm.evaluate(()=>({n:__on.S().adm.rows.length,m:__on.S().adm.mode,d:document.getElementById('a-dur').value,dv:!document.getElementById('a-objd').classList.contains('hide')}));
  assert.deepEqual(r,{n:1,m:'libre',d:'90',dv:true});
  assert.ok(await adm.isHidden('#a-hier'),'caché une fois repris');
});

test('⏏ clôture auto après 1 h sans scan', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  const r=await adm.evaluate(async()=>{const {F,db}=__on.fx(),now=Date.now(),mk=async(id,ct,s)=>{await F.setDoc(F.doc(db,'inv',id),{no:id.slice(0,16),dt:'07/12/2026',mode:'libre',mods:['ZZ-Z01'],ops:{},shops:['ZUND'],open:true,ct});await F.setDoc(F.doc(db,'inv',id,'p','s'),{s,k:''})};
    await mk('INV-AUTO-OLD-abcdefabcdef',now-2*3600e3,{});
    await mk('INV-AUTO-ACT-abcdefabcdef',now-2*3600e3,{'ZZ-Z01':{u:'x',s:'e',a:now-10*60e3}});
    await mk('INV-AUTO-NEW-abcdefabcdef',now-20*60e3,{});
    await __openList(1);for(let i=0;i<50&&!/automatiquement/.test(document.getElementById('a-err').textContent);i++)await new Promise(z=>setTimeout(z,200));
    const o=async id=>(await F.getDoc(F.doc(db,'inv',id))).data().open;
    return {old:await o('INV-AUTO-OLD-abcdefabcdef'),act:await o('INV-AUTO-ACT-abcdefabcdef'),nw:await o('INV-AUTO-NEW-abcdefabcdef'),msg:document.getElementById('a-err').textContent}});
  assert.deepEqual([r.old,r.act,r.nw],[false,true,true],JSON.stringify(r));
  assert.match(r.msg,/1 h sans scan/);
});
