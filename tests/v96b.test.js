// v9.6 · écran TV aux mesures de l'iPad (1180 × 820, photo de Younes du 11/12/2026), Safari avec barre (1180 × 760) et TV 16:9 (1920 × 1080)
const {test}=require('node:test'),assert=require('node:assert/strict');const {openApp}=require('./harness');
const SHOT=process.env.SHOT;
for(const [W,H] of [[1180,820],[1180,760],[1920,1080]])test(`écran TV ${W} × ${H} : tout tient, records lisibles, frise et module du classement entiers`,async t=>{
  const a=await openApp({search:'?tv=x'});t.after(()=>a.browser.close());const p=a.page;await p.setViewportSize({width:W,height:H});
  await p.evaluate(()=>{const mods=allMods('Glaçage').map(m=>m.id),now=Date.now(),t=now-5e5;const L=[];for(let i=0;i<16;i++)L.push({id:mods[i+10],st:'ok',n:15,pre:15,nm:i%2?'Oussama':'Zakaria',uid:i%2?'u2':'u1',t0:t+i*25e3,t1:t+i*25e3+24e3});
    L.push({id:mods[30],st:'encours',nm:'Zakaria',uid:'u1',n:14,t0:now-3e4},{id:mods[12],st:'encours',nm:'Oussama',uid:'u2',n:5,t0:now-2e4});
    window.__tvSet({no:'INV-20261211-0758-GLACAGE',shops:['Glaçage'],mods,open:true,dt:t,obj:t+26*6e4,kr:{v:2.1,n:3},rec:{t:{v:1.7,d:now},o:{v:1.2,nm:'Zakaria',d:now},f:{v:9e5,d:now}}},L,[{uid:'u3',nm:'Lamghari',t:now-36e4}])});
  await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{const tv=document.getElementById('v-tv'),rc=document.querySelector('.tvrc'),cut=e=>e.scrollWidth>e.clientWidth+1;
    return {bot:tv.getBoundingClientRect().bottom,disp:getComputedStyle(rc).display,lines:[...rc.querySelectorAll('div')].map(d=>Math.round(d.getBoundingClientRect().height)),h3:rc.querySelector('h3').getBoundingClientRect().height,
      fc:[...document.querySelectorAll('.tvfr .fc b')].map(cut),md:[...document.querySelectorAll('.tvop.top .md')].map(e=>{const i=e.querySelector('.tvw'),c=document.createElement('span');c.style.cssText='position:absolute;visibility:hidden;white-space:nowrap;font:'+getComputedStyle(i).font;c.textContent=i.textContent.split('·')[0];document.body.appendChild(c);const w=c.getBoundingClientRect().width;c.remove();return e.getBoundingClientRect().width>=w}),
      nm:[...document.querySelectorAll('.tvop.top .nm')].map(cut),ga:!!document.querySelector('#tv-pl [data-m^="GA"]')&&document.querySelector('#tv-pl [data-m^="GA"]').getBoundingClientRect().right<=document.getElementById('tv-pl').getBoundingClientRect().right+1}});
  if(SHOT)await p.screenshot({path:`${SHOT}/v96b_${W}x${H}.png`});
  assert.ok(r.bot<=H+1,`la page tient dans l'écran (bas à ${Math.round(r.bot)} px)`);
  assert.equal(r.disp,'block','carte Records en bloc');assert.ok(r.lines.every(h=>h<H*.08),'lignes de records sur une ligne : '+r.lines);
  assert.deepEqual(r.fc,r.fc.map(()=>false),'heures de la frise entières');assert.ok(r.md.every(Boolean),'module du classement visible');assert.ok(r.nm.every(x=>!x),'noms entiers');assert.ok(r.ga,'dernier rack du plan visible');
});
