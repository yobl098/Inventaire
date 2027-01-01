// v14.1 (Younes, 30/12/2026) : « Changer » de compte sur l'accueil opérateur, même sans inventaire lancé
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),crypto=require('crypto');
const {emuUp,emuDown,app}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const D='http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents',B=D+'/pub/ops',OW={Authorization:'Bearer owner','Content-Type':'application/json'};
const H=(n,p)=>crypto.createHash('sha256').update('ucc|'+n.trim().toLowerCase()+'|'+p).digest('hex').slice(0,24),s=x=>({stringValue:x}),m=f=>({mapValue:{fields:f}});
const ops=(L,sp)=>fetch(B,{method:'PATCH',headers:OW,body:JSON.stringify({fields:{L:{arrayValue:{values:L.map(([n,p])=>m({n:s(n),h:s(H(n,p)),l:{integerValue:p.length}}))}},sp:m(Object.fromEntries(sp.map(([n,p])=>[n,m({h:s(H(n,p)),k:s(n.toLowerCase())})]))),t:{integerValue:1}}})});
const SHOT=process.env.SHOT,A=(p,a)=>p.click(`[data-a12="${a}"]:visible`);
async function phone(t,op,lang='fr'){const {page:p,errors}=await app(t,{v10:true,v102:true,v103:true,v13:true,lang});await p.addInitScript(o=>{window.__oldUI=0;window.__oldEcart=0;window.__noKeep=0;window.__noAuto12=1;if(!localStorage.getItem('inv_galia_v1')||!sessionStorage.__o){sessionStorage.__o=1;localStorage.setItem('inv_galia_v1',JSON.stringify({scans:[],op:o}))}},op);await p.reload();await p.setViewportSize({width:390,height:664});p.on('dialog',d=>d.accept());p.err=errors;return p}

test('changer de compte sur l\'accueil', {timeout:90000}, async t => {
  await ops([['Younes bouchta','1234'],['Karim Alaoui','43210']],[['Karim Alaoui','43210']]);
  const p=await phone(t,'Younes bouchta');await p.waitForSelector('[data-a12="cpt"]:visible',{timeout:20000});assert.match(await p.textContent('#ver'),/^v14\.\d+ · /);
  assert.equal(await p.locator('[data-a12="pil"]').count(),0);if(SHOT)await p.screenshot({path:SHOT+'/v141_avant.png'});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390&&document.querySelector('.cp12').getBoundingClientRect().height>=44));
  /* Revenir et mauvais PIN : rien ne change */
  await A(p,'cpt');await p.waitForSelector('#pn-s');assert.equal(await p.inputValue('#pn-s'),'');assert.equal(await p.locator('#pn-s option').count(),3);await A(p,'x');assert.equal(await p.evaluate(()=>__on.S().op),'Younes bouchta');
  await A(p,'cpt');await p.selectOption('#pn-s','Karim Alaoui');if(SHOT)await p.screenshot({path:SHOT+'/v141_pin.png'});await p.fill('#pn-p','11111');await p.waitForFunction(()=>/PIN incorrect/.test(document.getElementById('pn-m').textContent));assert.equal(await p.evaluate(()=>__on.S().op),'Younes bouchta');
  /* bon PIN : nouveau nom partout, et il peut piloter */
  await p.fill('#pn-p','43210');await p.waitForSelector('[data-a12="pil"]:visible');assert.match(await p.innerText('#u12'),/Karim Alaoui/i);if(SHOT)await p.screenshot({path:SHOT+'/v141_apres.png'});
  await p.reload();await p.waitForSelector('[data-a12="cpt"]:visible',{timeout:20000});assert.equal(await p.evaluate(()=>__on.S().op),'Karim Alaoui');
  /* pas pendant un entraînement (v14.7 : « Inventaire sans admin » retiré) */
  await p.evaluate(()=>{document.getElementById('h0-plus').open=true});await A(p,'h0-tr').catch(()=>p.click('#h0-tr'));await p.waitForTimeout(400);assert.equal(await p.locator('[data-a12="cpt"]:visible').count(),0);assert.deepEqual(p.err,[]);
});

test('nom long, arabe, et sans comptes', {timeout:90000}, async t => {
  await ops([['Mohammed Amine El Idrissi Belkacem','1234'],['Omar','4321']],[]);
  const p=await phone(t,'Mohammed Amine El Idrissi Belkacem','ar');await p.waitForSelector('[data-a12="cpt"]:visible',{timeout:20000});assert.equal(await p.innerText('[data-a12="cpt"]'),'بدّل');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390&&[...document.querySelectorAll('#u12 button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=390&&r.width>20})));if(SHOT)await p.screenshot({path:SHOT+'/v141_ar.png'});
  await A(p,'cpt');await p.selectOption('#pn-s','Omar');assert.match(await p.innerText('#sh12'),/بدّل الكونط/);await p.fill('#pn-p','4321');await p.waitForFunction(()=>__on.S().op==='Omar');
  await ops([],[]);const q=await phone(t,'Omar');await q.waitForFunction(()=>__acc.get(),null,{timeout:20000});await q.waitForTimeout(400);assert.equal(await q.locator('[data-a12="cpt"]').count(),0);
});
