// v7.17 : refus de la base arrivé juste après les 800 ms, avant que le scan soit enregistré (cas Mohcine, AMS INV-20261205-0J2) ; version du journal non traduite.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openApp,startInventory,count}=require('./harness');
test('refus tardif avant l\'enregistrement du scan : traité dès que le scan arrive', async (t) => {
  const a=await openApp({});t.after(()=>a.browser.close());const p=a.page;
  await startInventory(p,{shop:'Glaçage',rack:'GB',demi:'GB1',mod:'GB1-B01'});await count(p,2);
  // hors ligne : onRefused ne trouve pas le Galia de l'autre (libéré) → le scan est renvoyé une fois (sc.rw = 1)
  const got=await p.evaluate(async()=>{const S=__on.S();S.sess.on={id:'x'};
    __pf('400777001',{code:'permission-denied'});await new Promise(r=>setTimeout(r,300));
    const sc={g:'400777001',e:'GB1-B01'};S.scans.push(sc);await new Promise(r=>setTimeout(r,700));
    const sc2={g:'400777002',e:'GB1-B01'};S.scans.push(sc2);__pf('400777002',{code:'unavailable'});await new Promise(r=>setTimeout(r,300));
    S.sess.on=null;return [sc.rw||0,sc2.rw||0]});
  assert.deepEqual(got,[1,0]);
});
test('journal : version sans traduction (arabe)', async (t) => {
  const a=await openApp({lang:'ar'});t.after(()=>a.browser.close());
  assert.match(await a.page.evaluate(()=>verTxt()),/^v\d+\.\d+ · \d\d\/\d\d\/\d{4}$/);
});
