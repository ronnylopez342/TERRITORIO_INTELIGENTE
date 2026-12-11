/* Compara las nueve pestañas y ocho detalles contra el inventario anterior a la
 * mejora visual. Los iconos decorativos no aportan texto ni cambian los datos. */
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const baseline=JSON.parse(fs.readFileSync(path.join(root,'docs/ASI32_INVENTARIO_VISUAL_20261211.json'),'utf8'));
const server=http.createServer((req,res)=>{
 let route;try{route=decodeURIComponent((req.url||'/').split('?')[0]);}catch{return res.writeHead(400).end();}
 const file=path.resolve(root,route==='/'?'index.html':route.replace(/^\/+/,''));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 fs.stat(file,(error,stat)=>{if(error||!stat.isFile())return res.writeHead(404).end();
 const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml'};
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);});
});
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto((process.env.ASI_BASE_URL||'http://127.0.0.1:'+server.address().port)+'/#desarrollo?seccion=desarrollo-cumplimos',{waitUntil:'domcontentloaded'});
 await page.locator('.asi32-evidence-card').first().waitFor();
 let checked=0;
 async function capture(key){
   const value=await page.locator('[data-asi-body]').evaluate(el=>({
     text:el.textContent.replace(/\s+/g,' ').trim(),
     headings:[...el.querySelectorAll('h2,h3,h4')].map(x=>x.textContent.trim()),
     tables:[...el.querySelectorAll('table')].map(t=>({rows:t.rows.length,heads:[...t.querySelectorAll('th')].map(x=>x.textContent.trim())})),
     controls:[...el.querySelectorAll('button,a,summary,select,input')].map(x=>({tag:x.tagName,text:x.textContent.replace(/\s+/g,' ').trim(),href:x.getAttribute('href'),data:[...x.attributes].filter(a=>a.name.startsWith('data-')).map(a=>[a.name,a.value])})),
     details:el.querySelectorAll('details').length,
     chartValues:[...el.querySelectorAll('[style]')].map(x=>x.getAttribute('style'))
   }));
   assert.equal(crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex'),baseline.views[key].sha256,'Contenido, control o dato alterado en '+key);
   checked++;
 }
 const tabs=['inicio','ejecutivo','plan','lineas','sectores','programas','dependencias','metas','indicadores'];
 for(const tab of tabs){
   await page.locator('[data-asi-tab="'+tab+'"]').click();await capture(tab);
   if(tab==='dependencias')for(let i=0;i<8;i++){
     await page.locator('[data-asi-drill="owner"]').nth(i).click();await capture('detalle-'+i);
     await page.locator('[data-asi-tab="dependencias"]').click();
   }
 }
 assert.equal(checked,17);assert.equal(await page.locator('.asi32-nav svg').count(),9);
 assert.equal(await page.locator('.asi32-topmetrics .asi32-kpi-symbol').count(),6);
 for(const width of [1920,1440,1280,1024,768,390,320]){
   await page.setViewportSize({width,height:1000});await page.locator('[data-asi-tab="inicio"]').click();
   const geometry=()=>page.locator('.asi32-nav button').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return [r.x,r.width,r.height,r.top+scrollY];}));
   const before=await geometry();
   for(const tab of tabs.slice(1)){
     await page.locator('[data-asi-tab="'+tab+'"]').click();const after=await geometry();
     after.forEach((r,i)=>r.forEach((v,j)=>assert.ok(Math.abs(v-before[i][j])<1,'Navegación inestable en '+width+'px, '+tab)));
   }
   assert.ok(await page.locator('.asi32-nav').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Navegación desbordada en '+width);
   assert.ok(await page.locator('.asi32-nav button').evaluateAll(nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)),'Etiqueta recortada en '+width);
 }
 assert.deepEqual(errors,[]);
 console.log('PRESERVACION VISUAL ASI32: PASS; 17 vistas idénticas al inventario, seis KPI con iconos y navegación estable entre 320 y 1920px.');
 }finally{await browser.close();server.close();}
}
run().catch(error=>{console.error(error);server.close();process.exitCode=1;});
