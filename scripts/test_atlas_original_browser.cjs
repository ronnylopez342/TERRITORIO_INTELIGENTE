'use strict';
/* Regression: full Atlas JPG manifest, 246 real images, 4/20 areas,
 * unchanged KoBo metrics, selector visual and navigation in browser.
 * Optional BASE_URL=https://... for production smoke tests.
 */
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'data/atlas-original-manifest.json'),'utf8'));
const atlas=JSON.parse(fs.readFileSync(path.join(root,'data/subachoque-atlas-41.json'),'utf8'));
const official=JSON.parse(fs.readFileSync(path.join(root,'data/atlas-taxonomia-oficial.json'),'utf8'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css',
 '.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const url=decodeURIComponent((req.url||'/').split('?')[0]);
 const file=path.resolve(root,url==='/'?'index.html':url.replace(/^\/+/,''));
 if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
 fs.stat(file,(e,st)=>{
   if(e||!st.isFile())return res.writeHead(404).end('Not found');
   res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
   fs.createReadStream(file).pipe(res);
 });
});
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const locallyVerified=[];
for(const [code,record] of Object.entries(manifest.questions)){
 assert(record.views.length===6,code+' six JPGs');
 for(let i=0;i<6;i++){
  const f=path.join(root,record.views[i]);
  assert(fs.existsSync(f),code+' missing '+f);
  assert.equal(sha(fs.readFileSync(f)),record.sha256[i],code+' original JPG '+(i+1));
  locallyVerified.push(record.views[i]);
 }
 assert.equal(sha(fs.readFileSync(path.join(root,record.panel))),record.panelSha256);
}
assert.equal(locallyVerified.length,246);
assert.equal(Object.keys(manifest.questions).length,41);
assert.equal(atlas.q.length,41);
assert.deepEqual(official.dimensions.map(d=>d.areas.length),[6,6,4,4]);

async function run(){
 const external=process.env.BASE_URL?.replace(/\/$/,'');
 if(!external)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base=external||('http://127.0.0.1:'+server.address().port);
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1560,height:960}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/#data?seccion=data-encuesta',{waitUntil:'domcontentloaded',timeout:45000});
  await page.locator('#data-encuesta[data-kobo-ready="true"]').waitFor({timeout:35000});
  assert.equal(await page.locator('#k23-dims button').count(),4);
  assert.equal(await page.locator('#k23-areas button').count(),6);
  assert.equal(await page.locator('.atlas-switch-button').count(),0,'No old six-chart selector');
  assert.equal(await page.locator('#k23-chart .atlas-original-image').count(),1);
  assert.equal(await page.locator('#k23-keyfacts .k23-keyfact').count(),3);
  assert.equal(await page.locator('#k23-technical .k23-technical-paragraph').count(),4);
  assert.match(await page.locator('#k23-findings-heading').innerText(),/Interpretación técnica y metodológica/);
  const colors=await page.evaluate(()=>{
   const css=x=>getComputedStyle(document.querySelector(x)).backgroundColor;
   const chart=document.querySelector('#data-encuesta .k23-chart-panel').getBoundingClientRect();
   const meta=document.querySelector('#data-encuesta .k23-ficha-meta-panel').getBoundingClientRect();
   return {chart:css('#data-encuesta .k23-chart-panel'),meta:css('#data-encuesta .k23-ficha-meta-panel'),
    equalHeight:Math.abs(chart.height-meta.height)<3};
  });
  assert.equal(colors.chart,'rgb(255, 255, 255)','Chart background is white');
  assert.equal(colors.meta,'rgb(255, 255, 255)','Technical sheet background is white');
  assert.equal(colors.equalHeight,true,'Chart and metadata are aligned');

  const emptyRow=await page.locator('#k23-ficha-card .k23-analysis-stack').evaluate(el=>{
    const last=el.lastElementChild.getBoundingClientRect();
    const frame=el.getBoundingClientRect();
    const rows=getComputedStyle(el).gridTemplateRows.split(' ').filter(Boolean);
    return {unused:frame.bottom-last.bottom,rows:rows.length};
  });
  assert.equal(emptyRow.rows,1,'El análisis no reserva una segunda fila invisible en escritorio');
  assert(emptyRow.unused<4,'Sin espacio blanco debajo de las interpretaciones');


  async function pick(dim,area,theme,expected){
   const hash='#data?seccion=data-encuesta&dimension='+encodeURIComponent(dim)+
    '&area='+encodeURIComponent(area)+'&tema='+encodeURIComponent(theme);
   await page.evaluate(next=>{location.hash=next;},hash);
   await page.waitForFunction(code=>document.querySelector('#k23-indicator-code')?.textContent.trim()===code,
    expected,{timeout:9000});
  }
  let atlasValidated=0;
  for(const q of atlas.q){
   const loc=official.atlasBindings[q[0]];
   await pick(loc.dimension,loc.area,'atlas-'+q[0],q[0]);
   const img=page.locator('#k23-atlas-image');
   assert.equal(await img.count(),1,'One JPG for '+q[0]);
   const src=await img.getAttribute('src');
   assert(manifest.questions[q[0]].views.includes(src),q[0]+' source JPG unchanged');
   await img.evaluate(img=>img.decode());
   assert((await img.evaluate(img=>img.naturalWidth))>50,q[0]+' image decoded');
   assert.equal(await page.locator('#k23-keyfacts .k23-keyfact').count(),3);
   assert.equal(await page.locator('#k23-technical .k23-technical-paragraph').count(),4);
   assert.equal(await page.locator('#k23-chart .atlas-switch-button').count(),0);
   atlasValidated++;
  }
  // KoBo original aggregates remain independent from the Atlas and are
  // represented by one chart created directly from published counts.
  const zlib=require('node:zlib');
  const compressed=fs.readFileSync(path.join(root,'data/caracterizacion-kobo-2026-agregados.gz.b64'),'utf8');
  const kobo=JSON.parse(zlib.gunzipSync(Buffer.from(compressed.replace(/\s+/g,''),'base64')).toString());
  let koboValidated=0;
  for(const d of kobo.dimensiones){
   for(const a of d.areas){
    for(const t of a.temas){
     const areaId=d.id==='percepcion'?official.legacyKoboAreaMap[t.id]:a.id;
     for(let i=0;i<t.metrics.length;i++){
      const m=t.metrics[i];
      const hash='#data?seccion=data-encuesta&dimension='+d.id+'&area='+areaId+
       '&tema='+t.id+(i?'&indicador='+i:'');
      await page.evaluate(v=>{location.hash=v;},hash);
      await page.waitForFunction(value=>document.querySelector('#k23-metric-title')?.textContent===value,
       m.title,{timeout:10000});
      const graphs=await page.locator('#k23-chart .k23-one-chart-bars,#k23-chart .k23-no-published').count();
      assert.equal(graphs,1,t.id+' has one principal chart or explicit empty state');
      assert.equal(await page.locator('#k23-keyfacts .k23-keyfact').count(),3);
      assert.equal(await page.locator('#k23-technical .k23-technical-paragraph').count(),4);
      assert.equal(await page.locator('#k23-chart img').count(),0,'KoBo not mislabeled as Atlas original');
      koboValidated++;
     }
    }
   }
  }
  assert.equal(atlasValidated,41);
  assert.equal(koboValidated,49);
  await pick(official.atlasBindings.G13.dimension,official.atlasBindings.G13.area,'atlas-G13','G13');
  await page.locator('.atlas-image-open').click();
  assert.equal(await page.locator('#k23-atlas-dialog').evaluate(el=>el.open),true,'JPG zoom');
  await page.locator('[data-atlas-close]').click();
  assert.equal(await page.locator('#k23-atlas-dialog').evaluate(el=>el.open),false,'Close zoom');
  const mobile=await browser.newPage({viewport:{width:390,height:844}});
  mobile.on('pageerror',e=>errors.push(e.message));
  await mobile.goto(base+'/#data?seccion=data-encuesta',{waitUntil:'domcontentloaded'});
  await mobile.locator('#data-encuesta[data-kobo-ready="true"]').waitFor({timeout:35000});
  const dimsBox=await mobile.locator('#k23-ficha-card').boundingBox();
  const imgBox=await mobile.locator('#k23-chart img.atlas-original-image').boundingBox();
  assert(imgBox.width<=dimsBox.width+2,'Original image fits responsive sheet');
  assert.equal(await mobile.locator('#k23-keyfacts .k23-keyfact').count(),3);
  assert.deepEqual(errors,[],'No JS page errors');
  await mobile.close();await page.close();
  console.log('ATLAS + KOBO UNIFIED E2E PASS: 246 original JPG hashes, 41 single Atlas views, 49 KoBo charts, four dimensions, responsive');
 }finally{
  await browser.close();
  if(server.listening)server.close();
 }
}
run().catch(e=>{console.error('ATLAS UNIFIED TEST FAIL',e.stack||e);server.close();process.exit(1)});
