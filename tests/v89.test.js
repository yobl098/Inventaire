// v8.9 · analyse : ⑮ temps actif, ③ alertes TV, ⑯ records TV, ⑬ contrôle qualité d'office, ⑩ panneaux à réimprimer, ⑱ historique par module, ⑫ analyse dans l'admin.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {openApp,count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);

test('⑮ ③ ⑯ ⑬ ⑱ : calculs (temps actif, alertes TV, records, choix du contrôle, conclusion module)', async (t) => {
  const a=await openApp();t.after(()=>a.browser.close());const p=a.page;
  const r=await p.evaluate(()=>{const M=60e3,B=Date.parse('2026-12-07T10:00:00'),A=window.__act;
    const T=new Map([['A',[...Array(11).keys()].map(i=>B+i*30e3).concat([15,16,17,18,19].map(i=>B+i*M))]]);
    const mod=A.actUnion(A.modSegs(B,B+20*M,T.get('A')))/M,raw=A.actUnion(A.modSegs(B,B+20*M,null))/M;
    const t10=A.teamAct([{id:'B',t0:B,t1:B+10*M},{id:'C',t0:B+20*M,t1:B+30*M}],null)/M,t2=A.teamAct([{id:'B',t0:B,t1:B+10*M},{id:'C',t0:B+12*M,t1:B+20*M}],null)/M;
    // ③ alertes TV
    const inv={open:true,appr:true,ok:{u1:true},ko:{}},L=[{id:'GB1-B03',st:'encours',nm:'Said',help:{k:'comptage'}},{id:'GB1-B04',st:'encours',nm:'Omar',help:{k:'derog'}},{id:'GB1-B05',st:'encours',nm:'Ali',ec:2}];
    const P=[{uid:'u2',nm:'Karim',jr:B},{uid:'u1',nm:'Said',slow:900}],al=window.__tvAlerts(inv,L,P);
    // ⑯ records
    const H=[{g:2000,du:3600e3,da:3000e3,no:'I1',t0:B,ops:[{nm:'said',g:400,d:400*4e3,ec:0},{nm:'omar',g:200,d:200*2e3,ec:0}],val:true},{g:1500,du:2400e3,da:2400e3,no:'I2',t0:B+1,ops:[{nm:'ali',g:350,d:350*5e3,ec:1}],val:true}];
    const rec=window.__recOf(H);
    const inv2={no:'X',shops:['AMS'],rec},d={sgE:1.3,G:500,k:'run',rank:[]},hot=window.__tvRec(inv2,d,Date.now()).card;
    const d2={sgE:1.2,G:500,k:'done',rank:[]},big=window.__tvRec(inv2,d2,Date.now()).big;
    // ⑬ choix d'office
    const V=[{id:'M1',n:10,ea:{r:'x'},t0:B,t1:B+60e3},{id:'M2',n:10,t0:B,t1:B+60e3},{id:'M3',n:10,t0:B,t1:B+20e3},{id:'M4',n:10,t0:B,t1:B+100e3}];
    const qa=window.__qcAutoList({no:'INV-1',qco:{p:0},dgl:{M2:{t:1}}},V,null),qall=window.__qcAutoList({no:'INV-1',qco:{p:100},dgl:{}},[V[3]],null);
    // ⑱ conclusion
    const c1=window.__mhConcl({sg:9,D:[{op:'A',sg:9},{op:'B',sg:10}]}),c2=window.__mhConcl({sg:7,D:[{op:'A',sg:10},{op:'B',sg:4}]});
    return {mod,raw,t10,t2,al,rec,hot,big,qa,qall,c1,c2}});
  assert.equal(r.mod,10,'pause de 10 min retirée du module');assert.equal(r.raw,20);assert.equal(r.t10,20,'trou de 10 min entre modules retiré');assert.equal(r.t2,20,'trou de 2 min gardé');
  assert.equal(r.al.length,5,JSON.stringify(r.al));assert.match(r.al[4],/🐢 Said — téléphone lent/);assert.match(r.al[0],/🆘 Said · GB1-B03 — comptage faux/);assert.match(r.al[1],/🙋 Omar · GB1-B04 — dérogation/);assert.match(r.al[2],/⚠️ Ali · GB1-B05 — 2 écarts/);assert.match(r.al[3],/🚪 Karim — demande d'entrée/);
  assert.equal(r.rec.t.v,1.5,'équipe : meilleur s/Galia actif (3000 s / 2000)');assert.equal(r.rec.o.nm,'Said');assert.equal(r.rec.o.v,4,'opérateur : 300 Galia ou plus et sans écart');assert.equal(r.rec.f.v,2400e3);
  assert.match(r.hot,/🔥 Record en vue/);assert.match(r.big,/NOUVEAU RECORD/);
  assert.deepEqual(r.qa,{M1:'ea',M2:'dg',M3:'fast'});assert.deepEqual(r.qall,{M4:'rnd'});
  assert.match(r.c1,/vient du module/);assert.match(r.c2,/Lent seulement avec A/);
});

test('⑬ ⑫ ⑩ ⑱ : CQ d\'office en ligne, analyse dans le Statut, historique par module, alertes TV', async (t) => {
  const adm=await adminLogin(t);adm.on('dialog',d=>d.accept(d.type()==='prompt'?d.defaultValue():undefined));
  await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=ZUND');await adm.click('#a-add');
  await adm.evaluate(()=>{document.getElementById('a-cqo').checked=true;document.getElementById('a-cqop').value='5'});await publish(adm);
  const L=await linkOf(adm,'Libre (tous)');const om=await operator(t,L,'Omar');
  // module fait trop vite : 6 Galia en quelques secondes → ⚡
  await om.click('#pick-plan [data-m="ZZ-Z01"]');await count(om,6);for(let i=1;i<=6;i++)await typeScan(om,'S40089000'+i);await nG(om,6);await om.click('#b-end');await om.waitForSelector('#pick:not(.hide)');
  await adm.waitForFunction(()=>/⚡ trop vite 1/.test(document.getElementById('a-qcor').textContent),null,{timeout:20000});
  assert.match(await adm.textContent('#a-qco'),/D'office : allumé \(5 %\)/);
  const sa=await operator(t,L,'Said');await sa.waitForFunction(()=>/Il reste 1 module à contrôler/.test(document.getElementById('pick-qc').textContent),null,{timeout:20000});
  // ⑫ analyse dans le Statut
  await adm.evaluate(()=>{const d=document.getElementById('a-ana');d.open=true;d.dispatchEvent(new Event('toggle'))});
  await adm.waitForFunction(()=>/Opérateurs[\s\S]*Omar[\s\S]*Où part le temps[\s\S]*À faire/.test(document.getElementById('a-anab').textContent),null,{timeout:10000});
  if(process.env.SHOT)await adm.locator('#a-ana').screenshot({path:process.env.SHOT+'/v89_ana.png'});
  // ⑩ ⑱ historique
  await adm.evaluate(()=>{const h=document.getElementById('a-hist');h.classList.remove('hide');document.getElementById('a-hload').click()});
  await adm.waitForFunction(()=>/Panneaux à réimprimer/.test(document.getElementById('a-mh').textContent)&&/Historique par module/.test(document.getElementById('a-mh').textContent),null,{timeout:20000});
  await adm.click('#a-mhp [data-m="ZZ-Z01"]');await adm.waitForSelector('#a-mhd');assert.match(await adm.textContent('#a-mh'),/📜 ZZ-Z01[\s\S]*Omar/);
  if(process.env.SHOT)await adm.locator('#a-mh').screenshot({path:process.env.SHOT+'/v89_mh.png'});
});
