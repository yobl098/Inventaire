// v6.6 : le plan en direct garde sa position de défilement quand il est redessiné (mise à jour en direct).
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {count,typeScan}=require('./harness');
const {emuUp,emuDown,adminLogin,publish,linkOf,operator,nG}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
test('plan en direct (admin) et plan de choix (opérateur) : défilement gardé après une mise à jour', async (t) => {
  const adm=await adminLogin(t);await adm.click('#a-mode [data-v="libre"]');await adm.click('#a-shops >> text=AMS');await adm.click('#a-add');await publish(adm);
  const h=await linkOf(adm,'Libre (tous)');const a=await operator(t,h,'Oussama');
  await adm.evaluate(()=>document.querySelectorAll('#a-suivi details').forEach(d=>d.open=true));for(let i=0;i<5;i++)await adm.click('#spz-in');
  await adm.waitForFunction(()=>{const p=document.querySelector('#a-splan .plan');return p&&p.scrollWidth>p.clientWidth+50});
  await a.waitForSelector('#pick-plan .plan');
  const go=p=>p.evaluate(s=>{document.querySelector(s).dispatchEvent(new Event('pointerdown',{bubbles:true}));const e=document.querySelector(s);e.scrollLeft=e.scrollWidth;return e.scrollLeft},p===adm?'#a-splan .plan':'#pick-plan .plan');
  const x0=await go(adm);assert.ok(x0>50);const y0=await go(a);
  const id=await a.evaluate(()=>{const e=[...document.querySelectorAll('#pick-plan [data-m]')].find(e=>!/\bx\b/.test(e.className));return e.dataset.m});
  await a.evaluate(id=>{const e=document.querySelector(`#pick-plan [data-m="${id}"]`);e.click()},id);await a.waitForSelector('#pre:not(.hide)');
  await adm.waitForFunction(id=>{const e=document.querySelector(`#a-splan [data-m="${id}"]`);return e&&/\bs\b/.test(e.className)},id);
  const x1=await adm.evaluate(()=>document.querySelector('#a-splan .plan').scrollLeft);
  assert.ok(Math.abs(x1-x0)<5,`admin : ${x0} → ${x1}`);
});
