/* Gestion Municipal 3.4 - Territorio Inteligente.
   Los registros iniciales son los cuatro proyectos legibles en la captura oficial
   de Ando Cumpliendo. Una fuente JSON completa puede sustituirlos sin cambiar la UI. */
(()=>{
'use strict';
const panel=document.getElementById('desarrollo-gestion');
if(!panel)return;
const SOURCE='https://archivodigital.cundinamarca.gov.co/andocumpliendo/municipio/Subachoque';
const seed=[
 {name:'AMPLIACIÓN DE LA INFRAESTRUCTURA DE LA IED RICARDO GONZÁLEZ',sector:'Infraestructura y vías',entity:'ICCU',investment:6159306090,year:2025,executor:'ALCALDÍA',status:'EN EJECUCIÓN',model:'CONVENIO INTERADMINISTRATIVO',secop:''},
 {name:'REHABILITACIÓN DE LA VÍA QUE CONDUCE DESDE EL CASCO URBANO DE SUBACHOQUE, HASTA LA VEREDA DE PUENTE PIEDRA',sector:'Infraestructura y vías',entity:'ICCU',investment:5102105940,year:2025,executor:'GOBERNACIÓN',status:'EN EJECUCIÓN',model:'CONTRATO DE OBRA',secop:''},
 {name:'SUMINISTRO MATERIALES CONSTRUCCIÓN Y SEÑALIZACIÓN VIAL',sector:'Infraestructura y vías',entity:'ICCU',investment:1533534847,year:2025,executor:'GOBERNACIÓN',status:'EN EJECUCIÓN',model:'CONTRATO DE SUMINISTRO',secop:''},
 {name:'ADQUISICIÓN DE MAQUINARIA AMARILLA DESTINADA AL MANTENIMIENTO Y MEJORAMIENTO DE LA MALLA VIAL URBANA Y RURAL',sector:'Infraestructura y vías',entity:'ICCU',investment:1425772564,year:2025,executor:'GOBERNACIÓN - ALCALDÍA',status:'EN EJECUCIÓN',model:'COMPRAVENTA',secop:''}
];
const sectors=['Todos','Salud','Educación','Seguridad','Competitividad','Servicios Públicos','Infraestructura y vías','Bienestar Verde','Social'];
const sectorIcons=['▦','♡','▱','♜','♧','ϟ','▥','♧','♙'];
const format=new Intl.NumberFormat('es-CO',{maximumFractionDigits:0});
const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','"':'&quot;'}[c]));
const safeLink=x=>{try{const v=new URL(String(x));return ['https:','http:'].includes(v.protocol)?v.href:''}catch{return ''}};
let records=seed.slice(),sector='Todos',search='',page=0,sort='year-desc',pageSize=10,verified=false;
const money=n=>n!==null&&n!==undefined&&n!==''&&Number.isFinite(Number(n))?'$ '+format.format(Number(n)):'—';
const id=x=>panel.querySelector('#'+x);
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
panel.classList.add('gm34-panel');
panel.innerHTML=
'<div class="gm34-shell">'+
 '<header class="gm34-banner">'+
  '<div class="gm34-brand"><h2>Subachoque <span class="gm34-flag" aria-label="Bandera de Subachoque"></span></h2><em>Frente de Lanza</em><b>PROVINCIA DE SABANA OCCIDENTE</b></div>'+
  '<div class="gm34-banner-copy"><div class="gm34-kicker">PLAN DE DESARROLLO / 3.4</div><h1>3.4 Gestión Municipal</h1><p>Seguimiento a proyectos, inversión y gestión de la administración municipal.</p><span class="gm34-accent"></span></div>'+
  '<div class="gm34-banner-art" aria-hidden="true"><span>SUBACHOQUE</span></div>'+
 '</header>'+
 '<section class="gm34-top" aria-label="Información del municipio">'+
  '<div class="gm34-total"><div><span>Total de proyectos reportados</span><strong>153</strong><small>En la referencia municipal</small></div><div class="gm34-donut" role="img" aria-label="Resumen gráfico de proyectos"><span>153<small>PROYECTOS</small></span></div></div>'+
  '<div class="gm34-overview">'+
   '<div class="gm34-territory">'+
    '<div><span>♧ POBLACIÓN</span><strong>19.078</strong></div><div><span>◭ ÁREA</span><strong>212 km²</strong></div><div><span>⌁ ALTITUD</span><strong>2.663 msnm</strong></div><div><span>☼ TEMPERATURA</span><strong>13 °C</strong></div><div><span>▣ GENTILICIO</span><strong>Subachoqueño</strong></div>'+
   '</div>'+
   '<div class="gm34-stats"><div><span>◉ Ranking desempeño institucional</span><strong>70 de 116</strong></div><div><span>◇ Puntaje desempeño fiscal</span><strong>74 de 100</strong></div><div><span>⚑ Categoría municipio</span><strong>6°</strong></div></div>'+
  '</div>'+
 '</section>'+
 
 '<section class="gm34-embed" aria-labelledby="gm34-embed-title">'+
 '<header class="gm34-embed-header"><div><h3 id="gm34-embed-title">Proyectos de Gestión Municipal</h3><p>Listado de proyectos e inversión de Subachoque.</p></div><div class="gm34-embed-controls"><label>Posición de la tabla <input id="gm34-offset" type="range" min="0" max="1800" step="20" value="600" aria-label="Ajustar posición del listado oficial"/></label><button id="gm34-embed-reset" type="button">Restablecer vista</button></div></header>'+
 '<div class="gm34-embed-viewport" id="gm34-embed-viewport"><iframe id="gm34-embed-frame" title="Catálogo de proyectos de Subachoque publicado por la Gobernación de Cundinamarca" src="'+SOURCE+'" loading="eager" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>'+
 '<p class="gm34-embed-note" id="gm34-embed-note">Vista integrada de la Gobernación. Arrastra el control de posición para ubicar la tabla; sus filtros y enlaces funcionan dentro de la página original. Las columnas y los colores internos son administrados por la Gobernación.</p>'+
 '</section>'+

'</div>';

const slider=panel.querySelector('#gm34-offset');
const frame=panel.querySelector('#gm34-embed-frame');
const viewport=panel.querySelector('#gm34-embed-viewport');
const setOffset=value=>{const n=Math.max(0,Math.min(1800,Number(value)||0));frame.style.transform='translateY(-'+n+'px)';slider.value=String(n);viewport.setAttribute('data-offset',String(n));};
slider.addEventListener('input',()=>setOffset(slider.value));
panel.querySelector('#gm34-embed-reset').addEventListener('click',()=>setOffset(0));
setOffset(600);
})();