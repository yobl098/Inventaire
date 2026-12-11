// v9.6 : mémoire du téléphone incomplète ou abîmée → l'app démarre quand même (bilan de stabilité du 11/12/2026)
const test=require('node:test');const assert=require('node:assert');const {openApp}=require('./harness');
const bad=[{},{sess:{shop:'ZUND',mods:[{id:'ZZ-Z01',st:'todo'}],cur:0}},{scans:null,dup:'x'},{scans:[null,{g:'400123456',e:'ZZ-Z01'}],sess:{shop:'ZUND'}},{scans:[],sess:'abc'},{scans:[],sess:{shop:'ZUND',mods:'x'}},[],null,'texte'];
test('mémoire incomplète : pas de plantage au démarrage, scans valides gardés',async()=>{
  for(const st of bad){
    const {page,browser,errors}=await openApp({storage:st});try{
    await page.reload();await page.waitForTimeout(600);
    assert.deepEqual(errors,[],'aucune erreur pour '+JSON.stringify(st));
    assert.ok((await page.evaluate(()=>document.body.innerText.trim().length))>20,'écran affiché');
    const r=await page.evaluate(()=>{const S=window.__S();return {n:S.scans.length,ok:Array.isArray(S.scans),sess:S.sess}});
    assert.ok(r.ok);if(st&&st.scans&&st.scans[1])assert.equal(r.n,1,'le scan valide est gardé');
    if(st&&typeof st.sess==='string')assert.equal(r.sess,null,'session abîmée abandonnée');
    }finally{await browser.close()}
  }
});
