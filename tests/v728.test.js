// v7.28 : frise de l'écran TV d'un inventaire terminé : du départ à l'arrivée (et non plus jusqu'à « maintenant »).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,adminLogin}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('📺 frise d\'un inventaire terminé : du départ à l\'arrivée, pas jusqu\'à maintenant', async (t) => {
  const adm=await adminLogin(t);
  const r=await adm.evaluate(()=>{const n=Date.now(),h=3600e3,s=window.__tvFrise({start:n-21*h,end:n-20*h,k:'closed'},null,n),d=document.createElement('div');d.innerHTML=s;
    return {w:d.querySelector('.fd').style.width,fin:[...d.querySelectorAll('.fp')].map(e=>e.style.left)}});
  assert.equal(parseFloat(r.w),100);assert.deepEqual(r.fin.map(parseFloat),[0,100]);
});
