/* Gestión Municipal 3.4: exclusivamente la tabla oficial de proyectos.
 * Datos de la API pública usada por Ando Cumpliendo, a través del proxy de lectura.
 * Sin iframe, video, tarjetas, animaciones, filtros por entidad ni columna Entidad.
 */
(()=>{
  'use strict';
  const panel=document.getElementById('desarrollo-gestion');
  if(!panel)return;
  const format=new Intl.NumberFormat('es-CO',{maximumFractionDigits:0});
  const pageSize=20;
  const sectorsOrder=['Infraestructura y vías','Educación','Social','Competitividad','Bienestar Verde','Salud','Servicios Públicos','Seguridad'];
  const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=v=>v===null||v===undefined||!Number.isFinite(Number(v))?'No se ha firmado':'$ '+format.format(Number(v));
  const statusClass=s=>{
    const value=String(s||'').toLocaleLowerCase('es');
    if(/finaliz|termin|complet/.test(value))return 'gm34-status-done';
    if(/ejecuci|ejecucion|activo/.test(value))return 'gm34-status-active';
    if(/plane|progra/.test(value))return 'gm34-status-planned';
    return 'gm34-status-other';
  };
  let rows=[],activeSector='Todos',page=0,loading=false,failed=false;
  panel.classList.add('gm34-panel','gm34-official-table');
  const introHtml = `<section class="gm34-intro" aria-labelledby="gm34-intro-title">
  <div class="gm34-intro-hero">
    <div class="gm34-intro-content">
      <p class="gm34-eyebrow">Plan de Desarrollo &nbsp;/&nbsp; 3.4 Gestión Municipal</p>
      <p class="gm34-location">Proyectos · Inversión · Sectores · Contratación</p>
      <h2 id="gm34-intro-title">GESTIÓN<br>MUNICIPAL</h2>
      <p class="gm34-intro-lead">Conoce los proyectos asociados a Subachoque, cuánto se invierte en ellos, quiénes los ejecutan y cuál es su estado.</p><span class="gm34-title-rule" aria-hidden="true"></span>
      <button id="gm34-explore" type="button" class="gm34-explore">Explorar proyectos <span aria-hidden="true">↓</span></button>
    </div>
    <div class="gm34-intro-photo" aria-hidden="true">
      <div class="gm34-photo-tag"><span class="gm34-photo-tag-dot"></span> Subachoque, Cundinamarca</div>
    </div>
  </div>
  <div class="gm34-territory">
    <div class="gm34-territory-stat">
      <span class="gm34-stat-label">POBLACIÓN · DANE 2026</span>
      <strong class="gm34-stat-number">18.259</strong>
      <span class="gm34-stat-unit">habitantes proyectados</span>
    </div>
    <div class="gm34-territory-stat">
      <span class="gm34-stat-label">EXTENSIÓN</span>
      <strong class="gm34-stat-number">212 <small>km²</small></strong>
      <span class="gm34-stat-unit">superficie municipal</span>
    </div>
    <div class="gm34-territory-stat">
      <span class="gm34-stat-label">ALTITUD</span>
      <strong class="gm34-stat-number">2.663 <small>m</small></strong>
      <span class="gm34-stat-unit">metros sobre el nivel del mar</span>
    </div>
    <div class="gm34-territory-stat">
      <span class="gm34-stat-label">TEMPERATURA MEDIA</span>
      <strong class="gm34-stat-number">13 <small>°C</small></strong>
      <span class="gm34-stat-unit">clima de montaña</span>
    </div>
  </div>
  <div class="gm34-guide">
    <div class="gm34-guide-description">
      <span class="gm34-guide-kicker">PARA ENTENDER LA GESTIÓN</span>
      <h3>¿Qué puedes consultar aquí?</h3>
      <p>Una forma sencilla de conocer las inversiones y hacer seguimiento a los proyectos que se desarrollan en el municipio.</p>
    </div>
    <div class="gm34-guide-steps" aria-label="Cómo consultar los proyectos">
      <div class="gm34-guide-step"><span class="gm34-step-index">01</span><div><strong>Explora</strong><span>Filtra los proyectos por sector.</span></div></div>
      <div class="gm34-guide-step"><span class="gm34-step-index">02</span><div><strong>Comprende</strong><span>Revisa inversión, responsable y estado.</span></div></div>
      <div class="gm34-guide-step"><span class="gm34-step-index">03</span><div><strong>Verifica</strong><span>Abre el enlace SECOP cuando esté disponible.</span></div></div>
    </div>
  </div>
</section>`;
  panel.innerHTML=
    '<div class="gm34-wrap">'+
      introHtml+
      '<section class="gm34-data-card" aria-label="Listado de proyectos de gestión municipal">'+
        '<div class="gm34-toolbar">'+
          '<label for="gm34-sector-select" class="gm34-sector-label">Sector</label>'+
          '<select id="gm34-sector-select" aria-label="Mostrar proyectos de un sector" disabled><option>Todos los sectores</option></select>'+
          '<span id="gm34-count" class="gm34-count" aria-live="polite"></span>'+
          '<button id="gm34-retry" class="gm34-retry" type="button" hidden>Reintentar</button>'+
        '</div>'+
        '<div class="gm34-scroller" role="region" tabindex="0" aria-label="Tabla de proyectos, desplazable horizontalmente">'+
          '<table class="gm34-table"><thead><tr>'+
            '<th scope="col">Proyecto</th>'+
            '<th scope="col">Sector</th>'+
            '<th scope="col">Inversión</th>'+
            '<th scope="col">Año</th>'+
            '<th scope="col">Responsable de ejecución</th>'+
            '<th scope="col">Estado</th>'+
            '<th scope="col">Modelo contractual</th>'+
            '<th scope="col">SECOP</th>'+
          '</tr></thead><tbody id="gm34-rows"></tbody></table>'+
        '</div>'+
        '<div id="gm34-pagination" class="gm34-pagination" aria-label="Paginación de proyectos">'+
          '<span id="gm34-range"></span><nav id="gm34-pages" aria-label="Páginas"></nav>'+
        '</div>'+
      '</section>'+
    '</div>';
  const byId=id=>panel.querySelector('#'+id);
  const sel=byId('gm34-sector-select');
  const tableBody=byId('gm34-rows');
  const pagesContainer=byId('gm34-pages');
  const range=byId('gm34-range');
  const count=byId('gm34-count');
  function filtered(){
    return activeSector==='Todos'?rows:rows.filter(r=>r.sector===activeSector);
  }
  function drawFilter(){
    const options=[...new Set(rows.map(r=>r.sector).filter(Boolean))];
    options.sort((a,b)=>{
      const ia=sectorsOrder.indexOf(a),ib=sectorsOrder.indexOf(b);
      return (ia<0?999:ia)-(ib<0?999:ib)||a.localeCompare(b,'es');
    });
    sel.innerHTML='<option value="Todos">Todos los sectores</option>'+
      options.map(s=>'<option value="'+escape(s)+'">'+escape(s)+'</option>').join('');
    sel.value=options.includes(activeSector)?activeSector:'Todos';
    activeSector=sel.value;
    sel.disabled=false;
  }
  function tableRow(r){
    const url=String(r.secop||'');
    const safe=/^https?:\/\//i.test(url)?url:'';
    return '<tr>'+
      '<td class="gm34-title-cell"><span class="gm34-project-title">'+escape(r.proyecto||'—')+'</span></td>'+
      '<td><span class="gm34-sector-pill">'+escape(r.sector||'—')+'</span></td>'+
      '<td class="gm34-investment">'+money(r.inversion)+'</td>'+
      '<td class="gm34-year">'+escape(r.anio??'—')+'</td>'+
      '<td class="gm34-responsible">'+escape(r.responsable||'—')+'</td>'+
      '<td><span class="gm34-status-pill '+statusClass(r.estado)+'">'+escape(r.estado||'—')+'</span></td>'+
      '<td><span class="gm34-model">'+escape(r.modelo||'—')+'</span></td>'+
      '<td class="gm34-link-cell">'+(safe?'<a class="gm34-secop-link" href="'+escape(safe)+'" target="_blank" rel="noopener noreferrer" aria-label="Abrir SECOP del proyecto">Abrir <span aria-hidden="true">↗</span></a>':'<span class="gm34-no-link" title="Este registro no incluye enlace SECOP">—</span>')+'</td>'+
    '</tr>';
  }
  function draw(){
    if(loading){
      tableBody.innerHTML='<tr><td class="gm34-message" colspan="8">Cargando registros de proyectos…</td></tr>';
      count.textContent='';range.textContent='';pagesContainer.innerHTML='';return;
    }
    if(failed){
      tableBody.innerHTML='<tr><td class="gm34-message" colspan="8">No fue posible consultar los proyectos en este momento.</td></tr>';
      count.textContent='';range.textContent='';pagesContainer.innerHTML='';return;
    }
    const data=filtered();
    const totalPages=Math.max(1,Math.ceil(data.length/pageSize));
    page=Math.min(Math.max(page,0),totalPages-1);
    const start=page*pageSize,end=Math.min(data.length,start+pageSize);
    tableBody.innerHTML=data.slice(start,end).map(tableRow).join('')||
      '<tr><td class="gm34-message" colspan="8">No hay proyectos registrados para este sector.</td></tr>';
    count.textContent=format.format(data.length)+' registros';
    range.textContent=(data.length?format.format(start+1):0)+'–'+format.format(end)+' de '+format.format(data.length);
    const pages=[...new Set([0,...Array.from({length:5},(_,i)=>page-2+i).filter(i=>i>=0&&i<totalPages),totalPages-1])].sort((a,b)=>a-b);
    let html='<button type="button" data-gm-page="'+(page-1)+'" aria-label="Página anterior"'+(page===0?' disabled':'')+'>‹</button>';
    pages.forEach((n,i)=>{
      if(i&&n-pages[i-1]>1)html+='<span aria-hidden="true">…</span>';
      html+='<button type="button" data-gm-page="'+n+'"'+(n===page?' class="is-current" aria-current="page"':'')+'>'+(n+1)+'</button>';
    });
    html+='<button type="button" data-gm-page="'+(page+1)+'" aria-label="Página siguiente"'+(page===totalPages-1?' disabled':'')+'>›</button>';
    pagesContainer.innerHTML=html;
  }
  async function load(){
    loading=true;failed=false;byId('gm34-retry').hidden=true;draw();
    try{
      const response=await fetch('/api/gestion-municipal',{headers:{'Accept':'application/json'}});
      if(!response.ok)throw Error('HTTP '+response.status);
      const data=await response.json();
      if(!data.ok||!Array.isArray(data.proyectos))throw Error('Catálogo inválido');
      rows=data.proyectos;
      page=0;activeSector='Todos';drawFilter();
      loading=false;failed=false;draw();
    }catch(err){
      loading=false;failed=true;
      byId('gm34-retry').hidden=false;draw();
    }
  }
  sel.addEventListener('change',()=>{activeSector=sel.value;page=0;draw()});
  pagesContainer.addEventListener('click',event=>{
    const button=event.target.closest('button[data-gm-page]');
    if(!button||button.disabled)return;
    page=Number(button.dataset.gmPage);draw();
    // Keep headers and active rows visible after pagination.
    panel.querySelector('.gm34-data-card')?.scrollIntoView({behavior:'auto',block:'nearest'});
  });
  byId('gm34-retry').addEventListener('click',load);
  byId('gm34-explore').addEventListener('click',()=>{
    panel.querySelector('.gm34-data-card')?.scrollIntoView({behavior:'smooth',block:'start'});
  });
  load();
})();