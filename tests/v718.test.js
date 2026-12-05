// v7.18 : noms fusionnes dans l'historique (Laazizi = Rachid, Ayoub ayoub = Selouk, El aroui Abdelhafid = Abdelhafid).
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp}=require('./harness');
test('KPI : les 2 noms d\'une même personne sont cumulés sur une seule ligne', async (t) => {
  const {browser,page}=await openApp({admin:true});t.after(()=>browser.close());
  const T=Date.UTC(2026,11,1,8),mk=(day,mods)=>({d:{id:'INV-'+day,no:'INV-202612'+day+'-T'+day,shops:['AMS'],mods:mods.map(m=>m.id),open:false,mode:'libre'},
    M:mods.map((m,i)=>({id:m.id,op:m.op,nm:m.op,st:'ok',n:m.n,pre:m.n,t0:T+day*864e5+i*1000,t1:T+day*864e5+i*1000+m.s*1000*m.n}))});
  const D=[mk(1,[{id:'AA1-A01',op:'Laazizi',n:60,s:4},{id:'AA1-A02',op:'Selouk',n:60,s:6},{id:'AA1-A03',op:'Abdelhafid',n:60,s:3}]),
           mk(2,[{id:'AA1-A01',op:'RACHID',n:60,s:4},{id:'AA1-A02',op:'Ayoub ayoub',n:60,s:6},{id:'AA1-A03',op:'El aroui  Abdelhafid',n:60,s:3},{id:'AA1-A04',op:'Youssef',n:60,s:5}]),mk(3,[{id:'AA1-A04',op:'YOUSSEF DOURRACHAD',n:120,s:5}])];
  await page.evaluate(D=>{document.querySelectorAll('section').forEach(s=>s.classList.add('hide'));document.getElementById('v-admin').classList.remove('hide');document.getElementById('a-hist').classList.remove('hide');__hist(D,'Rachid')},D);
  const rows=await page.$$eval('#a-hres tr[data-hop]',r=>r.map(x=>x.textContent.replace(/\s+/g,' ')));
  assert.equal(rows.length,4,rows.join(' | '));
  assert.match(rows[0],/Abdelhafid\s*3,0/);assert.match(rows[0],/120\s*2 inv/);
  assert.match(rows[1],/Rachid\s*4,0/);assert.match(rows[1],/2 inv/);
  assert.ok(rows.some(r=>/Youssef Dourrachad\s*5,0.*2 inv/.test(r)),rows.join(' | '));
  assert.match(rows[3],/Selouk\s*6,0/);assert.match(rows[3],/2 inv/);
  const tx=await page.textContent('#a-hres');assert.doesNotMatch(tx,/Laazizi|Ayoub|El aroui|Youssef\s*5/i);
  // temps par phase : meme fusion
  const ph=await page.evaluate(()=>phaseOps([{nm:'Laazizi',ev:[]},{nm:'Rachid',ev:[]},{nm:'ayoub AYOUB',ev:[]}]).R.map(x=>x.nm));
  assert.ok(!ph.some(n=>/Laazizi|Ayoub/i.test(n)),ph.join(','));
});
