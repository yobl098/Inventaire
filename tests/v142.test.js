// v14.2 (Younes, 30/12/2026) : nouvelle mission = l'ancienne du même shopstock se termine (choix A) ; chacun ne voit que ses missions ; page Missions jamais vide sans message ; Consolidation retirée
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),XLSX=require('xlsx');
const {downloadTo,readXlsx}=require('./harness');const {emuUp,emuDown,app,TEST_PASS}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const V={v10:true,v102:true,v103:true,v13:true},shot=async(p,n)=>{if(process.env.SHOT){await p.waitForTimeout(300);await p.screenshot({path:`${process.env.SHOT}/v142_${n}.png`})}};
const K=(p,x)=>p.waitForFunction(x=>__u13.k()===x,x,{timeout:25000}),vis=(p,s)=>p.waitForSelector(s,{state:'visible',timeout:20000}),lots=(p,re)=>p.waitForFunction(r=>new RegExp(r,'s').test(document.getElementById('a-mis').innerText),re.source,{timeout:20000});
const AH=['Date','N° inventaire','Shopstock','Boxes','OK','Non déclaré','Transfert','Mauvais emplacement','Non booké','Introuvable'];
function mk(no,rows,aud){const wb=XLSX.utils.book_new(),f=path.join(os.tmpdir(),`m142_${no}_${rows.length}.xlsx`),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),n);add('Missions',[['N° Galia','Shopstock','Module','Action'],...rows.map(([g,e])=>[g,'',e,'Déclarer sur MII'])]);add('Info',[['N° inventaire',no]]);if(aud)add('Audit',[AH,...aud.map(s=>['30/12/2026',no,s,50,50,0,0,0,0,0])]);XLSX.writeFile(wb,f);return f}
async function admin(t){const {page:a,errors}=await app(t,{admin:true,...V});a.on('dialog',d=>d.accept());await a.setViewportSize({width:390,height:664});await a.click('#b-admin');await K(a,'login');await a.fill('#a-pass',TEST_PASS);await a.click('#a-in');await K(a,'prep');
  await a.evaluate(async()=>{const {F,db}=__on.fx(),L=[];for(const [n,p] of [['Rachid','1111'],['Mouhcine','2222'],['Younes','3333']])L.push({n,h:await __acc.h(n,p),l:4});await F.setDoc(F.doc(db,'pub','ops'),{L,t:1});await __v111.accLoad()});await a.evaluate(()=>__u13.go('pg','mis'));a.err=errors;return a}
const send=async(a,f,who)=>{await a.setInputFiles('#mi-file',f);await vis(a,'#mi-send');const pv=await a.innerText('#mi-new');await a.selectOption('#mi-who',who);await a.click('#mi-send');await a.waitForFunction(()=>/envoyées? à/.test(document.getElementById('mi-m').textContent),null,{timeout:20000});return pv};
const base=a=>a.evaluate(async()=>{const {F,db}=__on.fx(),l=(await F.getDoc(F.doc(db,'pub','mis'))).data().l,o={};(await F.getDocs(F.collection(db,'mis'))).forEach(s=>{const d=s.data();o[d.no]={open:d.open,n:d.L.length,ks:d.ks.length,par:d.par||''}});return {l:Object.fromEntries(Object.values(l).filter(x=>!x.z/* v14.5 : lignes terminées gardées pour l'Excel */).map(x=>[x.no,x.p])),o}});
async function phone(t,op){const {page:p,errors}=await app(t,V);await p.addInitScript(o=>{window.__oldUI=0;window.__noAuto12=1;if(!sessionStorage.__o){sessionStorage.__o=1;localStorage.setItem('inv_galia_v1',JSON.stringify({scans:[],op:o}))}},op);await p.reload();await p.setViewportSize({width:390,height:664});p.err=errors;await p.waitForFunction(()=>window.__mis.pub()&&__acc.get()&&__acc.get().L.length,null,{timeout:20000});await p.waitForTimeout(400);return p}
const G='INV-20261229-1201-GLACAGE',AM='INV-20261228-1233-AMS',G2='INV-20261230-0900-GLACAGE',GEN='INV-20261230-1500';

test('remplacement par shopstock, page rangée, missions seulement pour la personne', {timeout:200000}, async t => {
  await wipe();const a=await admin(t);await lots(a,/Aucune mission en cours/);assert.ok(await a.isVisible('#mi-file'),'rien en cours : envoi ouvert');
  await send(a,mk(AM,[['400100001','AE2-E02'],['400100002','AE2-E02'],['400100003','AE2-E02']]),'Rachid');await send(a,mk(G,[['400200001','GB1-B03'],['400200002','GB1-B03']]),'Mouhcine');
  assert.deepEqual((await base(a)).l,{[AM]:{Rachid:3},[G]:{Mouhcine:2}},'AMS garde sa mission');await lots(a,/Glaçage, 29\/12\s+2 restantes.*AMS, 28\/12\s+3 restantes/);assert.ok(await a.isHidden('#mi-file'),'envoi replié');await shot(a,'page');
  /* accueil : chacun les siennes */
  const r=await phone(t,'Rachid'),y=await phone(t,'Younes'),z=await phone(t,'');await vis(r,'[data-mis]');assert.match(await r.innerText('[data-mis]'),/Mes missions\s+3 boxes/);assert.equal(await y.locator('[data-mis]').count(),0);assert.equal(await z.locator('[data-mis]').count(),0);
  assert.ok(!/Rachid|Mouhcine/.test(await y.innerText('body')+await z.innerText('body')));await shot(y,'autre');
  /* sans nom : choisir son compte, puis sa mission apparaît */
  await z.click('[data-a12="cpt"]');await z.selectOption('#pn-s','Mouhcine');await z.fill('#pn-p','2222');await vis(z,'[data-mis]');assert.match(await z.innerText('[data-mis]'),/2 boxes/);
  /* « Ce n'est pas moi » : plus de liste de noms */
  await z.click('[data-mis]');await vis(z,'#mi-pin');await z.click('[data-a="who0"]');await vis(z,'#pn-s');await z.click('[data-a12="x"]:visible');
  /* Mouhcine est dans sa mission quand une nouvelle Glaçage arrive */
  await z.click('[data-mis]');await z.fill('#mi-pin','2222');await z.waitForFunction(()=>/Mission 1 \/ 2/.test(document.getElementById('mis').innerText));await z.fill('#mi-in','400200001');await z.click('[data-a="done"]');await z.waitForFunction(()=>/Mission 2 \/ 2/.test(document.getElementById('mis').innerText));await lots(a,/Glaçage, 29\/12\s+1 restante/);
  const pv=await send(a,mk(G2,[['400200002','GB1-B03']]),'Rachid');assert.match(pv,/Remplace : Glaçage, 29\/12 \(1 boxe pas finie\)/);assert.doesNotMatch(pv,/AMS|ancien/);assert.match(await a.textContent('#mi-m'),/Terminée : Glaçage, 29\/12/);
  let b=await base(a);assert.deepEqual(b.l,{[AM]:{Rachid:3},[G2]:{Rachid:1}});assert.deepEqual(b.o[G],{open:false,n:2,ks:2,par:G2});
  await z.waitForFunction(()=>/retirée par l'admin|Aucune mission pour toi/.test(document.getElementById('mis').innerText),null,{timeout:20000});await z.click('.mix [data-a="close"]');await z.waitForFunction(()=>!document.querySelector('[data-mis]'),null,{timeout:20000});
  /* Excel de retour de l'ancienne */
  await a.click('#mi-fin summary');await lots(a,/remplacée.*1 pas finie/);const X=readXlsx(await downloadTo(a,'#mi-fin [data-mix]','r142.xlsx')).Retour;assert.deepEqual(X.slice(1).map(q=>q[4]),['Corrigé','À faire']);
  /* plus ancien que la mission en cours : prévenu */
  await a.setInputFiles('#mi-file',mk(G,[['400200009','GB1-B03']]));await vis(a,'#mi-send');assert.match(await a.innerText('#mi-new'),/plus ancien que la mission en cours/);await shot(a,'remplace');
  /* inventaire général : AMS compté sans aucun HU NOK → son ancienne mission se termine aussi */
  await send(a,mk(GEN,[['400300001','GB1-B03'],['400300002','ZZ-Z01']],['Glaçage','AMS','ZUND']),'Mouhcine');b=await base(a);assert.deepEqual(b.l,{[GEN]:{Mouhcine:2}});
  /* mission sur 2 shopstocks : seule la partie recomptée est retirée */
  await send(a,mk('INV-20261231-0800-ZUND',[['400300002','ZZ-Z01']]),'Rachid');b=await base(a);assert.deepEqual(b.l,{[GEN]:{Mouhcine:1},'INV-20261231-0800-ZUND':{Rachid:1}});assert.deepEqual([b.o[GEN].open,b.o[GEN].n,b.o[GEN].ks],[true,1,1]);
  /* recharger : tout revient, puis Terminer */
  await a.goto(a.url().split('?')[0].split('#')[0]+'?admin');await K(a,'prep');await a.evaluate(()=>__u13.go('pg','mis'));await lots(a,/Finies : 3 missions/);await downloadTo(a,'#mi-lots > .mi-lot [data-mie]','t142.xlsx');await lots(a,/peut encore lire le retour/);assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=390));assert.deepEqual(a.err.concat(y.err,z.err),[]);
});

test('réseau lent ou coupé : message, « Réessayer », jamais une page vide ; Consolidation absente', {timeout:120000}, async t => {
  await wipe();const a=await admin(t);await send(a,mk(AM,[['400100001','AE2-E02']]),'Rachid');const u=a.url().split('?')[0].split('#')[0]+'?admin';
  await a.goto(u);await K(a,'prep');assert.equal(await a.evaluate(()=>!!document.getElementById('a-consc')||/Consolidation/.test(document.documentElement.innerHTML)),false);
  await a.evaluate(()=>localStorage.removeItem('inv_misq'));/* v14.3 : sans la dernière liste gardée sur l'appareil */await a.route(/8080/,r=>new Promise(()=>{}));await a.evaluate(()=>__u13.go('pg','mis'));await lots(a,/Chargement des missions/);await lots(a,/Le réseau est lent/);await shot(a,'lent');await lots(a,/Réseau indisponible/);assert.ok(await a.isVisible('#mi-re'));await shot(a,'coupe');
  await a.unroute(/8080/);await a.click('#mi-re');await lots(a,/AMS, 28\/12\s+1 restante/);await a.waitForFunction(()=>!document.getElementById('mi-re'),null,{timeout:20000});
});
