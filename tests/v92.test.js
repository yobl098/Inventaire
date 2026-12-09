// v9.2 · frise de l'écran TV refaite (thème A) : barre + cartes Départ / Target / Arrivée, sans « Maintenant », pas de texte sur la barre, badge retard / avance
const {test}=require('node:test'),assert=require('node:assert/strict');const {openApp}=require('./harness');
const SHOT=process.env.SHOT;
test('frise TV : cartes dans le bon ordre, badge, aucun texte sur la barre, cartes qui ne se chevauchent pas', async (t) => {
  const a=await openApp({});t.after(()=>a.browser.close());const p=a.page;await p.setViewportSize({width:1280,height:720});
  const r=await p.evaluate(()=>{const H=(h,m)=>new Date(2026,11,8,h,m).getTime(),C=[[{start:H(21,0),k:'run',obj:H(21,30)},{fin:H(21,55)},H(21,25)],[{start:H(21,0),k:'closed',end:H(21,38),obj:H(21,40)},null,H(21,50)],[{start:H(21,0),k:'run'},{fin:H(21,40)},H(21,10)]];
    document.body.innerHTML='<div id="w" style="background:#0b0d11;color:#fff;padding:20px"></div>';const w=document.getElementById('w');
    return C.map(c=>{const d=document.createElement('div');d.innerHTML=window.__tvFrise(...c);w.appendChild(d);const cs=[...d.querySelectorAll('.fc')],R=cs.map(e=>e.getBoundingClientRect());
      return {lab:cs.map(e=>e.querySelector('small').textContent.trim()),t:cs.map(e=>e.querySelector('b').textContent),sub:cs.map(e=>(e.querySelector('i')||{}).textContent||''),bd:(d.querySelector('.fs')||{}).textContent||'',
        bar:d.querySelector('.fb').textContent.trim(),ov:R.some((x,i)=>i&&x.left<R[i-1].right-1),now:d.textContent.includes('Maintenant')}})});
  if(SHOT)await p.screenshot({path:`${SHOT}/v92_frise.png`,fullPage:true});
  assert.deepEqual(r[0].lab,['🚀 Départ','🎯 Target','⏳ Arrivée prévue']);assert.deepEqual(r[0].t,['21:00','21:30','21:55']);assert.deepEqual(r[0].sub,['il y a 25 min','dans 5 min','+25 min']);assert.match(r[0].bd,/25 min de retard/);
  assert.deepEqual(r[1].lab,['🚀 Départ','🏁 Arrivée','🎯 Target']);assert.equal(r[1].sub[1],'durée 38 min');assert.match(r[1].bd,/2 min d'avance/);
  assert.deepEqual(r[2].lab,['🚀 Départ','⏳ Arrivée prévue'],'sans target : 2 cartes');assert.equal(r[2].bd,'');
  for(const x of r){assert.equal(x.bar,'','aucun texte sur la barre');assert.equal(x.ov,false,'cartes sans chevauchement');assert.equal(x.now,false,'pas de « Maintenant »')}
});
