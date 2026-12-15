'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),baseline=require('../docs/INVENTARIO_TEMA_GLOBAL_20261211.json');
const server=http.createServer((req,res)=>{let route;try{route=decodeURIComponent((req.url||'/').split('?')[0]);}catch{return res.writeHead(400).end();}const file=path.resolve(root,route==='/'?'index.html':route.replace(/^\/+/,''));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();fs.stat(file,(e,s)=>{if(e||!s.isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.pdf':'application/pdf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);});});
async function run(){await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{const page=await browser.newPage({viewport:{width:1440,height:1000}}),base=process.env.TI_BASE_URL||'http://127.0.0.1:'+server.address().port;
 await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForTimeout(500);
 const header = page.locator('#siteHeader');
 const login = header.getByRole('button', {name:'LOGIN', exact:true});
 const search = header.getByRole('button', {name:'Buscar en Territorio Inteligente'});
 await page.waitForFunction(() => getComputedStyle(document.querySelector('#siteHeader')).backgroundColor === 'rgba(6, 43, 58, 0.68)');
 assert.equal(await header.locator('img').count(), 0, 'encabezado sin logotipo');
 const navigation = await header.getByRole('navigation').boundingBox();
 assert.ok(Math.abs(navigation.x + navigation.width / 2 - 720) < 2, 'menú centrado');
 assert.ok((await login.boundingBox()).x > navigation.x + navigation.width, 'LOGIN a la derecha del menú');
 assert.ok((await search.boundingBox()).x > (await login.boundingBox()).x, 'búsqueda a la derecha de LOGIN');
 await page.evaluate(() => window.scrollTo(0, 500));
 await page.waitForFunction(() => getComputedStyle(document.querySelector('#siteHeader')).backgroundColor === 'rgb(6, 43, 58)');
 await login.click();
 await page.waitForURL('**/#login');
 await header.getByRole('button', {name:'Home', exact:true}).click();
 await page.waitForURL('**/#home');
 await page.waitForFunction(() => getComputedStyle(document.querySelector('#siteHeader')).backgroundColor === 'rgba(6, 43, 58, 0.68)');

 for(const [route,hash]of Object.entries(baseline.views)){
  await page.goto(base+'/#'+route,{waitUntil:'domcontentloaded'});await page.waitForTimeout(250);
  const active=page.locator('.app-view.active');assert.equal(await active.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(6, 43, 58)',route+': fondo común');
  const snapshot=await active.evaluate(root=>{const copy=root.cloneNode(true);copy.querySelectorAll('[hidden],.ti-ed-map,.leaflet-container,video').forEach(e=>e.remove());return{text:copy.textContent.replace(/\s+/g,' ').trim(),controls:[...copy.querySelectorAll('button,a,input,select,summary')].map(e=>[e.tagName,e.getAttribute('href'),e.getAttribute('type'),e.textContent.replace(/\s+/g,' ').trim()]),tables:[...copy.querySelectorAll('table')].map(e=>e.rows.length)};});
  for(const control of snapshot.controls)if(control[1]?.startsWith(base))control[1]=control[1].slice(base.length);
  const actual=crypto.createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
  if(actual!==hash){fs.mkdirSync(path.join(root,'screenshots'),{recursive:true});fs.writeFileSync(path.join(root,'screenshots/platform-snapshot-failure.json'),JSON.stringify({route,snapshot},null,2));}
  assert.equal(actual,hash,route+': contenido alterado');
 }
 assert.equal(await page.locator('#siteHeader').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(6, 43, 58)');
 await page.goto(base+'/#desarrollo?seccion=desarrollo-accion',{waitUntil:'domcontentloaded'});await page.locator('[data-pa-tab]').first().waitFor();
 for(const tab of await page.locator('[data-pa-tab]').evaluateAll(es=>es.map(e=>e.dataset.paTab))){await page.locator('[data-pa-tab="'+tab+'"]').click();assert.equal(await page.locator('#desarrollo-accion').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(6, 43, 58)');}
 for(const route of ['home','data?seccion=data-conoce','data?seccion=data-subachoque','data?seccion=data-encuesta','data?seccion=data-explorando','desarrollo?seccion=desarrollo-conoce','desarrollo?seccion=desarrollo-accion','cumplimiento?seccion=cumplimiento-proyectos','politicas']){
  await page.setViewportSize({width:390,height:844});await page.goto(base+'/#'+route,{waitUntil:'domcontentloaded'});assert.equal(await page.locator('.app-view.active').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(6, 43, 58)');
 }
 fs.mkdirSync(path.join(root,'screenshots'),{recursive:true});await page.screenshot({path:path.join(root,'screenshots/platform-petroleum-mobile.png')});
 console.log('TEMA GLOBAL: PASS; 33 vistas conservan contenido y azul petróleo, diez pestañas Plan de Acción y nueve recorridos móviles.');
 }finally{await browser.close();server.close();}}
run().catch(e=>{console.error(e);server.close();process.exitCode=1;});
