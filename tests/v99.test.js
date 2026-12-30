// v9.9 : incident du 12/12 (inventaire général) : ① la carte 🔎 Contrôle qualité reste visible quand le stock du contrôleur est validé (écran « Quel shopstock ? ») ; ② ⏭ secours de l'admin : valider sans les contrôles restants (raison obligatoire, « non contrôlé » dans l'admin et l'Excel)
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const txt=(p,sel,re,ms=15000)=>p.waitForFunction(([s,r])=>new RegExp(r).test((document.querySelector(s)||{}).textContent||''),[sel,re.source],{timeout:ms});
test('inventaire général ZUND + ABL : contrôle visible sur « Quel shopstock ? », puis ⏭ secours admin', async (t) => {
  await wipe();
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-shops >> text=ABL');await adm.click('#a-add');await publish(adm);
  const L=await linkOf(adm,'Libre (tous)'),said=await operator(t,L,'Said'),omar=await operator(t,L,'Omar');
  for(const p of [said,omar]){const b=p.locator('#pick-stk [data-stk="ZUND"]');if(await b.count())await b.click()}
  const G={};let k=0;
  const doMod=async(p,m)=>{const g='4009900'+String(++k).padStart(2,'0');G[m]=g;await p.click(`#pick-plan [data-m="${m}"]`);await count(p,1);await typeScan(p,'S'+g);await p.waitForFunction(m=>__on.S().scans.some(z=>z.e===m),m);await p.click('#b-end');await p.waitForSelector('#pick:not(.hide)')};
  for(const m of ['ZZ-Z01','ZZ-Z02','ZZ-Z03','ZZ-Z04'])await doMod(said,m);
  for(const m of ['ZZ-Z05','ZZ-Z06','ZZ-Z07'])await doMod(omar,m);
  await adm.waitForSelector('#a-stks [data-skv="ZUND"]',{timeout:20000});await adm.click('#a-stks [data-skv="ZUND"]');
  await adm.click('#a-stks [data-skq="ZUND"]');await adm.waitForSelector('#a-qc:not(.hide)');await adm.fill('#a-qcp','100');
  await adm.waitForSelector('#a-qcgo:not([disabled])');await adm.click('#a-qcgo');await txt(adm,'#a-qcr',/à faire/);
  // ① stock ZUND validé → écran « Quel shopstock ? » ; la carte 🔎 est visible, au-dessus des stocks
  await omar.waitForFunction(()=>__v136.elig().length===4&&(window.__qcl||[]).length===1,null,{timeout:20000});
  const v=await omar.evaluate(()=>{const q=document.getElementById('pick-qc'),st=document.getElementById('pick-stk');return {chs:document.getElementById('pick').classList.contains('chs'),vis:!!q.getClientRects().length,above:q.getBoundingClientRect().top<st.getBoundingClientRect().top,t:q.textContent}});
  assert.ok(v.chs,'écran « Quel shopstock ? »');assert.ok(v.vis,'carte 🔎 visible (bug du 12/12)');assert.ok(v.above,'au-dessus des stocks');assert.match(v.t,/1 module pour vous/);
  await omar.locator('#pick-qc').scrollIntoViewIfNeeded();if(process.env.SHOT)await omar.screenshot({path:process.env.SHOT+'/v99_op.png'});
  // le contrôleur fait 1 contrôle en touchant « Commencer »
  const first=v.t.match(/ZZ-Z0\d/)[0];await omar.click('#pick-qcok');await omar.waitForSelector('#pre:not(.hide)');
  await count(omar,1);const id=await omar.evaluate(()=>__on.S().sess.mods[__on.S().sess.cur].id);await typeScan(omar,'S'+G[id]);
  await omar.waitForFunction(m=>__on.S().scans.some(z=>z.q&&z.e===m),id);await omar.click('#b-end');await omar.waitForSelector('#pick:not(.hide)');
  assert.ok(first);
  await txt(adm,'#a-stks',/🔎 Contrôle 1\/7/,20000);
  // ② secours admin : bouton, raison, confirmation
  assert.ok(await adm.isDisabled('#a-qcvf'));await txt(adm,'#a-qcr',/Valider sans les 6 contrôles restants/);
  await adm.click('#a-qcsk');await adm.waitForSelector('#a-qcr [data-qcskr="parti"]');
  if(process.env.SHOT)await adm.locator('#a-qc').screenshot({path:process.env.SHOT+'/v99_adm.png'});
  await adm.click('#a-qcr [data-qcskr="parti"]');
  await txt(adm,'#a-stks',/✅ VALIDÉ · .*⏭ 6 non contrôlés/,20000);await txt(adm,'#a-qcr',/ZUND VALIDÉ · fiabilité 100 % sur 1 module/);
  await txt(adm,'#a-qcr',/⏭ 6 non contrôlés · 👷 Contrôleur parti/);
  assert.equal(await adm.locator('#a-qcr .lblc',{hasText:'⏭ non contrôlé'}).count(),6);assert.equal(await adm.locator('#a-qcsk').count(),0);
  if(process.env.SHOT)await adm.locator('#a-qc').screenshot({path:process.env.SHOT+'/v99_fin.png'});
  const qc=await adm.evaluate(async()=>{const FX=__on.fx(),S=__on.S();return (await FX.F.getDocFromServer(FX.F.doc(FX.db,'inv',S.adm.on.id))).data().qc});
  assert.equal(qc.vf.ZUND.sk.n,6);assert.equal(qc.vf.ZUND.sk.k,'parti');assert.equal(qc.vf.ZUND.f,100);assert.equal(qc.vf.ZUND.sk.m.length,6);
  const X=await adm.evaluate(()=>window.__qcXlsSk());assert.equal(X.length,8);assert.match(X[2][2],/non contrôlé · 👷 Contrôleur parti/);assert.equal(X[2][3],'ZUND');
  // les contrôleurs n'ont plus de liste
  await said.waitForFunction(()=>!(window.__qcl||[]).length,null,{timeout:20000});await omar.waitForFunction(()=>!(window.__qcl||[]).length,null,{timeout:20000});
  assert.ok(await said.isHidden('#pick-qc'));
  // pas de double secours
  assert.equal(await adm.evaluate(()=>window.__qcSkip('ZUND','temps')),false);
});
