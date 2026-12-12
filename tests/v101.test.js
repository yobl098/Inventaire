// v10.1 : critère « ⚡ trop vite » retiré du choix des modules à contrôler (Younes, 12/12/2026).
// Un module compté très vite n'est plus pris avant le tirage au hasard ; écart, dérogation, refait restent en tête.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const src=h.match(/function qcPickMods\([\s\S]*?\n  L\.sort[^\n]*\}/)[0];

test('choix des modules : plus de « trop vite », raisons à risque d\'abord puis tirage', () => {
  assert.doesNotMatch(src.replace(/\/\*[\s\S]*?\*\//g,''),/fast|med\*|modAct/);
  const V=[{id:'M1',n:40},{id:'M2',n:40,st:'ecart'},{id:'M3',n:40},{id:'M4',n:40,rf:1},{id:'M5',n:40,ea:1},{id:'M6',n:40}];
  const pick=new Function('V','INVD','S','qcStk','qcHash','qcNb','modAct',src+';return qcPickMods');
  const f=pick(V,null,{},()=>V,t=>[...t].reduce((a,c)=>a+c.charCodeAt(0),0)%100,(p,n)=>n,
    x=>x.id==='M3'?1000:60000);/* M3 « très rapide » avant la v10.1 */
  const L=f('ZUND',100,{no:'INV-T',dgl:{M6:1}});
  assert.deepEqual(L.slice(0,4).map(x=>[x.id,x.r]),[['M5','ea'],['M2','ec'],['M6','dg'],['M4','xd']]);
  assert.deepEqual(L.slice(4).map(x=>x.r),['rnd','rnd'],'M1 et M3 au tirage, M3 sans priorité');
});

test('pastille v10.1 et cache sw', () => {
  assert.match(h,/id="ver">v10\.1 · /);
  assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v10\.1/);
});
