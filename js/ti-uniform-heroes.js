/* Territorio Inteligente · jerarquia fotografica canonica, diciembre 2026.
 * Soluciona la heterogeneidad de cabeceras sin sustituir los datos,
 * los buscadores, los filtros ni los componentes de cada seccion.
 */
(function(){
'use strict';
const html=document.documentElement;
if(html.classList.contains('ti-data-embed') || html.classList.contains('ti-practica-embed'))return;

function dataSubachoque(){
 const panel=document.getElementById('data-subachoque');
 const app=panel?.querySelector('.ds5-app');
 const hero=app?.querySelector(':scope > .ds5-hero');
 if(!hero||hero.classList.contains('ti-canon-ds5'))return;
 const search=hero.querySelector('.ds5-search-wrap');
 const dims=hero.querySelector('#ds4-dims');
 if(!search||!dims)return;
 hero.classList.add('ti-canon-ds5');
 const controls=document.createElement('section');
 controls.className='ti-canon-ds5-explore';
 controls.setAttribute('aria-label','Herramientas de consulta de Data Subachoque');
 const heading=document.createElement('div');
 heading.className='ti-canon-ds5-explore-head';
 const text=document.createElement('div');
 const kicker=document.createElement('p');
 kicker.className='ti-canon-ds5-explore-kicker';
 kicker.textContent='EXPLORA LAS CUATRO DIMENSIONES';
 const title=document.createElement('h2');
 title.textContent='Consulta los indicadores del territorio';
 text.append(kicker,title);
 heading.append(text,search);
 controls.append(heading,dims);
 hero.after(controls);
 const caption=document.createElement('span');
 caption.className='ti-canon-photo-caption';
 caption.textContent='Subachoque · Cundinamarca';
 hero.append(caption);
}

function planAccion(){
 const panel=document.getElementById('desarrollo-accion');
 if(!panel)return;
 const ensure=()=>{
  if(panel.querySelector(':scope > .ti-canon-plan-action'))return;
  const content=panel.querySelector(':scope > .pa-shell');
  if(!content)return;
  const hero=document.createElement('section');
  hero.className='cn-hero ti-canon-plan-action';
  hero.setAttribute('aria-label','Portada de 3.3 Planes de acción');
  hero.innerHTML='<div class="cn-photo" aria-hidden="true"></div>'+
   '<div class="cn-hero-copy">'+
   '<p class="cn-breadcrumb">Plan de Desarrollo &nbsp; / &nbsp; 3.3 Planes de acción</p>'+
   '<h1 class="pd-main-title" tabindex="-1">PLANES<br>DE ACCIÓN</h1>'+
   '<p class="pd-definition">Consulta los planes de acción municipales y el seguimiento de sus metas y actividades.</p>'+
   '<p class="cn-scope">Planeación · Metas · Seguimiento</p>'+
   '<span class="cn-rule" aria-hidden="true"></span>'+
   '<p class="cn-importance">Información y soportes del Plan de Desarrollo municipal.</p>'+
   '</div><span class="pd-photo-label">Subachoque, Cundinamarca</span>';
  panel.insertBefore(hero,content);
 };
 ensure();
 // El tablero existente reemplaza en ocasiones el contenido del panel.
 // Reponer solo la cabecera cuando ocurra: no tocar la logica del dashboard.
 const watcher=new MutationObserver(ensure);
 watcher.observe(panel,{childList:true});
}

function init(){
 dataSubachoque();
 planAccion();
 document.documentElement.classList.add('ti-uniform-heroes');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
})();