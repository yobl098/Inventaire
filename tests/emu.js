// Émulateur Firebase partagé par les tests en ligne (v40, v42) : démarre Auth + Firestore avec les vraies règles et crée l'admin de test.
const {spawn}=require('child_process'),fs=require('fs'),path=require('path');
const {openApp}=require('./harness');
const ADMIN_UID='lbQJ1uPwDudOvtSn7WO5BsUlWbe2',ADMIN_MAIL='inventaire.galia.sale@gmail.com',TEST_PASS='mot-de-passe-de-test';
let emu=null;
const up=async u=>{try{await fetch(u);return true}catch(e){return false}};
async function emuUp(){fs.copyFileSync(path.join(__dirname,'..','firestore.rules'),path.join(__dirname,'firestore.rules'));
  if(!(await up('http://127.0.0.1:8080/')&&await up('http://127.0.0.1:9099/'))){
    emu=spawn('npx',['firebase','emulators:start','--only','firestore,auth','--project','inventaire-galia','--config','firebase.json'],{cwd:__dirname,stdio:'ignore',detached:true});
    for(let i=0;i<120&&!(await up('http://127.0.0.1:8080/')&&await up('http://127.0.0.1:9099/'));i++)await new Promise(r=>setTimeout(r,500))}
  await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/inventaire-galia/accounts',{method:'POST',headers:{authorization:'Bearer owner','content-type':'application/json'},body:JSON.stringify({localId:ADMIN_UID,email:ADMIN_MAIL,password:TEST_PASS})})}
function emuDown(){if(emu)try{process.kill(-emu.pid)}catch(e){}emu=null}
async function app(t,o){const a=await openApp({emu:true,...o});t.after(()=>a.browser.close());a.page.setDefaultTimeout(10000);/* v7.25 : anciens tests = sections repliées ouvertes (v725 remet false) */await a.page.addInitScript(()=>{window.__allOpen=true});await a.page.evaluate(()=>{window.__allOpen=true});return a}
async function adminLogin(t,o={}){const {page}=await app(t,{admin:true,...o});await page.click('#b-admin');await page.fill('#a-pass',TEST_PASS);await page.click('#a-in');await page.waitForSelector('#a-logged:not(.hide)');return page}
async function publish(page,by='Younes',o={}){if(await page.isVisible('#a-by')&&!(await page.inputValue('#a-by')))await page.fill('#a-by',by);if(await page.isVisible('#a-appr'))await page.setChecked('#a-appr',!!o.appr);await page.click('#a-pub');await page.waitForFunction(()=>/publié/.test(document.getElementById('a-pubi').textContent))}
const linkOf=async(page,op)=>{const l=await page.getAttribute(`#a-list [data-op="${op}"]`,'data-link');return l.slice(l.indexOf('#'))};
async function operator(t,hash,name){const {page}=await app(t,{hash});await page.waitForFunction(()=>/Inventaire en ligne INV/.test(document.getElementById('asg').textContent));
  if(name)await page.fill('#op',name);await page.click('#b-start');
  await page.waitForFunction(()=>['pre','pick','v-rep'].some(i=>!document.getElementById(i).classList.contains('hide'))&&!document.getElementById('v-scan').closest('section').classList.contains('hide')||!document.getElementById('v-rep').classList.contains('hide'));return page}
const nG=(page,n)=>page.waitForFunction(n=>document.getElementById('c-g').textContent===String(n),n);
module.exports={ADMIN_UID,ADMIN_MAIL,TEST_PASS,emuUp,emuDown,app,adminLogin,publish,linkOf,operator,nG};
