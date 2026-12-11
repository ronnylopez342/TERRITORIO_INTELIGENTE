'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),screenshots=path.join(root,'screenshots');
const baseline=JSON.parse(fs.readFileSync(path.join(root,'docs/ASI32_INVENTARIO_OSCURO_20261211.json'),'utf8'));
const server=http.createServer((req,res)=>{
 let route;try{route=decodeURIComponent((req.url||'/').split('?')[0]);}catch{return res.writeHead(400).end();}
 const file=path.resolve(root,route==='/'?'index.html':route.replace(/^\+|^\/+/,''));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 fs.stat(file,(error,stat)=>{if(error||!stat.isFile())return res.writeHead(404).end();
 const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml'};
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);});
});
// Comprueba superficies y contraste de texto sobre fondos efectivos. No sustituye
// la inspección visual: se excluyen medios originales y rellenos de las series.
function inspectDark(root){
 const rgb=v=>v.match(/[\d.]+/g)?.map(Number)||[0,0,0,0];
 const lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
 const bright=[],contrast=[];
 outer:for(const el of [root,...root.querySelectorAll('*')]){
  const css=getComputedStyle(el),rect=el.getBoundingClientRect();
  if(!rect.width||!rect.height||css.visibility==='hidden'||css.display==='none'||el.closest('svg,img,canvas,video'))continue;
  for(let parent=el.parentElement;parent&&parent!==root.parentElement;parent=parent.parentElement){
   const ps=getComputedStyle(parent),pr=parent.getBoundingClientRect();
   if(/auto|scroll|hidden|clip/.test(ps.overflowX)&&(rect.right<=pr.left||rect.left>=pr.right))continue outer;
   if(/auto|scroll|hidden|clip/.test(ps.overflowY)&&(rect.bottom<=pr.top||rect.top>=pr.bottom))continue outer;
  }
  const bg=rgb(css.backgroundColor),series=el.matches('.asi32-fill,.asi32-owner-bar,.asi32-dot,.asi32-owner-legend i,.asi32-vtrack>span');
  if(!series&&(bg[3]??1)>.95&&lum(bg)>.55&&rect.width*rect.height>250&&!(bg[0]>180&&bg[1]>130&&bg[2]<140))bright.push(el.tagName+'.'+el.className+' '+css.backgroundColor);
  if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||el.matches(':disabled'))continue;
  const fg=rgb(css.color);let background=[6,43,58],node=el;const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  while(node&&node!==root.parentElement){const style=getComputedStyle(node),box=node.getBoundingClientRect(),c=rgb(style.backgroundColor);if((c[3]??1)>.95&&((x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom)||node===root)){background=c;break;}node=node.parentElement;}
  const ratio=(Math.max(lum(fg),lum(background))+.05)/(Math.min(lum(fg),lum(background))+.05),size=parseFloat(css.fontSize),large=size>=24||(size>=18.66&&Number(css.fontWeight)>=700);
  if(ratio<(large?3:4.5)-.05)contrast.push({text:el.textContent.trim().slice(0,75),color:css.color,background,ratio:+ratio.toFixed(2)});
 }
 return {bright,contrast};
}
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});
 try{
 const base=process.env.ASI_BASE_URL||'http://127.0.0.1:'+server.address().port,page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));fs.mkdirSync(screenshots,{recursive:true});
 await page.goto(base+'/#desarrollo?seccion=desarrollo-cumplimos',{waitUntil:'domcontentloaded'});await page.locator('.asi32-evidence-card').first().waitFor();
 const audit=async(label,selector='[data-asi32-root]')=>{const r=await page.locator(selector).evaluate(inspectDark);assert.deepEqual(r.bright,[],label+': superficie clara');assert.deepEqual(r.contrast,[],label+': contraste insuficiente');};
 async function preserve(key){
  const v=await page.locator('[data-asi-body]').evaluate(el=>({text:el.textContent.replace(/\s+/g,' ').trim(),headings:[...el.querySelectorAll('h2,h3,h4')].map(x=>x.textContent.trim()),tables:[...el.querySelectorAll('table')].map(t=>({rows:t.rows.length,heads:[...t.querySelectorAll('th')].map(x=>x.textContent.trim())})),controls:[...el.querySelectorAll('button,a,summary,select,input')].map(x=>({tag:x.tagName,text:x.textContent.replace(/\s+/g,' ').trim(),href:x.getAttribute('href'),data:[...x.attributes].filter(a=>a.name.startsWith('data-')).map(a=>[a.name,a.value])})),details:el.querySelectorAll('details').length,chartValues:[...el.querySelectorAll('[style]')].map(x=>x.getAttribute('style'))}));
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex'),baseline.views[key],key+': contenido o datos alterados');
  await page.locator('[data-asi-body]').evaluate(el=>el.querySelectorAll('details').forEach(d=>d.open=true));await audit(key);
 }
 for(const tab of ['inicio','ejecutivo','plan','lineas','sectores','programas','dependencias','metas','indicadores']){
  await page.locator('[data-asi-tab="'+tab+'"]').click();await preserve(tab);
  if(tab==='inicio'){await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:path.join(screenshots,'asi32-dark-inicio-desktop.png')});}
  if(tab==='dependencias')for(let i=0;i<8;i++){await page.locator('[data-asi-drill="owner"]').nth(i).click();await preserve('detalle-'+i);await page.locator('[data-asi-tab="dependencias"]').click();}
 }
 assert.equal(await page.locator('[data-asi-tab="indicadores"]').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 208, 47)');
 assert.equal(await page.locator('[data-asi-tab="indicadores"] span').evaluate(el=>getComputedStyle(el).color),'rgb(6, 43, 58)');
 for(const width of [768,390]){await page.setViewportSize({width,height:844});await audit('responsive '+width);}
 await page.setViewportSize({width:1440,height:1000});
 // Todas las consultas originales, incluida la fuente independiente 2026 3T.
 for(let i=0;i<16;i++){
  await page.locator('.asi32-source-coverage [data-ti32-sheet="'+i+'"]').click();
  await page.locator('.asi32-source-dialog').evaluate(el=>el.querySelectorAll('details').forEach(d=>d.open=true));await audit('hoja matriz '+i,'.asi32-source-dialog');
  await page.keyboard.press('Escape');
 }
 await page.locator('[data-pa-source-year="2026"]').click();await page.locator('.pa-source-dialog [data-source-book]').waitFor();
 for(const [id,count]of [['2026',5],['2025',4],['cuatrienio',15]]){
  await page.locator('[data-source-book]').selectOption(id);await page.waitForFunction(count=>document.querySelectorAll('[data-source-sheet] option').length===count,count);
  for(let i=0;i<count;i++){await page.locator('[data-source-sheet]').selectOption(String(i));await audit('Excel '+id+' hoja '+i,'.pa-source-dialog');}
 }
 await page.locator('[data-source-search]').fill('texto inexistente 987654321');await audit('búsqueda vacía','.pa-source-dialog');
 await page.screenshot({path:path.join(screenshots,'asi32-dark-excel.png')});await page.locator('[data-source-close]').click();
 await page.locator('[data-asi-tab="inicio"]').click();await page.locator('[data-asi-search]').focus();
 assert.equal(await page.locator('[data-asi-search]').evaluate(el=>getComputedStyle(el).outlineColor),'rgb(255, 208, 47)');
 await page.locator('[data-asi-tab="ejecutivo"]').hover();await audit('hover');
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:path.join(screenshots,'asi32-dark-inicio-mobile.png')});
 // La misma ventana mantiene el aspecto original al abrirse desde Plan de Acción.
 await page.locator('[data-asi-go-plan]').first().click();await page.locator('#desarrollo-accion [data-pa-source-open]').click();
 assert.equal(await page.locator('.pa-source-dialog').evaluate(el=>el.classList.contains('asi32-source-dark')),false);
 assert.equal(await page.locator('.pa-source-dialog').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');await page.keyboard.press('Escape');
 // Un error de consulta tampoco recupera los fondos claros de la ventana compartida.
 const failure=await browser.newPage({viewport:{width:1440,height:1000}});
 await failure.route('**/data/plan-fuentes-manifest.json',route=>route.fulfill({status:503,body:'Unavailable'}));
 await failure.goto(base+'/#desarrollo?seccion=desarrollo-cumplimos',{waitUntil:'domcontentloaded'});await failure.locator('[data-pa-source-year="2026"]').waitFor();
 await failure.locator('[data-pa-source-year="2026"]').click();await failure.locator('.pa-source-dialog [role="alert"]').waitFor();
 const failed=await failure.locator('.pa-source-dialog').evaluate(inspectDark);assert.deepEqual(failed,{bright:[],contrast:[]});await failure.close();
 assert.deepEqual(errors,[]);
 console.log('TEMA OSCURO ASI32: PASS; 17 vistas idénticas, 16 consultas de fuente, 24 hojas de Excel, contraste de texto, foco, móvil, error y aislamiento de Plan de Acción.');
 }finally{await browser.close();server.close();}
}
run().catch(error=>{console.error(error);server.close();process.exitCode=1;});
