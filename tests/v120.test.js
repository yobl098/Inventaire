// v12.0 : parcours opérateur « seulement le nécessaire » (noir et jaune) : Aller → Compter (clavier) → Scanner → Module fini, « Un problème ? », la maison (pause), « J'ai fini l'inventaire » (4 cas), contrôle qualité après la fin, PIN demandé depuis l'accueil, entraînement, arabe, admin et TV inchangés
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {emuUp,emuDown,app,adminLogin,publish}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const wipe=()=>fetch('http://127.0.0.1:8080/emulator/v1/projects/inventaire-galia/databases/(default)/documents',{method:'DELETE'});
const SHOT=process.env.SHOT,shot=async(p,n)=>{if(SHOT){await p.waitForTimeout(300);await p.screenshot({path:`${SHOT}/v120_${n}.png`})}};
const lock=(id,m)=>fetch(`http://127.0.0.1:8080/v1/projects/inventaire-galia/databases/(default)/documents/inv/${id}/m/${m}`,{headers:{Authorization:'Bearer owner'}}).then(r=>r.status);
const V={width:390,height:664};
async function pub(t,shops=['ZUND']){await wipe();const adm=await adminLogin(t);adm.on('dialog',d=>d.accept());await adm.click('#a-mode [data-v="libre"]');for(const s of shops)await adm.click(`#a-shops >> text=${s}`);await adm.click('#a-add');await publish(adm);return adm}
/* vrai opérateur : accueil, nouvelle interface, téléphone 390 x 664 */
async function op(t,name,o={}){const {page:p,errors}=await app(t,{lang:o.lang||'fr',camera:!!o.camera});await p.addInitScript(o=>{window.__oldUI=0;window.__oldEcart=0;window.__noKeep=0;if(o.idle)window.__idleMs=o.idle;if(!o.camera)window.__noAuto12=1;window.__arNames=['Said','Omar','Younes']},o);await p.reload();await p.setViewportSize(V);
  p.dlg=[];p.on('dialog',d=>{p.dlg.push(d.message());d.accept()});p.err=errors;if(o.join===false)return p;
  await p.waitForSelector('[data-lj]',{timeout:25000});await p.fill('#lv-nm',name);await p.click('[data-lj]');await k(p,'plan|stk');return p}
const k=(p,x,ms=12000)=>p.waitForFunction(r=>new RegExp('^('+r+')$').test(__u12.k())&&document.getElementById('v-scan').getClientRects().length>0,x,{timeout:ms}).catch(async e=>{throw new Error('attendu '+x+' → '+JSON.stringify(await p.evaluate(()=>({k:__u12.k(),p:__u12.p(),v:['v-start','v-home','v-scan','v-rep'].filter(i=>document.getElementById(i).getClientRects().length),fb:document.getElementById('fb').textContent,cur:(__on.S().sess||{}).cur,mods:((__on.S().sess||{}).mods||[]).map(x=>x.id+x.st)}))))});
const A=(p,a)=>p.click(`[data-a12="${a}"]:visible`),sees=(p,a)=>p.isVisible(`[data-a12="${a}"]`),panel=(p,m)=>p.evaluate(m=>rackSeen(m,m),m);
const fits=async(p,w)=>{const [h,wd]=await p.evaluate(()=>[document.documentElement.scrollHeight,document.documentElement.scrollWidth]);assert.ok(h<=664&&wd<=390,`${w} : tout visible sans défiler (${wd} × ${h})`)};
async function pick(p,m){await p.click(`#pick-plan [data-m="${m}"]`);await k(p,'cf')}
async function cnt(p,n){for(const c of String(n))await p.click(`[data-k12="${c}"]`);await A(p,'go');await k(p,'scan')}
let G=0;const scan=async(p,n=1)=>{const a=await p.evaluate(()=>__on.S().scans.length);for(let i=0;i<n;i++)await p.evaluate(g=>__handle(g),'S4007'+String(++G).padStart(5,'0'));await p.waitForFunction(x=>__on.S().scans.length===x,a+n)};
/* un module en entier */
async function mod(p,m,n){await pick(p,m);await panel(p,m);await k(p,'count');await cnt(p,n);await scan(p,n);await A(p,'ok');await p.waitForFunction(m=>__on.S().sess.mods.some(x=>x.id===m&&x.st==='ok'),m)}

test('pastille, cache, règles inchangées, aucun emoji dans les nouveaux boutons', () => {
  const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');assert.match(h,/id="ver">v1[2-9]\.\d+ · /);assert.match(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),/galia-v1[2-9]\.\d+/);
  const j=h.slice(h.indexOf('/* v12.0 (Younes, 23/12/2026, maquettes'),h.indexOf('/* fin v12.0 js */')).replace(/'⏳ '/g,'');assert.ok(j.length>1000);assert.doesNotMatch(j,/[\u{1F300}-\u{1FAFF}]/u);
});

test('Aller → Compter → Scanner → Module fini → suivant ; 1 écran = 1 action, rien à faire défiler ; « J\'ai fini » jamais pendant le scan', async (t) => {
  await pub(t);const p=await op(t,'said');await shot(p,'1_plan');assert.equal(await sees(p,'fin'),false,'aucun module fait : pas de « J\'ai fini » sur le plan');
  await pick(p,'ZZ-Z02');await fits(p,'Aller');assert.match(await p.textContent('#m12'),/Allez au module\s*ZZ-Z02/);assert.deepEqual(await p.$$eval('#m12 .nb i',x=>x.map(e=>e.textContent+(e.className?':'+e.className:''))),['Z01','Z02:t','Z03','Z04','Z05']);assert.equal(await sees(p,'pan'),true);assert.equal(await sees(p,'fin'),false);await shot(p,'2_aller');
  await panel(p,'ZZ-Z03');await p.waitForSelector('#v-scan.cx12');assert.match(await p.textContent('#pcf'),/Vous êtes devant ZZ-Z03, pas ZZ-Z02/);assert.equal(await p.isVisible('#k12'),false,'pas de clavier devant le mauvais module');
  await panel(p,'ZZ-Z02');await k(p,'count');await fits(p,'Compter');assert.ok(await p.isDisabled('[data-a12="go"]'),'rien compté : bouton éteint');
  for(const c of ['1','2','<','<','3'])await p.click(`[data-k12="${c}"]`);assert.equal(await p.inputValue('#precnt'),'3');await shot(p,'3_compter');await A(p,'go');await k(p,'scan');
  await fits(p,'Scanner');assert.match(await p.textContent('#n12 .c12'),/^0 \/ 3$/);assert.equal(await p.locator('#n12 .ce i').count(),3,'une case par box');assert.equal(await sees(p,'fin'),false,'jamais pendant le scan');assert.equal(await sees(p,'ok'),false);
  for(const x of ['#lang','#rfr','#b-quit','#stp','#ring9','#b-end','#b-man'])assert.equal(await p.isVisible(x),false,x+' retiré de l\'écran');
  await scan(p);assert.equal(await p.getAttribute('#v-scan','data-sig'),'ok','écran vert');assert.equal(await p.locator('#n12 .ce i.x').count(),1);
  const g=await p.evaluate(()=>__on.S().scans[0].g);await p.waitForTimeout(1300);await p.evaluate(g=>__handle('S'+g),g);assert.equal(await p.getAttribute('#v-scan','data-sig'),'du','déjà scanné = violet');
  await scan(p,2);await p.waitForFunction(()=>/^3 \/ 3$/.test(document.querySelector('#n12 .c12').textContent));await p.waitForSelector('[data-a12="ok"]:visible');await fits(p,'Finir');await shot(p,'4_fini');await A(p,'ok');
  await k(p,'next');await fits(p,'Suivant');assert.match(await p.textContent('#m12'),/Module suivant\s*ZZ-Z03/);assert.equal(await p.locator('#m12 .nb i.o').count(),1,'ZZ-Z02 en vert');assert.equal(await sees(p,'fin'),true,'entre deux modules');await shot(p,'5_suivant');
  /* panneau lu en texte (OCR) = à confirmer ; QR = pris tout de suite */await p.evaluate(()=>rackSeen('ZZ-Z05','ZZ-Z05',1));await p.waitForSelector('[data-a12="prend"]:visible');assert.match(await p.textContent('#f12'),/Prendre ZZ-Z05/);
  await panel(p,'ZZ-Z03');await k(p,'count');/* le panneau du module suivant suffit */assert.deepEqual(p.err,[]);
});

test('Un problème ? : taper le numéro, retirer la dernière, compte faux, autre module, appeler l\'admin', async (t) => {
  await pub(t);const p=await op(t,'Said');await pick(p,'ZZ-Z01');await panel(p,'ZZ-Z01');await k(p,'count');await cnt(p,4);await scan(p,2);
  await A(p,'pb');for(const x of ['Le QR ne se lit pas','la mauvaise box','Le compte n\'est pas bon','Je veux un autre module','besoin d\'aide','Revenir au scan'])assert.ok((await p.textContent('#sh12')).includes(x),x);await fits(p,'Problème');await shot(p,'6_probleme');
  await A(p,'type');await p.fill('#scan','S400799901');await p.press('#scan','Enter');await p.waitForFunction(()=>__on.S().scans.length===3);await p.waitForFunction(()=>!document.getElementById('scan').getClientRects().length);assert.ok(true,'le champ se referme tout seul');
  await A(p,'pb');assert.match(await p.textContent('[data-a12="undo"]'),/400799901/);await A(p,'undo');await p.waitForFunction(()=>__on.S().scans.length===2);
  await A(p,'pb');await A(p,'chk');await p.waitForSelector('#clo:not(.hide)');assert.match(await p.textContent('#clo'),/2 scannés ≠ 4 comptés/);await shot(p,'7_compte');await p.click('#b-clo-redo');assert.equal(await p.isVisible('#clo'),false);
  /* ⌨️ marche encore après cette liste (avant : la liste se rouvrait à la place du champ) */await A(p,'pb');await A(p,'type');assert.ok(await p.isVisible('#scan'));await A(p,'back');
  await A(p,'pb');await A(p,'help');await p.click('[data-a12="hs"] >> nth=0');await p.waitForFunction(()=>/prévenu/.test(document.getElementById('sh12').textContent));await A(p,'x');assert.match(await p.textContent('#t12'),/Admin appelé/);
  await A(p,'pb');await A(p,'help');await A(p,'hx');await p.waitForFunction(()=>!/Admin appelé/.test(document.getElementById('t12').textContent));
  const id=await p.evaluate(()=>__on.S().sess.on.id);await A(p,'pb');await A(p,'chg');await k(p,'plan');for(let i=0;i<40&&await lock(id,'ZZ-Z01')!==404;i++)await p.waitForTimeout(250);assert.equal(await lock(id,'ZZ-Z01'),404,'module rendu');assert.equal(await p.evaluate(()=>__on.S().scans.length),0);
});

test('la maison : pause, le bouton change avec le moment, reprise, plan en lecture ; « J\'ai fini » avec un module ouvert', async (t) => {
  await pub(t);const p=await op(t,'Said');await mod(p,'ZZ-Z01',2);await panel(p,'ZZ-Z02');await k(p,'count');await cnt(p,5);await scan(p,3);
  await A(p,'home');await p.waitForSelector('#v-home:not(.hide)');await fits(p,'Maison');assert.match(await p.textContent('#v-home'),/Said[\s\S]*Module en pause\s*ZZ-Z02\s*3 boxes sur 5\s*Reprendre[\s\S]*Plan des modules[\s\S]*Mon résultat[\s\S]*Classement[\s\S]*J'ai fini l'inventaire[\s\S]*Plus/);assert.equal(await p.locator('#v-home .b12').count(),1,'un seul gros bouton');await shot(p,'8_maison');
  await A(p,'map');assert.equal(await p.locator('#sh12 .plan [data-m="ZZ-Z01"].ok,#sh12 .plan .ok').count()>0,true);await A(p,'x');
  await p.click('#hm-go');await k(p,'scan');assert.match(await p.textContent('#n12 .c12'),/^3 \/ 5$/);
  await A(p,'home');await A(p,'fin');assert.match(await p.textContent('#sh12'),/ZZ-Z02 n'est pas fini[\s\S]*3 boxes seront retirées[\s\S]*modules validés sont gardés/);await shot(p,'9_fin_ouvert');await A(p,'fback');await k(p,'scan');
  const id=await p.evaluate(()=>__on.S().sess.on.id);await A(p,'home');await A(p,'fin');await A(p,'frel');await p.waitForFunction(()=>/Il reste 6 modules libres/.test(document.getElementById('sh12').textContent));
  await A(p,'fend');await p.waitForSelector('#v-rep:not(.hide)');await p.waitForFunction(()=>/Merci\s*Said/.test(document.getElementById('r12').textContent));assert.match(await p.textContent('#r12'),/1\s*module\s*2\s*boxes[\s\S]*un contrôle qualité peut arriver/);await fits(p,'Merci');await shot(p,'10_merci');
  for(let i=0;i<40&&await lock(id,'ZZ-Z02')!==404;i++)await p.waitForTimeout(250);assert.equal(await lock(id,'ZZ-Z02'),404);assert.equal(await lock(id,'ZZ-Z01'),200,'module validé gardé');
  await A(p,'rh');await A(p,'res');await k(p,'next|plan');assert.equal(await p.evaluate(()=>__on.S().scans.length),2,'reprise : boxes gardées');assert.deepEqual(p.err,[]);
});

test('« J\'ai fini » sans aucun module validé = confirmation ; « Prendre X » ; plus aucun module libre = gros bouton jaune', async (t) => {
  const adm=await pub(t);const p=await op(t,'Said'),q=await op(t,'Omar');
  await A(p,'home');await A(p,'fin');assert.match(await p.textContent('#sh12'),/aucun module/);await A(p,'x');await p.click('#hm-go');await k(p,'plan');
  for(const m of ['ZZ-Z01','ZZ-Z02','ZZ-Z03']){await mod(p,m,1);if(m!=='ZZ-Z03'){await k(p,'next');await A(p,'pb');await A(p,'plan');await k(p,'plan')}}
  await k(p,'next');await A(p,'fin');const nx=await p.getAttribute('[data-a12="ftake"]','data-id');await A(p,'ftake');await k(p,'cf');assert.equal(await p.evaluate(()=>{const s=__on.S().sess;return s.mods[s.cur].id}),nx);
  await A(p,'pb');await A(p,'chg');await k(p,'plan');for(const m of ['ZZ-Z04','ZZ-Z05','ZZ-Z06']){await mod(p,m,1);await k(p,'next');await A(p,'pb');await A(p,'plan');await k(p,'plan')}
  await pick(q,'ZZ-Z07');await k(p,'none',20000);assert.match(await p.textContent('#m12'),/Plus aucun module libre[\s\S]*Tout ZUND est fait ou pris par un collègue/);assert.match(await p.getAttribute('#f12 [data-a12="fin"]','class'),/b12/);await shot(p,'11_plus_rien');
  await A(p,'fin');await p.waitForSelector('#v-rep:not(.hide)');assert.equal(await p.isVisible('#sh12'),false,'rien de libre : pas de question');
  // ---- contrôle qualité APRÈS « J'ai fini » ----
  await panel(q,'ZZ-Z07');await k(q,'count');await cnt(q,1);await scan(q,1);await A(q,'ok');await k(q,'none');await A(q,'fin');await q.waitForSelector('#v-rep:not(.hide)');
  await adm.waitForSelector('#a-stks [data-skv="ZUND"]',{timeout:20000});await adm.click('#a-stks [data-skv="ZUND"]');await adm.waitForSelector('#a-stks [data-skq="ZUND"]');await adm.click('#a-stks [data-skq="ZUND"]');await adm.waitForSelector('#a-qc:not(.hide)');await adm.fill('#a-qcp','100');await adm.waitForFunction(()=>/7 modules sur 7/.test(document.getElementById('a-qcn').textContent));await adm.click('#a-qcgo');
  await p.waitForFunction(()=>/Contrôle qualité\s*7 modules\s*à recompter par l'équipe/.test(document.getElementById('r12').textContent),null,{timeout:25000});await shot(p,'12_controle');await A(p,'rqc');await k(p,'qc');assert.match(await p.textContent('#m12'),/ZZ-Z07/);await shot(p,'13_controle_aller');
  await A(p,'qc');await k(p,'cf');assert.match(await p.textContent('#t12'),/Contrôle/);await panel(p,'ZZ-Z07');await k(p,'count');await cnt(p,1);await p.evaluate(g=>__handle('S'+g),await q.evaluate(()=>__on.S().scans.at(-1).g));await p.waitForFunction(()=>/^1 \/ 1$/.test(document.querySelector('#n12 .c12').textContent));await A(p,'ok');
  await p.waitForSelector('#v-rep:not(.hide)',{timeout:15000});await p.waitForFunction(()=>/Merci/.test(document.getElementById('r12').textContent));assert.deepEqual(p.err,[]);assert.deepEqual(q.err,[]);
});

test('PIN : depuis l\'accueil aussi, on n\'entre pas sans nom + PIN ; stock choisi parmi plusieurs', async (t) => {
  const adm=await pub(t,['ZUND','ABL']);await adm.evaluate(()=>window.__ck.page('acc'));await adm.waitForSelector('#acc-n',{state:'visible'});await adm.fill('#acc-n','Omar');await adm.fill('#acc-p','1234');await adm.click('#acc-ok');await adm.waitForFunction(()=>/Omar ajouté/.test(document.getElementById('acc-m').textContent));
  const p=await op(t,'',{join:false});await p.waitForSelector('[data-lj]',{timeout:25000});await p.waitForFunction(()=>__acc&&!document.getElementById('lv-nm'),null,{timeout:15000});await p.click('[data-lj]');await p.waitForSelector('#pn-s');await shot(p,'14_pin');
  await A(p,'pinok');assert.match(await p.textContent('#pn-m'),/Choisissez votre nom/);await p.selectOption('#pn-s','Omar');await p.fill('#pn-p','9999');await p.waitForFunction(()=>/PIN incorrect/.test(document.getElementById('pn-m').textContent));assert.equal(await p.evaluate(()=>!!__on.S().sess),false,'pas entré');
  await p.fill('#pn-p','1234');await k(p,'stk');assert.equal(await p.evaluate(()=>__on.S().op),'Omar');await shot(p,'15_stock');
  await adm.evaluate(async()=>{const {F,db}=__on.fx();await F.setDoc(F.doc(db,'pub','ops'),{L:[],t:Date.now()})});
});

test('⏏ inactivité, vraie caméra : elle s\'ouvre après le comptage et reste ouverte pour le panneau suivant', async (t) => {
  await pub(t);const p=await op(t,'Said',{camera:true,keep:true});await pick(p,'ZZ-Z01');await A(p,'pan');await p.waitForSelector('#v-scan.cm');await panel(p,'ZZ-Z01');await k(p,'count');await cnt(p,1);await p.waitForSelector('#camw:not(.hide)',{timeout:15000});
  await p.waitForFunction(()=>/^1 \/ 1$/.test(document.querySelector('#n12 .c12').textContent),null,{timeout:25000});/* QR de la vidéo lu par la caméra */await fits(p,'Fini caméra');await A(p,'ok');await k(p,'next');await p.waitForSelector('#v-scan.cm');await fits(p,'Suivant caméra');
  await A(p,'fin');await A(p,'fend');await p.waitForSelector('#v-rep:not(.hide)');assert.deepEqual(p.err,[]);
  const q=await op(t,'Omar',{idle:5000});await pick(q,'ZZ-Z03');await q.waitForSelector('#m-idle:not(.hide)',{timeout:9000});await q.waitForSelector('#v-home:not(.hide)',{timeout:14000});
});

test('entraînement et inventaire sans admin : même parcours, sortie possible', async (t) => {
  await wipe();const p=await op(t,'',{join:false});await p.waitForFunction(()=>/Rien à faire pour le moment/.test(document.getElementById('lv').textContent),null,{timeout:25000});await shot(p,'16_rien');
  await p.click('#h0-plus summary');await p.click('#h0-tr');assert.match(await p.textContent('#u12'),/Entraînement/);await shot(p,'17_entrainement');await p.fill('#op','Said').catch(()=>{});await p.click('#shops >> text=ZUND');await p.click('#b-start');
  await k(p,'count|cf|plan|lab');if(await p.evaluate(()=>__u12.k()==='cf'))await p.evaluate(()=>window.__cf());await k(p,'count');await cnt(p,1);await scan(p,1);await A(p,'ok');await k(p,'count|cf|lab');await shot(p,'18_entr_suivant');
  await A(p,'pb');await A(p,'fin');await p.waitForSelector('#m-quit:not(.hide)');await shot(p,'19_quitter');await p.click('#b-quit-ok');await p.waitForFunction(()=>!__on.S().sess);assert.deepEqual(p.err,[]);
});

test('عربية : aucun mot français sur les nouveaux écrans', async (t) => {
  await pub(t);const OUT=new Set(),p=await op(t,'Said',{lang:'ar'}),sc=async g=>{await p.waitForTimeout(250);for(const x of await p.evaluate(()=>window.__arScan()))OUT.add(g+' : '+x)};
  await sc('plan');await pick(p,'ZZ-Z01');await sc('aller');await panel(p,'ZZ-Z05');await sc('mauvais');await A(p,'pb');await sc('pb1');await A(p,'x');await panel(p,'ZZ-Z01');await k(p,'count');await sc('compter');await cnt(p,2);await scan(p,1);await sc('scan');await A(p,'pb');await sc('pb2');await A(p,'help');await sc('aide');await A(p,'x');await A(p,'pb');await A(p,'chk');await sc('compte');await p.click('#b-clo-redo');await sc('reprise');
  await A(p,'home');await sc('maison');await A(p,'map');await sc('plan2');await A(p,'x');await A(p,'fin');await sc('fin1');await A(p,'fback');await scan(p,1);await A(p,'ok');await k(p,'next');await sc('suivant');await A(p,'fin');await sc('fin2');await A(p,'fend');await p.waitForSelector('#v-rep:not(.hide)');await sc('merci');await A(p,'rr');await sc('resultat');await A(p,'rm');await A(p,'rh');await sc('maison2');await A(p,'new');await sc('nouveau');
  assert.deepEqual([...OUT],[]);assert.deepEqual(p.err,[]);
});

test('admin et écran TV : la nouvelle couche ne s\'applique pas', async (t) => {
  const adm=await adminLogin(t);assert.equal(await adm.evaluate(()=>document.body.classList.contains('op12')),false);
  const {page:tv}=await app(t,{search:'?tv'});await tv.addInitScript(()=>{window.__oldUI=0});await tv.reload();await tv.waitForTimeout(800);assert.equal(await tv.evaluate(()=>document.body.classList.contains('op12')),false);
});
