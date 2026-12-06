// v7.14 : inventaire cree sur un appareil (PC) puis ouvert en admin sur un autre (telephone) depuis l'Historique.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const {emuUp,emuDown,adminLogin,publish}=require('./emu');
before(emuUp,{timeout:90000});after(emuDown);
const rows=()=>JSON.stringify(JSON.parse(localStorage.getItem('inv_galia_v1')).adm.rows);
async function openOn(t,no){const tel=await adminLogin(t);
  assert.doesNotMatch(await tel.textContent('#a-inv'),new RegExp(no+'(?![\\d])'));/* v8.3 : n° sans stock = début du n° de brouillon (HHMMSS) */
  await tel.click('#a-hload');await tel.waitForSelector('#a-hres table',{timeout:20000});
  await tel.click(`#a-hres tr[data-hi^="${no}-"]:not([data-hi^="${no}-${"ZUND"}-"])`);/* v8.4 : id = n° + clé ; INV-…-HHMM ne doit pas prendre INV-…-HHMM-ZUND du test précédent */await tel.waitForSelector('#a-hres [data-hopen]');
  await tel.click('#a-hres [data-hopen]');
  await tel.waitForFunction(no=>document.getElementById('a-inv').textContent.includes(no+' '),no,{timeout:15000});/* v8.4 : n° exact (pas le début du n° de brouillon) */
  return tel}
for(const mode of ['libre','reparti'])test(`${mode} : créé sur le PC, ouvert ici sur le téléphone avec les commandes admin`,async t=>{
  const pc=await adminLogin(t);await pc.click(`#a-mode [data-v="${mode}"]`);
  await pc.click('#a-shops >> text=ZUND');await pc.click('#a-add');
  if(mode==='reparti'){await pc.click('#a-shops >> text=AMS');await pc.click('#a-add')}
  await publish(pc);const no=(await pc.textContent('#a-inv')).match(/INV-\d{8}-[\w-]+/)[0];/* v8.2 : n° INV-AAAAMMJJ-HHMM-STOCK (v8.3 : réparti ZUND + AMS = 1 inventaire général INV-AAAAMMJJ-HHMM) */
  const tel=await openOn(t,no);
  assert.match(await tel.textContent('#a-hres'),/est ouvert sur ce téléphone/);
  // memes modules que sur le PC : la signature correspond -> « En ligne », pas « Modifications non publiées »
  await tel.waitForFunction(()=>/En ligne/.test(document.getElementById('a-pubi').textContent));
  assert.equal(await tel.evaluate(rows),await pc.evaluate(rows));
  assert.ok(await tel.isVisible('#a-statut'));assert.ok(await tel.isVisible('#a-suivi'));
  assert.equal(await tel.inputValue('#a-by'),'Younes');
  if(process.env.SHOT)await tel.screenshot({path:process.env.SHOT+`/v714-${mode}.png`,fullPage:true});
});
