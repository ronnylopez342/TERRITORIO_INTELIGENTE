'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent((req.url||'/').split('?')[0]);
 const f=path.resolve(root,pathname==='/'?'index.html':pathname.replace(/^\/+/,''));
 if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
 fs.stat(f,(e,s)=>{if(e||!s.isFile())return res.writeHead(404).end('Not found');
  res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);
 });
});
(async()=>{
 let base=(process.env.BASE_URL||'').replace(/\/$/,'');
 if(!base){await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;}
 const source=JSON.parse(fs.readFileSync(path.join(root,'data/fichas-2026-consolidadas.json')));
 assert.equal(source.records.length,341);
 assert.equal(source.records.filter(r=>r.available).length,319);
 assert.equal(source.records.filter(r=>!r.available).length,22);
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 let checks=0;
 try{
  for(const width of [1648,1190,820,390]){
   const page=await browser.newPage({viewport:{width,height:960}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/#data?seccion=data-subachoque&dimension=institucional',{waitUntil:'domcontentloaded',timeout:45000});
   await page.locator('#data-subachoque[data-ready="true"]').waitFor({timeout:30000});
   const root=page.locator('#data-subachoque');
   assert.equal(await root.locator('#ds5-ficha-card').isVisible(),false,'No automatic indicator selection');
   await root.locator('.ds5-related-card').first().click();
   assert.equal(await root.locator('.k23-dim').count(),4,'four dimensions');
   assert.match(await root.locator('.k23-dim').nth(3).innerText(),/Institucional/);
   assert.equal(await root.locator('.k23-area').filter({hasText:'Gobierno Territorial'}).count(),1);
   assert.equal(await root.locator('.ds5-kpi').count(),3,'three metric cards');
   assert.equal(await root.locator('.ds5-chart-card').count(),1);
   assert.equal(await root.locator('.ds5-meta-card').count(),1);
   assert.equal(await root.locator('.ds5-findings').count(),1);
   assert.equal(await root.locator('.ds5-analysis').count(),1);
   assert.equal(await root.locator('.ds5-pdf-button').count(),1);
   // La ficha seleccionada es clara en las cuatro anchuras y el carrusel
   // permanece azul. No cambian los valores ni las categorías de las fuentes.
   const palette=await root.evaluate(el=>{
    const css=sel=>getComputedStyle(el.querySelector(sel));
    return {
     sheet:css('#ds5-ficha-card').backgroundColor,
     chart:css('#ds5-ficha-card .ds5-chart-card').backgroundColor,
     technical:css('#ds5-ficha-card .ds5-meta-card').backgroundColor,
     kpi:css('#ds5-ficha-card .ds5-kpi').backgroundImage,
     title:css('#ds5-title').color,
     chartTitle:css('#ds5-ficha-card .ds5-chart-head h3').color,
     chartYear:css('#ds5-ficha-card .ds5-graph-year').fill,
     related:css('.ds5-related-card').backgroundImage
    };
   });
   const lightRgb=color=>{
    const values=[...String(color).matchAll(/\d+(?:\.\d+)?/g)].map(m=>Number(m[0]));
    return values.length>=3&&values[0]>=220&&values[1]>=230&&values[2]>=235;
   };
   assert(lightRgb(palette.sheet),'Ficha completa en fondo blanco suave: '+JSON.stringify(palette));
   assert(lightRgb(palette.chart),'Gráfica sobre fondo blanco: '+JSON.stringify(palette));
   assert(lightRgb(palette.technical),'Tabla técnica sobre fondo blanco: '+JSON.stringify(palette));
   assert(/gradient/i.test(palette.kpi),'KPI with light blue treatment');
   assert(!lightRgb(palette.title)&&!lightRgb(palette.chartTitle)&&!lightRgb(palette.chartYear),
     'Text and chart-year labels use dark ink on the light panels');
   assert(/gradient/i.test(palette.related),'Carrusel permanece en estética azul oscuro');
   assert.equal(await root.locator('#ds5-title').innerText(),'Índice de Desempeño Institucional (IDI)');
   const id=await root.locator('#ds5-kpis').innerText();
   const description=await root.locator('#ds5-subtitle').innerText();
   assert.match(description,/Qué mide:.*Cómo se obtiene:.*Cómo leerlo:/s,'Tres niveles de explicación');
    assert.match(description,/Modelo Integrado de Planeación y Gestión.*Formulario Único de Reporte de Avances de la Gestión/s,'Siglas explicadas');
    assert.match(description,/0 a 100 puntos/,'Escala específica del IDI');
    const paragraphs=await root.locator('#ds5-subtitle .ds5-explanation-paragraph').count();
    assert.equal(paragraphs,3,'Introducción en tres párrafos');
    const header=await root.locator('.ds5-ficha-heading').evaluate(el=>{
      const description=el.querySelector('.ds5-heading-description').getBoundingClientRect();
      const pdf=el.querySelector('#ds5-download').getBoundingClientRect();
      const section=el.getBoundingClientRect();
      return {descriptionRight:description.right,descriptionTop:description.top,pdfLeft:pdf.left,pdfBottom:pdf.bottom,sectionRight:section.right};
    });
    if(width>=991)assert(header.descriptionRight>header.pdfLeft+10,'El párrafo aprovecha el ancho situado bajo el botón de descarga');
    assert(header.descriptionRight<=header.sectionRight+3,'La descripción no desborda su contenedor');
   assert.doesNotMatch(description,/2025|87,9/);
   const simple=await root.locator('#ds5-interpretation').innerText();
   assert.match(simple,/2025.*87,9 puntos.*2024.*subió 18 puntos/,'lectura clara basada en el último dato');
   assert.doesNotMatch(simple,/regresión|R²|mínimos cuadrados/,'lectura ciudadana sin tecnicismos');
   const technical=root.locator('#ds5-findings-root');
   assert.match(await technical.locator('h3').innerText(),/Interpretación técnica y metodológica/);
   assert.equal(await technical.locator('.ds5-technical-paragraph').count(),5,'cinco apartados para seis observaciones');
   const technicalText=await technical.innerText();
   assert.match(technicalText,/Cobertura y continuidad.*2020.*2025/s);
   assert.match(technicalText,/Ajuste lineal descriptivo.*R²/s);
   assert.doesNotMatch(technicalText,/Principales hallazgos/);
   assert.equal(await root.locator('.ds5-meta-card,.ds5-analysis,.ds5-findings').evaluateAll(
     sections=>sections.filter(section=>section.getClientRects().length).length
   ),3,'technical sheet, interpretation and findings are visible');
   assert.match(id,/\+18 puntos/,'absolute yearly increase 2024 to 2025');
   assert.match(id,/Último valor \(2025\)\s+87,9 puntos/,'latest IDI observation');
   assert.equal(await root.locator('.ds5-kpi-icon svg').count(),3,'three distinct KPI icons');
   assert.match(id,/Variación 2024 → 2025\s+\+18 puntos/,'comparison uses adjacent years');
   assert.match(id,/Actualización\s+Ficha actualizada en 2026/,'source update');
   assert.ok(await root.locator('#ds5-kpis').evaluate(el=>el.nextElementSibling.id==='ds5-dual'));
   assert.deepEqual(await root.locator('.ds5-graph-tick').allTextContents(),['0','25','50','75','100']);
   assert.match(await root.locator('#ds5-dual').innerText(),/Departamento Administrativo de la Función Pública/);
   assert.match(await root.locator('#ds5-dual').innerText(),/2026/);
   assert.match(await root.locator('#ds5-related-root').innerText(),/Política/);
   assert.equal(await root.locator('.ds5-chart-frame svg').count(),1);
   assert.equal(await root.locator('#ds5-code').innerText(),'GRA-IN-002','standard GRA code in header');
   const g=await page.evaluate(()=>{
    const card=document.querySelector('#data-subachoque .ds5-ficha-card').getBoundingClientRect();
    const chart=document.querySelector('#data-subachoque .ds5-chart-card').getBoundingClientRect();
    const meta=document.querySelector('#data-subachoque .ds5-meta-card').getBoundingClientRect();
    const tab=document.querySelector('#data-subachoque .ds5-dims').getBoundingClientRect();
    return {card:{left:card.left,right:card.right},chart:{left:chart.left,right:chart.right,height:chart.height},meta:{left:meta.left,right:meta.right,height:meta.height},tabs:{left:tab.left,right:tab.right}};
   });
   for(const r of [g.card,g.chart,g.meta,g.tabs])assert(r.left>=-2&&r.right<=width+2,'No overflow '+width+' '+JSON.stringify(r));
   assert.ok(Math.abs((g.chart.right-g.chart.left)-(g.meta.right-g.meta.left))<1,'equal chart and sheet widths');
   if(width>=991)assert.ok(Math.abs(g.chart.height-g.meta.height)<=2,
     'chart and indicator sheet must have the same height: '+JSON.stringify(g));
   const insights=await root.locator('.ds5-analysis,.ds5-findings').evaluateAll(sections=>
    sections.map(section=>section.getBoundingClientRect().width)
   );
   assert.ok(Math.abs(insights[0]-insights[1])<1,'equal interpretation and findings widths');
   // Institutional source is authoritative; dimension 4 in 2.3 is perception.
   await root.locator('.k23-dim').nth(0).click();
   assert.match(await root.locator('.k23-dim.active').innerText(),/Social/);
   await root.locator('.k23-dim').nth(2).click();
   assert.match(await root.locator('.k23-dim.active').innerText(),/Ambiental/);
   await root.locator('.k23-dim').nth(3).click();
   assert.match(await root.locator('.k23-dim.active').innerText(),/Institucional/);
   assert.equal(await root.locator('button.k23-topic[disabled]').count(),0,'no dark disabled category tabs');
   assert.equal(await root.locator('button.k23-area[disabled]').count(),0,'no dark disabled area tabs');
   const availableTopicCount=await root.locator('button.k23-topic').count();
   assert(availableTopicCount>=1,'there is at least one valid category');
   if(width===1648){
    await root.screenshot({path:'/tmp/data-subachoque-fichas-desktop.png',fullPage:false});
    const pdf=await page.pdf({path:'/tmp/data-subachoque-idi.pdf',format:'A4',printBackground:true});
    assert(pdf.length>10000,'PDF from printed indicator fiche');
    assert(pdf.subarray(0,4).toString()==='%PDF');
   }
   if(width===390)await root.screenshot({path:'/tmp/data-subachoque-fichas-mobile.png',fullPage:false});
   assert.deepEqual(errors,[],'No page errors on '+width);
   checks++;
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:1366,height:950}});
  await page.goto(base+'/#data?seccion=data-subachoque&dimension=economica',{waitUntil:'domcontentloaded'});
  await page.locator('#data-subachoque[data-ready="true"]').waitFor({timeout:30000});
  const r=page.locator('#data-subachoque');
  await r.locator('#ds5-search').fill('Recaudo del impuesto predial municipal');
  const matches=r.locator('#ds5-results .ds5-search-result');
  assert((await matches.count())>=1,'Imported Hacienda indicator indexed globally');
  await matches.first().click();
  assert.match(await r.locator('#ds5-title').innerText(),/predial/i);
  assert.equal(await r.locator('.ds5-chart-card').count(),1);
  assert.equal(await r.locator('.ds5-kpi').count(),3);
  const val=await r.locator('#ds5-kpis').innerText();assert.match(val,/2026|2025/);
  await page.goto(base+'/#data?seccion=data-encuesta',{waitUntil:'domcontentloaded'});
  await page.locator('#data-encuesta[data-kobo-ready="true"]').waitFor({timeout:30000});
  assert.match(await page.locator('#data-encuesta .k23-dim').nth(3).innerText(),/Percepci[oó]n ciudadana/i);
  await page.close();
  console.log('DATA SUBACHOQUE FICHAS PASS: 341 consolidated, 319 with values, 22 unavailable, four widths, IDI 87.9 from 2025, Hacienda, print PDF, 2.3 unchanged. Tests',checks);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e.stack||e);server.close();process.exit(1)});
