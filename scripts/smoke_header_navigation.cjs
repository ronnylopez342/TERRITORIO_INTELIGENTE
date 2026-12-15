'use strict';
/* Regresión del encabezado global. Independiente de las portadas y vistas.
 * Ejecutar: node scripts/smoke_header_navigation.cjs
 * Requiere playwright (instalado por .github/workflows/static-check.yml).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const contentTypes = {
 '.html':'text/html; charset=utf-8', '.css':'text/css',
 '.js':'text/javascript', '.jpg':'image/jpeg', '.webp':'image/webp',
 '.png':'image/png', '.svg':'image/svg+xml', '.json':'application/json',
 '.geojson':'application/geo+json', '.mp4':'video/mp4'
};
const server = http.createServer((request,response)=>{
 let pathname;
 try { pathname = decodeURIComponent(new URL(request.url,'http://localhost').pathname); }
 catch { response.writeHead(400).end();return; }
 const file = path.resolve(root,pathname.replace(/^\/+/, '') || 'index.html');
 if(file!==path.join(root,'index.html') && !file.startsWith(root+path.sep)){
  response.writeHead(403).end();return;
 }
 fs.stat(file,(error,stat)=>{
  if(error||!stat.isFile()){response.writeHead(404).end();return;}
  response.writeHead(200,{'Content-Type':contentTypes[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
 });
});

const routes=[
 'home',
 'data?seccion=data-conoce',
 'data?seccion=data-subachoque',
 'desarrollo?seccion=desarrollo-conoce',
 'cumplimiento?seccion=cumplimiento-alumbrado',
 'politicas'
];
const widths=[960,1024,1280,1440,1920];
const expectedHeaderHeight=width=>width>=1400?98:84;

async function topMeasurements(page){
 return page.evaluate(()=>{
  const q=s=>document.querySelector(s);
  const header=q('#siteHeader'),nav=q('#siteHeader .nav-links');
  const mark=q('#siteHeader .nav-mark'),actions=q('#siteHeader .nav-actions');
  const burger=q('#menuToggle'),login=q('#siteHeader .nav-cta');
  const search=q('#tiHeaderSearch');
  const rect=el=>{
   const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
   return {left:r.left,right:r.right,width:r.width,height:r.height,visible:cs.display!=='none'&&cs.visibility!=='hidden'&&r.width>0&&r.height>0};
  };
  return {
   scrollY,scrolled:header.classList.contains('scrolled'),
   header:rect(header),nav:rect(nav),mark:rect(mark),
   burger:rect(burger),login:rect(login),search:rect(search),
   actions:rect(actions),
   links:[...nav.querySelectorAll('.nav-link')].map(el=>({text:el.querySelector('.nav-roll__first')?.textContent.trim()||el.textContent.trim(),...rect(el)})),
   extraWidth:document.documentElement.scrollWidth-window.innerWidth,
   route:document.querySelector('.app-view.active')?.dataset.view,
   contentInset:parseFloat(getComputedStyle(document.querySelector('.app-view.active')).paddingTop)
  };
 });
}

async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base=process.env.TI_BASE_URL||'http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({args:['--no-sandbox']});
 let verified=0;
 try{
  for(const width of widths){
   for(const route of routes){
    const page=await browser.newPage({viewport:{width,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    try{
     await page.goto(base+'#'+route,{waitUntil:'domcontentloaded'});
     await page.waitForTimeout(100);
     const result=await topMeasurements(page);
     const context=width+'px / '+route;
     assert.equal(result.scrolled,false,context+': arriba no es encabezado compacto');
     assert.equal(result.scrollY,0,context+': al abrir la ruta comienza arriba');
     assert.equal(result.header.height,expectedHeaderHeight(width),context+': altura canónica del encabezado');
     if (result.route==='data'||result.route==='desarrollo') {
      assert.equal(result.contentInset,expectedHeaderHeight(width),context+': la portada comienza inmediatamente bajo el encabezado');
     }
     assert.equal(result.nav.visible,true,context+': navegación horizontal visible');
     assert.equal(result.burger.visible,false,context+': sin tres líneas antes de desplazarse');
     assert.equal(result.login.visible,true,context+': LOGIN visible');
     assert.equal(result.search.visible,true,context+': búsqueda visible');
     assert.equal(result.mark.visible,true,context+': marca visible');
     assert.deepEqual(result.links.map(x=>x.text),[
      'Home','Data Territorio','Plan de Desarrollo','Unidad de Cumplimiento','Políticas Públicas'
     ],context+': enlaces originales intactos');
     assert.ok(result.links.every(x=>x.visible),context+': enlaces legibles');
     assert.ok(result.mark.right+5<=result.nav.left,context+': marca no solapa enlaces');
     assert.ok(result.nav.right+5<=result.actions.left,context+': enlaces no solapan LOGIN');
     assert.ok(result.extraWidth<=1,context+': sin desbordamiento lateral');
     assert.deepEqual(errors,[],context+': sin errores de JavaScript');
     verified++;
    }finally{await page.close();}
   }
  }
  for(const route of ['home','data?seccion=data-subachoque','cumplimiento?seccion=cumplimiento-alumbrado']){
   const page=await browser.newPage({viewport:{width:1440,height:900}});
   try{
    await page.goto(base+'#'+route,{waitUntil:'domcontentloaded'});
    await page.mouse.wheel(0,700);
    await page.waitForFunction(()=>window.scrollY>56&&document.querySelector('#siteHeader').classList.contains('scrolled'));
    const state=await topMeasurements(page);
    assert.equal(state.header.height,74,route+': altura compacta');
    assert.equal(state.nav.visible,false,route+': ocultar enlaces al bajar');
    assert.equal(state.login.visible,false,route+': ocultar LOGIN al bajar');
    assert.equal(state.search.visible,false,route+': ocultar búsqueda al bajar');
    assert.equal(state.burger.visible,true,route+': mostrar tres líneas al bajar');
    await page.locator('#menuToggle').click();
    await page.locator('#mobileMenu.open').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#mobileMenu').getAttribute('aria-hidden'),'true',route+': el menú puede cerrarse');
    verified++;
   }finally{await page.close();}
  }
  // Cambio real entre páginas desde el menú global: nunca saltar por encima
  // de la portada ni activar la barra compacta sin desplazamiento del usuario.
  for(const width of [1440,1024,390]){
   const page=await browser.newPage({viewport:{width,height:900}});
   try{
    await page.goto(base+'#home',{waitUntil:'domcontentloaded'});
    await page.mouse.wheel(0,700);
    await page.waitForFunction(()=>document.querySelector('#siteHeader').classList.contains('scrolled'));
    await page.locator('#menuToggle').click();
    await page.locator('#tiMobileUnitToggle').click();
    await page.locator('#tiMobileUnitMenu [data-cumplimiento-destination="cumplimiento-alumbrado"]').click();
    await page.waitForFunction(()=>location.hash.includes('cumplimiento-alumbrado') && !document.querySelector('#siteHeader').classList.contains('scrolled'));
    const state=await topMeasurements(page);
    assert.equal(state.scrollY,0,width+': menú global abre Unidad al inicio de su portada');
    assert.equal(state.route,'cumplimiento',width+': módulo correcto');
    assert.equal(state.burger.visible,width<960,width+': hamburguesa según dispositivo al cambiar de módulo');
    assert.equal(state.nav.visible,width>=960,width+': navegación completa al volver arriba');
    verified++;
   }finally{await page.close();}
  }
  {
   const page=await browser.newPage({viewport:{width:1440,height:900}});
   try{
    await page.goto(base+'#home',{waitUntil:'domcontentloaded'});
    await page.locator('#tiUnitDropdownTrigger').click();
    await page.locator('#tiUnitDropdownMenu [data-cumplimiento-destination="cumplimiento-alumbrado"]').click();
    await page.waitForFunction(()=>location.hash.includes('cumplimiento-alumbrado'));
    await page.waitForTimeout(100);
    const state=await topMeasurements(page);
    assert.equal(state.scrollY,0,'menú horizontal de Unidad abre portada sin salto');
    assert.equal(state.burger.visible,false,'las tres líneas no aparecen al navegar');
    verified++;
   }finally{await page.close();}
  }
  for(const route of ['home','data?seccion=data-subachoque','cumplimiento?seccion=cumplimiento-alumbrado']){
   const page=await browser.newPage({viewport:{width:390,height:844}});
   try{
    await page.goto(base+'#'+route,{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(100);
    const state=await topMeasurements(page);
    assert.equal(state.header.height,72,route+': tamaño móvil intacto');
    assert.equal(state.nav.visible,false,route+': los enlaces horizontales no caben en móvil');
    assert.equal(state.burger.visible,true,route+': menú móvil accesible desde arriba');
    assert.ok(state.extraWidth<=1,route+': sin desbordamiento móvil');
    verified++;
   }finally{await page.close();}
  }
  // La banda duplicada 4.1-4.4 no debe reaparecer. Se conserva
  // la navegación contextual 4.4.1-4.4.5 en el Inventario automotor.
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:900}});
   try{
    for(const section of ['cumplimiento-conoce','cumplimiento-proyectos','cumplimiento-alumbrado','cumplimiento-inventario']){
     await page.goto(base+'#cumplimiento?seccion='+section,{waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>document.querySelector('.app-view[data-view="cumplimiento"]')?.classList.contains('ti43-editorial-ready'));
     await page.waitForTimeout(90);
     const result=await page.evaluate(section=>{
      const root=document.querySelector('.app-view[data-view="cumplimiento"]');
      const bar=root.querySelector('.ti43-topnav'),nav=root.querySelector('#cumplimientoSubnav');
      const shown=el=>getComputedStyle(el).display!=='none'&&el.getClientRects().length>0;
      const four=[...nav.querySelectorAll(':scope > .ti34-tab,:scope > .ti34-group > .ti34-group-head .ti34-tab')];
      const five=[...nav.querySelectorAll('.ti34-child')];
      return {barVisible:shown(bar),fourVisible:four.filter(shown).length,
       fiveVisible:five.filter(shown).length,
       active:!document.getElementById(section).hidden,
       overflow:document.documentElement.scrollWidth-innerWidth};
     },section);
     assert.equal(result.fourVisible,0,width+'px '+section+': sin la fila duplicada');
     assert.equal(result.active,true,width+'px '+section+': panel disponible');
     assert.ok(result.overflow<=1,width+'px '+section+': sin desbordamiento');
     assert.equal(result.barVisible,section==='cumplimiento-inventario',width+'px '+section+': la barra solo existe en inventario');
     assert.equal(result.fiveVisible,section==='cumplimiento-inventario'?5:0,width+'px '+section+': subapartados preservados');
     verified++;
    }
   }finally{await page.close();}
  }
  console.log('OK · '+verified+' casos: encabezado original íntegro al inicio, menú compacto solo al desplazarse y móvil sin regresión.');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
run().catch(e=>{console.error(e);process.exitCode=1;server.close();});
