'use strict';
// Data Subachoque: three horizontal indicator cards per page, full-grid toggle and detail below.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const records=JSON.parse(fs.readFileSync(path.join(root,'data/fichas-2026-validadas.json'),'utf8')).records.filter(r=>r.available);
const mimes={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const u=decodeURIComponent((req.url||'/').split('?')[0]),file=path.resolve(root,u==='/'?'index.html':u.replace(/^\/+/,''));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 fs.stat(file,(err,s)=>{
  if(err||!s.isFile())return res.writeHead(404).end('Missing');
  res.writeHead(200,{'Content-Type':mimes[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
 });
});
const cardIds=async panel=>panel.locator('.ds5-related-card').evaluateAll(nodes=>nodes.map(n=>n.dataset.ds5Indicator));
(async()=>{
 let base=process.env.BASE_URL?.replace(/\/$/,'');
 if(!base)await new Promise(done=>server.listen(0,'127.0.0.1',()=>{base='http://127.0.0.1:'+server.address().port;done()}));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const width of [1600,1050,750,390]){
   const page=await browser.newPage({viewport:{width,height:990}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/#data?seccion=data-subachoque&dimension=institucional',{waitUntil:'domcontentloaded'});
   const container=page.locator('#data-subachoque');
   await container.locator('[data-ready="true"]').count();
   await page.locator('#data-subachoque[data-ready="true"]').waitFor({timeout:45000});
   const panel=container.locator('.ds5-related');
   assert.equal(await panel.count(),1);
   assert.equal(await panel.locator('.ds5-related-card').count(),3,'Only three indicator cards at once');
   assert.equal(await container.locator('#ds5-ficha-card').isVisible(),false,'No automatic detail selection');
   assert.match(await panel.locator('.ds5-related-heading small').innerText(),/21 indicadores/);
   assert.equal(await panel.locator('.ds5-related-card .ds5-related-ref').count(),3,'Three GRA codes');
   assert.equal(await panel.locator('.ds5-related-card .ds5-related-name').count(),3,'Three titles');
   assert.equal(await panel.locator('.ds5-related-card .ds5-related-description').count(),3,'Three descriptions');
   assert.equal(await panel.locator('.ds5-related-measure,.ds5-related-meta,.ds5-related-spark,.ds5-related-card-icon,.ds5-related-filters').count(),0,'No values, vigencias, mini graphs, icons or category filters');
   const first=await cardIds(panel);
   assert.equal(new Set(first).size,3);
   assert.equal(await panel.locator('.ds5-related-arrow[data-ds5-related-page="-1"]').isDisabled(),true);
   assert.equal(await panel.locator('.ds5-related-arrow[data-ds5-related-page="1"]').isEnabled(),true);
   assert.equal(await panel.locator('.ds5-related-page-label').innerText(),'1–3 de 21');
   const toolbar=panel.locator('.ds5-related-toolbar');
   assert.equal(await toolbar.count(),1,'Single toolbar above the cards');
   assert.equal(await panel.locator('.ds5-related-actions').count(),0,'No bottom Ver todos action');
   assert.equal(await toolbar.locator('.ds5-related-show-all').innerText(),'Ver todos los 21 indicadores');
   assert.equal(await toolbar.locator('.ds5-related-pagination').count(),1,'Counter and arrows before Ver todos');
   const controlsGeometry=await toolbar.evaluate(node=>{
     const nav=node.querySelector('nav.ds5-related-pagination').getBoundingClientRect();
     const all=node.querySelector('button.ds5-related-show-all').getBoundingClientRect();
     const cards=node.closest('.ds5-related').querySelector('.ds5-related-card').getBoundingClientRect();
     return {navRight:nav.right,navBottom:nav.bottom,allLeft:all.left,allTop:all.top,allRight:all.right,allBottom:all.bottom,cardsTop:cards.top};
   });
   assert.ok(controlsGeometry.allLeft>=controlsGeometry.navRight-3 || controlsGeometry.allTop>=controlsGeometry.navBottom-2,'Ver todos appears after arrows, including mobile wrap');
   assert.ok(controlsGeometry.allBottom<=controlsGeometry.cardsTop+2,'Ver todos stays above cards');
   assert.ok(controlsGeometry.allRight<=width+2,'No toolbar overflow at '+width);
   const tops=await panel.locator('.ds5-related-card').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().top));
   assert.ok(tops.every(t=>Math.abs(t-tops[0])<3),'Cards stay in one horizontal row at '+width);
   await panel.locator('.ds5-related-arrow[data-ds5-related-page="1"]').click();
   const second=await cardIds(panel);
   assert.equal(second.length,3);
   assert.ok(second.every(x=>!first.includes(x)),'Arrows advance three, never overlap');
   assert.equal(await panel.locator('.ds5-related-page-label').innerText(),'4–6 de 21');
   await panel.locator('.ds5-related-arrow[data-ds5-related-page="-1"]').click();
   assert.deepEqual(await cardIds(panel),first,'Back arrow restores first three');
   await panel.locator('.ds5-related-show-all').click();
   assert.equal(await panel.locator('.ds5-related-card').count(),21,'Full grid has 21 available indicators');
   assert.equal(await panel.evaluate(el=>el.classList.contains('is-expanded')),true);
   assert.equal(await panel.locator('.ds5-related-arrow').count(),0,'No arrows in full grid');
   assert.equal(await panel.locator('.ds5-related-toolbar .ds5-related-show-all').innerText(),'Volver al carrusel','Return action remains at top');
   const allIds=await cardIds(panel);
   assert.equal(new Set(allIds).size,21,'Unique indicators');
   assert.deepEqual(new Set(allIds),new Set(records.filter(r=>r.dim==='institucional'&&r.areaCode==='4.1').map(r=>r.id)));
   const selected=allIds[7];
   await panel.locator('[data-ds5-indicator="'+selected+'"]').click();
   assert.equal(await container.locator('#ds5-ficha-card').isVisible(),true,'Detail opens under cards');
   assert.equal(await container.locator('#ds5-title').innerText(),records.find(r=>r.id===selected).name);
   assert.equal(await panel.locator('.ds5-related-card.is-current').count(),1);
   await panel.locator('.ds5-related-show-all').click();
   assert.equal(await panel.locator('.ds5-related-card').count(),3,'Collapse back to three');
   assert.equal(await panel.locator('.ds5-related-card.is-current').count(),1,'Selected indicator remains in visible page');
   assert.deepEqual(errors,[],'No page errors at '+width);
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:1500,height:950}});
  await page.goto(base+'/#data?seccion=data-subachoque&dimension=institucional',{waitUntil:'domcontentloaded'});
  const content=page.locator('#data-subachoque');
  await page.locator('#data-subachoque[data-ready="true"]').waitFor({timeout:45000});
  const found=new Set();let areas=0;
  for(const dim of ['institucional','economica','ambiental','social']){
   await content.locator('[data-ds5-dim="'+dim+'"]').click();
   const areaIds=await content.locator('[data-ds5-area]').evaluateAll(nodes=>nodes.map(n=>n.dataset.ds5Area));
   for(const areaId of areaIds){
    await content.locator('[data-ds5-area="'+areaId+'"]').click();
    const panel=content.locator('.ds5-related');
    const n=Number((await panel.locator('.ds5-related-heading small').innerText()).match(/(\d+)/)[1]);
    assert.equal(await panel.locator('.ds5-related-card').count(),Math.min(3,n));
    if(n>3){
     assert.equal(await panel.locator('.ds5-related-toolbar .ds5-related-show-all').innerText(),
       'Ver todos los '+n+' indicadores','Dynamic total in '+dim+'/'+areaId);
     await panel.locator('.ds5-related-show-all').click();
    }else{
     assert.equal(await panel.locator('.ds5-related-show-all').count(),0,'No redundant button for '+n+' indicators');
    }
    const ids=await cardIds(panel);
    assert.equal(ids.length,n,'Complete catalogue '+dim+'/'+areaId);
    for(const id of ids){assert(!found.has(id),'Repeated across areas '+id);found.add(id);}
    areas++;
   }
  }
  assert.equal(found.size,319,'No loss of published indicators');
  assert.deepEqual(found,new Set(records.map(r=>r.id)));
  await page.goto(base+'/#data?seccion=data-encuesta',{waitUntil:'domcontentloaded'});
  await page.locator('#data-encuesta[data-kobo-ready="true"]').waitFor({timeout:35000});
  await page.close();
  console.log('CAROUSEL_3_PASS: four widths, three per page, full grid, selected detail, 319 indicators, '+areas+' areas; KoBo unchanged.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e.stack||e);server.close();process.exit(1)});
