// Banc de test : sert index.html en local, redirige les CDN vers tests/node_modules,
// caméra factice optionnelle (vidéo portrait 1080x1920 avec un QR Galia au centre).
const http=require('http'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const {chromium,devices}=require('playwright');
const ROOT=path.join(__dirname,'..'),OUT=path.join(__dirname,'out'),NM=path.join(__dirname,'node_modules');
const XLSX=require('xlsx');
let server=null,port=0;
function serve(){if(server)return Promise.resolve();return new Promise(ok=>{server=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0].split('#')[0]).replace(/^\/$/,'/index.html'));
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.js')?'text/javascript':'application/octet-stream'});r.end(d)})}).listen(0,()=>{port=server.address().port;server.unref();ok()})})}
async function makeCam(text='S400123456'){const y4m=path.join(OUT,'cam.y4m');if(fs.existsSync(y4m))return y4m;fs.mkdirSync(OUT,{recursive:true});
  const png=path.join(OUT,'qr.png');await require('qrcode').toFile(png,text,{width:300,margin:2,errorCorrectionLevel:'H'});
  execFileSync('ffmpeg',['-loglevel','error','-y','-f','lavfi','-i','color=c=gray:s=1080x1920:d=3:r=10','-i',png,'-filter_complex','overlay=(W-w)/2:(H-h)/2','-pix_fmt','yuv420p',y4m]);return y4m}
async function openApp({camera=false,storage=null,hash="",search="",admin=false,emu=false,lang='fr',sw=false,lgt=false,fq=false,v10=false,v102=false,v103=false,v13=false,v148=false}={}){await serve();
  const args=camera?['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+await makeCam()]:[];
  const browser=await chromium.launch({args});const ctx=await browser.newContext({...devices['iPhone 13'],serviceWorkers:sw?'allow':'block',acceptDownloads:true,permissions:camera?['camera']:[]});
  await ctx.route('**/xlsx.full.min.js',r=>r.fulfill({path:path.join(NM,'xlsx/dist/xlsx.full.min.js'),contentType:'text/javascript'}));
  await ctx.route('**/qrcode-generator@1.4.4/qrcode.js',r=>r.fulfill({path:path.join(NM,'qrcode-generator/qrcode.js'),contentType:'text/javascript'}));
  await ctx.route('**/jsQR.min.js',r=>r.fulfill({path:path.join(NM,'jsqr/dist/jsQR.js'),contentType:'text/javascript'}));
  await ctx.route(/fonts\.googleapis|fonts\.gstatic|zxing-wasm|tesseract/,r=>r.abort());
  await ctx.route(/www\.gstatic\.com\/firebasejs\/[^/]+\/firebase-(app|auth|firestore)\.js/,r=>{const n=r.request().url().match(/firebase-(app|auth|firestore)\.js/)[0];r.fulfill({path:path.join(NM,'firebase',n),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})});
  if(!lgt)await ctx.addInitScript(()=>{window.__LGT=0});
  await ctx.addInitScript(()=>{window.__oldUI=1;window.__noKeep=1;window.__abl1=1});if(!v103)await ctx.addInitScript(()=>{window.__oldEcart=1});/* v10.3 : notion « écart » supprimée ; anciens tests = bouton de secours *//* v8.8 : anciens tests = « Valider avec écart » encore possible *//* v8.5 : admin replié par défaut (layout compris) ; anciens tests = ouvert (v85 remet 0) */
  if(!v148)await ctx.addInitScript(()=>{window.__dir13=1});/* v14.8 : tests d'avant = l'admin s'ouvre sur Préparer / Direct, pas sur l'Accueil */
  if(!v13)await ctx.addInitScript(()=>{window.__old13=1});/* v13.0 : anciens tests = cockpit admin et ancienne TV */
  if(!v10)await ctx.addInitScript(()=>{window.__oldRep=1});
  if(!v102)await ctx.addInitScript(()=>{window.__allPg=1});/* v10.2 : anciens tests = admin sur une seule page (sans cockpit ni menu ☰) *//* v10.0 : anciens tests = mode Réparti + 🚦 en option (case à cocher) */
  if(!fq)await ctx.addInitScript(()=>{window.__noFq=1});/* v7.22 : pas d'alerte « Firebase aujourd'hui » dans les anciens tests (inventaires de test cumulés) *//* v7.22 : journal envoyé tout de suite dans les anciens tests (l'app attend 4 min entre deux lots) */
  if(emu)await ctx.addInitScript(()=>{window.__EMU__={auth:'http://127.0.0.1:9099',host:'127.0.0.1',port:8080}});
  else await ctx.addInitScript(()=>{window.__NOLIVE__=1});/* v7.8 : pas de lecture de pub/live (base reelle) hors emulateur */
  if(storage)await ctx.addInitScript(s=>{if(!sessionStorage.__init){localStorage.setItem('inv_galia_v1',s);sessionStorage.__init=1}},JSON.stringify(storage));
  if(admin)await ctx.addInitScript(()=>sessionStorage.setItem('inv_admin','1'));
  await ctx.addInitScript(l=>{if(!sessionStorage.__lang){localStorage.setItem('inv_lang',l);sessionStorage.__lang=1}},lang);
  const page=await ctx.newPage();page.setDefaultTimeout(5000);const errors=[];page.on('pageerror',e=>{errors.push(e.message);if(process.env.ERRLOG)require('fs').appendFileSync(process.env.ERRLOG,'PAGEERROR '+(process.env.NODE_TEST_CONTEXT?'':'')+e.message+' | '+(e.stack||'').split('\n').slice(1,3).join(' ')+'\n')});
  if(process.env.ERRLOG)page.on('console',m=>{if(m.type()==='error')require('fs').appendFileSync(process.env.ERRLOG,'CONSOLE '+m.text().slice(0,300)+'\n')});/* v8.0 : relevé des erreurs JS de toute la suite (ERRLOG=fichier) */
  await page.goto(`http://localhost:${port}/index.html${search}${hash}`);await page.waitForFunction(()=>!!window.XLSX);
  return {page,browser,errors}}
async function startInventory(page,{shop,rack='',demi='',mod=''}){await page.click(`#shops >> text=${shop}`);
  if(await page.isVisible('#s-rk')){await page.selectOption('#s-rk',rack);await page.selectOption('#s-dr',demi);await page.selectOption('#s-md',mod)}
  await page.click('#b-start')}
/* v3.4 : nombre de boxes saisi avant le scan du module */
async function count(page,n){await page.waitForFunction(()=>{const v=e=>e&&e.offsetParent!==null;return v(document.getElementById('pcf'))||v(document.getElementById('precnt'))},null,{timeout:10000}).catch(()=>{});if(await page.isVisible('#pcf'))await page.evaluate(()=>window.__cf());/* v7.19 : confirmation du module */await page.fill('#precnt',String(n));await page.click('#pre-ok');await page.waitForSelector('#pre',{state:'hidden'})}
async function validateModule(page,n){if(await page.isVisible('#pre'))await count(page,n);await page.click('#b-end')}
async function typeScan(page,code){if(await page.isVisible('#pre'))await count(page,1);if(!await page.isVisible('#scan'))await page.click('#v-scan details:not(#mgl) > summary');await page.fill('#scan',code);await page.press('#scan','Enter')}
async function closeInventory(page,n){await validateModule(page,n)}
async function downloadXlsx(page,sel='#b-xls'){const [d]=await Promise.all([page.waitForEvent('download'),page.click(sel)]);const f=path.join(OUT,'dl.xlsx');fs.mkdirSync(OUT,{recursive:true});await d.saveAs(f);
  const wb=XLSX.readFile(f);const o={};for(const n of wb.SheetNames)o[n]=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true});return o}
async function downloadTo(page,sel,name){const [d]=await Promise.all([page.waitForEvent('download'),page.click(sel)]);fs.mkdirSync(OUT,{recursive:true});const f=path.join(OUT,name);await d.saveAs(f);return f}
function readXlsx(f){const wb=XLSX.readFile(f);const o={};for(const n of wb.SheetNames)o[n]=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true});return o}
module.exports={count,downloadTo,readXlsx,openApp,startInventory,typeScan,closeInventory,validateModule,downloadXlsx,makeCam};
