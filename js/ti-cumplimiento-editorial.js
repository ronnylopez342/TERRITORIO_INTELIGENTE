/* Territorio Inteligente · Unidad de Cumplimiento · reestructuracion 2026-12.
 * Mejora progresiva: NO reescribe ni elimina el render de 4.1, 4.2, 4.3 o 4.4.
 * Conserva paneles, IDs, estados y enlaces originales.
 */
(function(){
'use strict';
const root=document.querySelector('.app-view[data-view="cumplimiento"]');
if(!root)return;
const q=(s,p=root)=>p.querySelector(s);
const svgNS='http://www.w3.org/2000/svg';
const icons={
 conoce:'<path d="m3 10 9-6 9 6M4 10h16M6 10v9m4-9v9m4-9v9m4-9v9M3 21h18"/>',
 proyectos:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
 alumbrado:'<path d="M12 21V10M7 10h10l-2-4H9l-2 4Zm1 11h8M12 6V3M5 12l-2 2m16-2 2 2"/>',
 inventario:'<path d="M4 16l1-6 3-4h8l3 4 1 6v3h-3v-2H7v2H4v-3Zm1-6h14M8 14h1m6 0h1"/>',
 tool:'<path d="M14.5 6.5a5 5 0 0 1-6.6 6.6L3 18a2 2 0 0 0 3 3l4.9-4.9a5 5 0 0 0 6.6-6.6L14 13l-3-3 3.5-3.5Z"/>',
 layers:'<path d="m12 3 9 6-9 6-9-6 9-6Zm-9 10 9 6 9-6M3 17l9 6 9-6"/>',
 folder:'<path d="M3 7h7l2 2h9v11H3V7Zm0 5h18"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-1-1-3H7l-3-1-2-4 2-2v-2L2 9l2-4 3 1 2-1 1-3Z"/>',
 file:'<path d="M6 2h8l5 5v15H6V2Zm8 0v6h5M9 12h7m-7 4h7"/>',
 map:'<path d="M12 22s-7-7-7-13a7 7 0 1 1 14 0c0 6-7 13-7 13Z"/><circle cx="12" cy="9" r="2"/>'
};
function icon(name,cl){
 const svg=document.createElementNS(svgNS,'svg');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');
 svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linejoin','round');
 svg.setAttribute('stroke-linecap','round');svg.setAttribute('aria-hidden','true');
 svg.classList.add(cl||'ti43-icon');
 svg.innerHTML=icons[name]||icons.file;
 return svg;
}
function navigate(){
 const side=q('.ti34-sidebar'),hero=q('.ti34-hero');
 if(!side||!hero)return;
 hero.before(side); // una sola barra de navegacion antes del contenido
 side.classList.add('ti43-topnav');
 const list=q('#cumplimientoSubnav',side);
 if(!list)return;
 for(const [id,key] of [
  ['cumplimiento-conoce','conoce'],['cumplimiento-proyectos','proyectos'],
  ['cumplimiento-alumbrado','alumbrado'],['cumplimiento-inventario','inventario']
 ]){
  const tab=q('#tab-'+id,list);
  if(tab&&!q('.ti43-nav-icon',tab))tab.prepend(icon(key,'ti43-nav-icon'));
 }
 const group=q('.ti34-group',list);
 if(group)group.classList.add('ti43-inventory-group');
 // El manejador existente usa tambien las flechas verticales. Aqui solo
 // permitimos recorrer las pestanas visibles de la franja horizontal.
 list.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  const tab=event.target.closest('[role="tab"]');
  if(!tab||!list.contains(tab))return;
  const visible=[...list.querySelectorAll('[role="tab"]')].filter(el=>!el.closest('[hidden]')&&el.getClientRects().length>0);
  if(!visible.length)return;
  event.preventDefault();event.stopPropagation();
  const n=visible.indexOf(tab),delta=event.key==='ArrowRight'?1:-1;
  const next=event.key==='Home'?0:event.key==='End'?visible.length-1:(n+delta+visible.length)%visible.length;
  visible[next].focus();visible[next].click();
 });
}
function wrapOpening(){
 const panel=q('#cumplimiento-alumbrado');if(!panel||q('.ti43-heading',panel))return;
 const wrapper=document.createElement('div');wrapper.className='ti43-heading';
 for(const selector of [':scope > .ti-section-index',':scope > .ti34-content-head',':scope > .ti34-content-lead']){
  const el=q(selector,panel);if(el)wrapper.append(el);
 }
 const lead=q('.ti34-content-lead',wrapper);
 if(lead){
  lead.dataset.previousCopy=lead.textContent;
  lead.textContent='¿Dónde están las luminarias del municipio, qué sabemos de su estado y cómo se realiza su mantenimiento?';
 }
 // La farola es un grafico editorial decorativo, no una foto del inventario.
 wrapper.insertAdjacentHTML('beforeend',
 '<svg class="ti43-hero-lamp" viewBox="0 0 400 235" aria-hidden="true">'+
 '<defs><radialGradient id="ti43-glow"><stop stop-color="#ffe5a0" stop-opacity=".63"/>'+
 '<stop offset=".38" stop-color="#e9a64a" stop-opacity=".21"/>'+
 '<stop offset="1" stop-color="#e9a64a" stop-opacity="0"/></radialGradient></defs>'+
 '<circle cx="192" cy="94" r="100" fill="url(#ti43-glow)"/>'+
 '<path d="M393 236V92Q391 64 363 56L216 37" fill="none" stroke="#0f1c28" stroke-width="15" stroke-linecap="round"/>'+
 '<path d="M390 235V92Q389 68 360 62L214 43" fill="none" stroke="#4e6372" stroke-width="2"/>'+
 '<path d="m144 60 93-18-12 35-59 15-27-12Z" fill="#1d323f" stroke="#677b89" stroke-width="2"/>'+
 '<path d="m155 84 69-14-12 18-38 11Z" fill="#d2a350"/>'+
 '<ellipse cx="182" cy="92" rx="39" ry="12" fill="#ffe2a0" opacity=".82"/></svg>');
 panel.prepend(wrapper);
}
function indicatorSymbols(){
 const panel=q('#cumplimiento-alumbrado');if(!panel)return;
 const items=[...panel.querySelectorAll('.ti34-indicator')];
 const names=['alumbrado','tool','layers'];
 items.forEach((item,i)=>{
  const mark=q('.ti34-indicator-symbol',item);
  if(mark){mark.textContent='';mark.append(icon(names[i]||'file'));}
  const note=q('small',item);if(note&&note.textContent.trim()==='Sin cifra verificada')note.textContent='Pendiente de verificación';
 });
}
function coverage(){
 const panel=q('#cumplimiento-alumbrado'),row=q(':scope > .ti34-two',panel);
 if(!row||row.classList.contains('ti43-coverage'))return;
 row.classList.add('ti43-coverage');
 row.setAttribute('aria-label','Cobertura y territorio');
 const intro=document.createElement('div');intro.className='ti43-coverage-intro';
 const h=document.createElement('h3');h.textContent='Cobertura y territorio';intro.append(h);
 const rule=document.createElement('span');rule.className='ti43-gold-rule';rule.setAttribute('aria-hidden','true');intro.append(rule);
 const p=document.createElement('p');
 p.textContent='Revisamos la cobertura del alumbrado público en el municipio, su distribución territorial y la información disponible sobre su estado y mantenimiento.';
 intro.append(p);
 const link=document.createElement('a');link.className='ti43-explore';
 link.href='#data?seccion=data-explorando';link.append(icon('map'));
 const label=document.createElement('span');label.textContent='Explorar territorio';link.append(label);
 const arrow=document.createElement('span');arrow.textContent='→';arrow.setAttribute('aria-hidden','true');link.append(arrow);
 intro.append(link);
 const note=document.createElement('small');note.textContent='Cartografía general de Subachoque. No incluye luminarias sin coordenadas oficiales.';
 intro.append(note);row.prepend(intro);
 const chart=q('.ti34-card--chart',row);
 if(chart){
  chart.classList.add('ti43-geometry-panel');
  const mapSvg=document.createElementNS(svgNS,'svg');mapSvg.setAttribute('viewBox','0 0 460 260');
  mapSvg.setAttribute('role','img');
  mapSvg.setAttribute('aria-label','Contorno geográfico de Subachoque según archivo cartográfico del proyecto, sin luminarias localizadas');
  mapSvg.classList.add('ti43-geometry');
  const path=document.createElementNS(svgNS,'path');path.classList.add('ti43-boundary');mapSvg.append(path);
  chart.insertBefore(mapSvg,q('.ti34-chart',chart));
  const caption=document.createElement('small');caption.className='ti43-geometry-caption';caption.setAttribute('data-ti43-geo-status','');
  caption.textContent='Consultando cartografía municipal…';chart.append(caption);
 }
 const mapCard=[...row.children].find(el=>el.classList.contains('ti34-card')&&!el.classList.contains('ti43-geometry-panel'));
 if(mapCard){
  mapCard.classList.add('ti43-map-card');
  mapCard.prepend(icon('map','ti43-map-main-icon'));
  const sub=document.createElement('h4');sub.textContent='Mapa de luminarias';mapCard.insertBefore(sub,q('.ti34-empty',mapCard));
  const description=document.createElement('p');description.className='ti43-map-note';
  description.textContent='Sin coordenadas oficiales verificadas. El contorno mostrado corresponde al municipio, no a puntos de alumbrado.';
  mapCard.append(description);
 }
}
function resources(){
 const panel=q('#cumplimiento-alumbrado'),grid=q(':scope > .ti34-three',panel);
 if(!grid||grid.classList.contains('ti43-resources'))return;
 grid.classList.add('ti43-resources');
 const descriptions=[
  ['folder','Registro y caracterización de las luminarias disponibles en el municipio.'],
  ['settings','Intervenciones realizadas, estado del servicio y actividades de mantenimiento.'],
  ['file','Contratos, convenios y actas relacionados con el alumbrado público.']
 ];
 [...grid.querySelectorAll(':scope > .ti34-card')].forEach((card,i)=>{
  card.classList.add('ti43-resource');
  const title=q('h3',card),body=q('.ti34-empty',card);
  if(!title||!body)return;
  const line=document.createElement('div');line.className='ti43-resource-head';line.append(icon(descriptions[i]?.[0]||'file'));
  const copy=document.createElement('div');copy.className='ti43-resource-copy';
  copy.append(title);
  const text=document.createElement('p');text.textContent=descriptions[i]?.[1]||'';copy.append(text);
  const status=document.createElement('small');status.textContent='Información por incorporar.';copy.append(status);
  line.append(copy);
  const toggle=document.createElement('button');toggle.type='button';toggle.className='ti43-resource-toggle';
  const id='ti43-resource-detail-'+i;toggle.setAttribute('aria-controls',id);
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-label','Consultar '+title.textContent);
  toggle.textContent='→';line.append(toggle);
  card.prepend(line);body.id=id;body.hidden=true;body.classList.add('ti43-resource-detail');
 });
 panel.addEventListener('click',event=>{
  const btn=event.target.closest('.ti43-resource-toggle');if(!btn)return;
  const body=document.getElementById(btn.getAttribute('aria-controls'));
  if(!body)return;const opening=body.hidden;
  body.hidden=!opening;btn.setAttribute('aria-expanded',String(opening));
  btn.textContent=opening?'−':'→';
 });
}
async function geography(){
 const path=q('#cumplimiento-alumbrado .ti43-boundary');
 const svg=q('#cumplimiento-alumbrado .ti43-geometry');
 const status=q('#cumplimiento-alumbrado [data-ti43-geo-status]');
 if(!path||!svg||!status)return;
 try{
  const response=await fetch('data/cartografia-subachoque/limite-subachoque.geojson',{cache:'force-cache'});
  if(!response.ok)throw new Error('Geometría no disponible');
  const geojson=await response.json(),rings=[];
  const features=geojson.type==='FeatureCollection'?geojson.features:[geojson];
  for(const feature of features){
   const geometry=feature.geometry||feature;
   if(geometry.type==='Polygon')rings.push(...geometry.coordinates);
   if(geometry.type==='MultiPolygon')geometry.coordinates.forEach(poly=>rings.push(...poly));
  }
  const points=rings.flat().filter(p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]));
  if(points.length<3)throw new Error('Contorno incompleto');
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  points.forEach(p=>{minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);});
  if(!(maxX>minX&&maxY>minY))throw new Error('Extensión no válida');
  const scale=Math.min(385/(maxX-minX),205/(maxY-minY));
  const offX=(460-(maxX-minX)*scale)/2,offY=(260-(maxY-minY)*scale)/2;
  const commands=rings.map(ring=>ring.filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1]))
   .map((p,i)=>(i?'L':'M')+(offX+(p[0]-minX)*scale).toFixed(2)+' '+(offY+(maxY-p[1])*scale).toFixed(2)).join(' ')+' Z').join(' ');
  path.setAttribute('d',commands);
  status.textContent='Límite territorial real · cartografía incluida en el proyecto';
 }catch(_error){
  svg.hidden=true;
  status.textContent='Contorno no disponible. Las ubicaciones de luminarias siguen pendientes.';
 }
}
function sync(){
 const first=q('#cumplimiento-conoce');
 const active=q('#cumplimientoSubnav .module-tab.active');
 const isConoce=Boolean(first&&!first.hidden);
 root.classList.toggle('ti43-show-conoce',isConoce);
 root.classList.toggle('ti43-show-other',!isConoce);
 root.classList.toggle('ti43-show-alumbrado',Boolean(q('#cumplimiento-alumbrado')&&!q('#cumplimiento-alumbrado').hidden));
 const group=q('#cumplimientoSubnav .ti34-group');
 if(group){
  const selected=Boolean(q('.ti34-group-head .module-tab.active,.ti34-child.active',group));
  const sub=q('.ti34-subnav',group),toggle=q('.ti34-toggle',group);
  group.classList.toggle('ti43-show-sub',selected);
  // La fila 4.1-4.4 se retira; solo 4.4 conserva navegación contextual 4.4.1-4.4.5.
  root.classList.toggle('ti43-show-inventario',selected);
  if(sub)sub.hidden=!selected;
  if(toggle)toggle.setAttribute('aria-expanded',String(selected));
 }
 // No desplazar automáticamente toda la página al seleccionar una pestaña.
 const bar=q('.ti43-topnav');
 if(active&&bar&&bar.scrollWidth>bar.clientWidth){
  const left=Math.max(0,active.getBoundingClientRect().left-bar.getBoundingClientRect().left);
  if(left>bar.clientWidth-90)bar.scrollLeft+=left-bar.clientWidth+130;
  else if(left<15)bar.scrollLeft+=left-20;
 }
}
function init(){
 if(!q('#cumplimientoSubnav')||!q('#cumplimiento-alumbrado'))return;
 navigate();wrapOpening();indicatorSymbols();coverage();resources();sync();geography();
 root.classList.add('ti43-editorial-ready');
 // La restauración de ruta puede ejecutarse después del render inicial.
 // Observar solo los paneles impide estados visuales obsoletos sin bucles.
 const content=q('.ti34-content');
 if(content){
  const observer=new MutationObserver(records=>{
   if(records.some(record=>record.target.classList?.contains('ti34-pane')))sync();
  });
  observer.observe(content,{subtree:true,attributes:true,attributeFilter:['hidden']});
 }
 requestAnimationFrame(sync);
 document.addEventListener('click',event=>{if(event.target.closest('#cumplimientoSubnav [data-module-panel]'))queueMicrotask(sync);});
 window.addEventListener('hashchange',sync);window.addEventListener('popstate',sync);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else init();
})();