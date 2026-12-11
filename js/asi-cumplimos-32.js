/* Territorio Inteligente / 3.2 Así cumplimos.
 * Origen: Matriz de Control Cuatrienio 2024-2027, hojas 3, 3.1 (2024) y 3.2 (2025).
 * 2026: Plan de Acción 3T independiente. La agregación física es orientativa.
 */
(() => {
  'use strict';
  const root = document.querySelector('#desarrollo-cumplimos [data-asi32-root]');
  if (!root) return;
  const years = [2024, 2025, 2026, 2027];
  const sections = [
    ['inicio', 'Inicio'], ['ejecutivo', 'Dashboard ejecutivo'], ['plan', 'Plan de desarrollo'],
    ['lineas', 'Líneas estratégicas'], ['sectores', 'Sectores'], ['programas', 'Programas'],
    ['dependencias', 'Dependencias'], ['metas', 'Metas'], ['indicadores', 'Indicadores']
  ];
  const colorYear = ['#07884d','#f7c137','#ec8430','#789d9a'];
  // Pictogramas decorativos: no cambian etiquetas, datos ni controles existentes.
  const visualPaths = {
    target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="m12 12 9-9M16 3h5v5"/>',
    layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    chart:'<path d="M4 3v18h17M8 16v-5M13 16V7M18 16V4"/>',
    plan:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 9h6M9 13h6M9 17h4"/>',
    people:'<circle cx="12" cy="7" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3M5 5a3 3 0 0 0 0 6M2 20v-3a5 5 0 0 1 3-4M19 5a3 3 0 0 1 0 6M22 20v-3a5 5 0 0 0-3-4"/>',
    money:'<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-1-1.7-6-1.5-6 1 0 3 6 1 6 4 0 2.5-5 2.7-6 1M12 5v14"/>',
    home:'<path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7"/>',
    branch:'<circle cx="6" cy="5" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="6" cy="19" r="2"/><path d="M6 7v10M8 14h3a7 7 0 0 0 7-4"/>',
    building:'<path d="M3 21h18M5 21V7l7-4 7 4v14M9 8h1m4 0h1M9 12h1m4 0h1M10 21v-5h4v5"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    document:'<path d="M14 3H5v18h14V8zM14 3v5h5M8 12h8M8 16h6"/>',
    check:'<path d="m7 12 3 3 7-7"/><circle cx="12" cy="12" r="9"/>'
  };
  const visualIcon = key => '<svg class="asi32-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(visualPaths[key]||visualPaths.chart)+'</svg>';
  const tabIcons = {inicio:'home',ejecutivo:'chart',plan:'plan',lineas:'branch',sectores:'layers',programas:'grid',dependencias:'building',metas:'target',indicadores:'chart'};
  function decorateContent(node){
    // Acerca cada etiqueta a su barra, conservando su valor y la altura original.
    for(const column of node.querySelectorAll('.asi32-owner-col')){
      const value=column.querySelector('.asi32-owner-value'),bar=column.querySelector('.asi32-owner-bar');
      if(value&&bar)bar.append(value);
    }
    for(const heading of node.querySelectorAll('h3')){
      const label=heading.textContent.toLocaleLowerCase('es');
      const key=/presupuest|financi|pago|recurso/.test(label)?'money':/meta|avance|indicador/.test(label)?'target':/dependencia|secretar/.test(label)?'building':/fuente|document|matriz|hoja|metodolog/.test(label)?'document':/logro|evidencia|resultado/.test(label)?'check':tabIcons[state.tab]||'chart';
      const symbol=document.createElement('span');symbol.className='asi32-heading-symbol';symbol.innerHTML=visualIcon(key);heading.prepend(symbol);
    }
  }
  const state = {year:'all',line:'all',sector:'all',program:'all',owner:'all',q:'',tab:'inicio',detailOwner:null};
  let catalog = null, goals = [], details = {}, returnTab = 'ejecutivo', sources=null, evidence=null, execution2026=null;
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmt = new Intl.NumberFormat('es-CO',{maximumFractionDigits:1});
  const quantity = new Intl.NumberFormat('es-CO',{maximumFractionDigits:10});
  const money = new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0});
  const sum = numbers => numbers.reduce((a,b)=>a+(Number.isFinite(b)?b:0),0);
  const mean = numbers => {const valid=numbers.filter(Number.isFinite);return valid.length?sum(valid)/valid.length:null;};
  const pct = value => Number.isFinite(value)?fmt.format(value*100)+' %':'Sin reporte';
  const compact = n => !Number.isFinite(n)?'Sin dato':n>=1e9?'$ '+fmt.format(n/1e9)+' mil M':n>=1e6?'$ '+fmt.format(n/1e6)+' M':money.format(n);
  const ids = name => (name==='line'?'lines':name==='sector'?'sectors':name==='program'?'programs':'owners');
  const unique = arr => new Set(arr).size;
  const sourceNote = 'Fuentes: Matriz de Control 2024–2027 (programación y ejecución 2024–2025) y Plan de Acción 2026 3T (ejecución enero–septiembre, corte 30/09/2026). Promedios físicos orientativos, no certificación oficial.';
  const yearLabel = year => Number(year)===2026?'2026 · 3T':String(year);
  const ownerAt = (r,i) => i===2?details[r.id]?.action2026?.ownerIndex??r.owner:r.owner;
  const ownerScope = (rows,index) => rows.filter(r=>ownerAt(r,latestReported())===index);
  function row(a) {return {id:a[0],line:a[1],sector:a[2],program:a[3],owner:a[4],name:a[5],bpin:a[6],physical:a[7],indicative:a[8],action:a[9],paid:a[10]};}
  function opt(value,label,selected) {return '<option value="'+esc(value)+'"'+(String(selected)===String(value)?' selected':'')+'>'+esc(label)+'</option>';}
  function selectedRows() {
    const q=state.q.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    return goals.filter(g=>
      (state.line==='all'||String(g.line)===state.line)&&
      (state.sector==='all'||String(g.sector)===state.sector)&&
      (state.program==='all'||String(g.program)===state.program)&&
      (state.owner==='all'||String(ownerAt(g,state.year==='all'?2:years.indexOf(Number(state.year))))===state.owner)&&
      (!q||[g.id,g.name,g.bpin,catalog.lines[g.line],catalog.sectors[g.sector],catalog.programs[g.program],catalog.owners[ownerAt(g,latestReported())]].join(' ').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q))
    );
  }
  function yearsToDisplay(){return state.year==='all'?[0,1,2,3]:[years.indexOf(Number(state.year))];}
  function latestReported(){return state.year==='all'?2:years.indexOf(Number(state.year));}
  function executionNotice(){return '<aside class="asi32-home-lead" data-asi-2026-source role="note"><strong>2026 · Tercer trimestre incorporado</strong><span>109 metas y 379 actividades · enero–septiembre · corte 30/09/2026. La hoja 2026 de la matriz original está vacía; la ejecución procede del Excel independiente Plan de Acción 2026 3T. La programación sigue siendo la del Plan Indicativo. Se conservan las alertas de calidad del Excel, incluidas 49 diferencias entre suma mensual y total de actividad.</span><button type="button" class="asi32-action asi32-action--ghost" data-pa-source-open data-pa-source-year="2026">Consultar Excel 2026 3T</button></aside>';}
  function stat(rows){
    const selected=yearsToDisplay();
    return {
      metas:rows.length,lines:unique(rows.map(x=>x.line)),sectors:unique(rows.map(x=>x.sector)),programs:unique(rows.map(x=>x.program)),owners:unique(rows.map(x=>ownerAt(x,latestReported()))),
      indicative:sum(rows.flatMap(x=>selected.map(i=>x.indicative[i]))),
      action:sum(rows.flatMap(x=>selected.map(i=>x.action[i]))),
      paid:sum(rows.flatMap(x=>selected.map(i=>x.paid[i]))),
      report:rows.flatMap(x=>selected.map(i=>x.physical[i])).filter(Number.isFinite).length
    };
  }
  function physical(rows,yi){return mean(rows.map(r=>r.physical[yi]));}
  function budget(rows,yi){
    const valid=rows.filter(r=>Number.isFinite(r.action[yi])&&Number.isFinite(r.paid[yi]));
    const b=sum(valid.map(r=>r.action[yi]));
    return {b,p:sum(valid.map(r=>r.paid[yi])),n:valid.length};
  }
  function financialRatio(rows,yi){const b=budget(rows,yi);return b.n&&b.b>0?b.p/b.b:null;}
  function kpi(label,value,description){const keys={'Metas producto':'target','Líneas estratégicas':'branch','Sectores MGA':'layers','Programas':'plan','Dependencias':'people','Presupuesto programado':'money'};return '<article class="asi32-kpi"><span>'+esc(label)+'</span><strong class="asi32-kpi-val">'+esc(value)+'</strong><small>'+esc(description)+'</small><span class="asi32-kpi-symbol" aria-hidden="true">'+visualIcon(keys[label])+'</span></article>';}
  function topCards(rows){
    const s=stat(rows);const selection=state.year==='all'?'Cuatrienio 2024–2027':'Vigencia '+state.year;
    return '<div class="asi32-kpis" aria-label="Indicadores generales del filtro">'+
      kpi('Metas producto',s.metas,'Registros únicos, '+selection)+kpi('Líneas estratégicas',s.lines,'Presentes en la selección')+
      kpi('Sectores MGA',s.sectors,'Clasificación del Excel')+kpi('Programas',s.programs,'Programas identificados')+
      kpi('Dependencias',s.owners,'Responsables en la selección')+kpi('Presupuesto programado',fmt.format(s.indicative/1e9)+' mil millones','COP · Plan Indicativo · '+selection)+'</div>';
  }
  function pageTitle(title,desc,kicker){return '<div class="asi32-blockhead"><div><span class="asi32-eyebrow">'+esc(kicker||'Así cumplimos · 3.2')+'</span><h2>'+esc(title)+'</h2>'+(desc?'<p>'+esc(desc)+'</p>':'')+'</div></div>';}
  function bar(value,tone){return '<span class="asi32-track"><span class="asi32-fill" style="width:'+Math.max(0,Math.min(100,(value||0)*100)).toFixed(2)+'%;background:'+esc(tone||'#0b8653')+'"></span></span>';}
  function mini(value,year,tone){return '<span class="asi32-mini">'+bar(value,tone||colorYear[years.indexOf(Number(year))]||'#0c8554')+'<strong>'+pct(value)+'</strong></span>';}
  function goPlanButton(){return '<button class="asi32-action asi32-action--ghost" type="button" data-asi-go-plan>Consultar Planes de Acción 3.3 ↗</button>';}
  function ownerBar(rows){
    const yi=latestReported(),year=years[yi],items=catalog.owners.map((name,idx)=>{
      const subset=rows.filter(r=>ownerAt(r,yi)===idx);
      if(!subset.length)return null;
      const fys=physical(subset,yi),bud=budget(subset,yi);
      const pay=bud.n&&bud.b>0?bud.p/bud.b:null;
      return {id:idx,name,metas:subset.length,fys,pay,budget:bud};
    }).filter(Boolean);
    const observed=items.flatMap(x=>[x.fys,x.pay]).filter(Number.isFinite);
    const ceiling=Math.max(1,Math.ceil(Math.max(1,...observed)*5)/5);
    const isEmpty=!observed.length;
    const bar=(x,k,tone)=>{
      const val=x[k],height=Number.isFinite(val)?Math.max(0,Math.min(100,val/ceiling*100)):0;
      return '<span class="asi32-owner-col asi32-owner-col--'+k+'"><span class="asi32-owner-value">'+pct(val)+'</span>'+
        '<span class="asi32-owner-bartrack" aria-hidden="true">'+
        (Number.isFinite(val)?'<span class="asi32-owner-bar" style="height:'+height.toFixed(2)+'%;background:'+tone+'"></span>':
          '<span class="asi32-owner-bar--empty">Sin dato</span>')+'</span></span>';
    };
    const groups=items.map(x=>
      '<button type="button" class="asi32-owner-group" data-asi-owner="'+x.id+'" '+
        'aria-label="Abrir ficha de '+esc(x.name)+', avance físico '+pct(x.fys)+', pagos respecto al saldo definitivo '+pct(x.pay)+'">'+
        '<span class="asi32-owner-bars">'+bar(x,'fys','#f1bf2c')+bar(x,'pay','#19804b')+'</span>'+
        '<span class="asi32-owner-name">'+esc(x.name)+'</span>'+
        '<span class="asi32-owner-count">'+x.metas+' metas · Ver detalle ↗</span></button>').join('');
    const list=items.map(x=>
      '<button type="button" class="asi32-chart-item" data-asi-owner="'+x.id+'" aria-label="Ver ficha de '+esc(x.name)+'">'+
        '<span class="asi32-label"><strong>'+esc(x.name)+'</strong><small>'+x.metas+' metas · '+(x.budget.n?'Con datos presupuestales':'Sin informe presupuestal')+'</small></span>'+
        mini(x.fys,year,'#f1bf2c')+mini(x.pay,year,'#19804b')+'<span aria-hidden="true">↗</span></button>').join('');
    const title='Avance consolidado del Plan de Acción '+yearLabel(year)+' · Secretarías y entidades';
    return '<section class="asi32-block asi32-owner-section" data-asi-owner-section>'+
      pageTitle(title,'Comparativo físico y financiero con fuente y corte por vigencia. Selecciona una entidad para consultar sus metas.','Seguimiento del Plan de Acción')+
      '<article class="asi32-card asi32-owner-card">'+
        '<div class="asi32-owner-topline"><div><strong>Comparación por responsable</strong><small>Vigencia: '+yearLabel(year)+
          (state.year==='all'?' · Último año con ejecución reportada':' · Filtro seleccionado')+'</small></div>'+
          '<div class="asi32-owner-legend"><span><i style="background:#f1bf2c"></i>Ejecución física promedio</span>'+
            '<span><i style="background:#19804b"></i>Pagos / saldo definitivo</span></div></div>'+
        (isEmpty?
          '<div class="asi32-empty asi32-owner-no-data" role="status"><strong>Sin reporte de ejecución para '+year+'.</strong>'+
            '<p>No hay resultados físicos ni pagos documentados de esta vigencia. Puedes consultar 2024, 2025 o el tercer trimestre de 2026.</p></div>':
          '<div class="asi32-owner-scroll" role="region" tabindex="0" aria-label="Gráfica de columnas de responsables">'+
            '<div class="asi32-owner-plot" style="--owner-max:'+ceiling+'">'+
              '<div class="asi32-owner-axis" aria-hidden="true"><span>'+pct(ceiling)+'</span><span>'+pct(ceiling*.75)+'</span>'+
                 '<span>'+pct(ceiling*.5)+'</span><span>'+pct(ceiling*.25)+'</span><span>0 %</span></div>'+
              '<div class="asi32-owner-groups">'+groups+'</div></div></div>')+
        '<p class="asi32-source">Amarillo: promedio simple de porcentajes físicos reportados por las metas de cada entidad. Verde: pagos / saldo definitivo de esas metas en '+yearLabel(year)+'. Son indicadores diferentes, no un porcentaje oficial de cumplimiento global. '+(year===2026?'Fuente: Excel Plan de Acción 2026 3T, corte 30/09/2026. Las dependencias son las registradas en ese archivo.':'Fuente: planes anuales de la matriz original.')+'</p>'+
      '</article>'+
      (!isEmpty?'<details class="asi32-owner-table"><summary>Ver comparación numérica detallada por secretaría</summary>'+
        '<div class="asi32-chart-list">'+list+'</div></details>':'')+
      '</section>';
  }
  function homeProgress(rows){
    const subset=yearsToDisplay(),all=subset.length===4;
    const items=years.map((y,i)=>({year:y,index:i,avg:physical(rows,i),count:rows.filter(r=>Number.isFinite(r.physical[i])).length})).filter(x=>subset.includes(x.index));
    return '<article class="asi32-card asi32-home-progress" aria-labelledby="asi32-progress-title">'+
      '<div class="asi32-home-cardhead"><div><span class="asi32-eyebrow">Seguimiento físico · Matriz de Control</span><h3 id="asi32-progress-title">Avances del Plan de Desarrollo</h3>'+
      '<p>Porcentaje promedio de metas con avance documentado, por vigencia.</p></div><span class="asi32-home-tag">Escala de referencia: 100 %</span></div>'+
      '<div class="asi32-plot-scroll" tabindex="0" role="region" aria-label="Columnas anuales de avance físico"><div class="asi32-progress-columns">'+
      '<div class="asi32-vcolumn"><strong>100 %</strong><div class="asi32-vtrack"><span style="height:100%;background:#087a4e"></span></div><b>Referencia anual</b><small>Escala, no ejecución</small></div>'+
      '<div class="asi32-home-annual">'+items.map(item=>'<div class="asi32-vcolumn asi32-home-annual-item"><strong class="'+(item.avg===null?'asi32-home-no-data':'asi32-home-annual-value')+'">'+pct(item.avg)+'</strong>'+
        '<div class="asi32-vtrack">'+(item.avg===null?'<div class="asi32-home-missing">Sin datos de ejecución</div>':'<span style="height:'+Math.min(100,item.avg*100).toFixed(4)+'%;background:'+colorYear[item.index]+'"></span>')+'</div>'+
        '<b>'+yearLabel(item.year)+'</b><small>'+(item.avg===null?'Sin reporte':item.count+' de '+rows.length+' metas con avance informado')+'</small></div>').join('')+
      '</div></div></div>'+
      '<div class="asi32-home-method"><strong>Cómo interpretar este gráfico</strong><p>Los porcentajes son promedios simples de las metas que tienen dato; no representan el cumplimiento ponderado u oficial de todo el cuatrienio. '+(all?'2026 incluye enero–septiembre (tercer trimestre); 2027 aún no tiene ejecución reportada.':'El filtro muestra únicamente la vigencia seleccionada; 2026 corresponde al tercer trimestre.')+'</p></div>'+
      '<p class="asi32-source">'+esc(sourceNote)+'</p>'+accumulationMethod(rows)+'</article>';
  }
  function accumulationMethod(rows){
    const cumulative=rows.filter(r=>details[r.id]?.accumulation==='Acumulativo').length;
    const nonCumulative=rows.filter(r=>details[r.id]?.accumulation==='No acumulativo').length;
    return '<details class="asi32-methodology" data-asi-accumulation><summary>Avance anual y acumulado: alcance de los datos</summary><p>La selección contiene '+cumulative+' metas acumulativas y '+nonCumulative+' no acumulativas, según el Plan Indicativo. Los porcentajes anuales proceden del avance ponderado de actividades, no de cantidades ejecutadas del indicador.</p><p>Para calcular el acumulado del cuatrienio hace falta una metodología institucional que defina la agregación entre metas y vigencias, los pesos, las cantidades ejecutadas, la fecha de corte y el tratamiento de blancos. Las fórmulas revisadas del Excel no contienen esa regla. No se suman los promedios ni se asigna un peso de 25 % a cada año.</p><p>La columna verde es una referencia de escala anual de 100 %, no una programación financiera ni un acumulado certificado.</p></details>';
  }
  function homeFinance(rows){
    const subset=yearsToDisplay(),amounts=years.map((y,i)=>sum(rows.map(r=>r.indicative[i]))),max=Math.max(1,...amounts);
    return '<article class="asi32-card asi32-home-finance" aria-labelledby="asi32-finance-title">'+
      '<div class="asi32-home-cardhead"><div><span class="asi32-eyebrow">Recursos y ejecución financiera</span><h3 id="asi32-finance-title">Programación y pagos</h3>'+
      '<p>Plan Indicativo frente a pagos informados en el Plan de Acción.</p></div></div>'+
      '<div class="asi32-home-finance-rows">'+years.map((year,i)=>{
        if(!subset.includes(i))return '';
        const b=budget(rows,i),has=b.n>0,planned=amounts[i];
        return '<div class="asi32-home-finance-row"><div class="asi32-home-finance-label"><strong>'+yearLabel(year)+'</strong><span>Programado: $ '+fmt.format(planned/1e6)+' millones COP</span></div>'+
          '<div class="asi32-home-finance-bars"><div title="Programado: '+money.format(planned)+'">'+bar(planned/max,'#128258')+'</div>'+
          (has?'<div title="Pagos informados: '+money.format(b.p)+'">'+bar(b.p/max,'#d7a619')+'</div><small class="asi32-home-paid">Pagos informados: $ '+fmt.format(b.p/1e6)+' millones COP</small>':
          '<small class="asi32-home-no-data">Pagos: sin reporte</small>')+'</div></div>';
      }).join('')+'</div>'+
      '<div class="asi32-legend"><span><i class="asi32-dot" style="background:#128258"></i>Presupuesto programado</span>'+
      '<span><i class="asi32-dot" style="background:#d7a619"></i>Pagos reportados</span></div>'+
      '<p class="asi32-source">Programación del Plan Indicativo y pagos del Plan de Acción son conceptos distintos. Los pagos de 2026 proceden del Plan de Acción 3T (enero–septiembre); 2027 continúa sin reporte.</p>'+
      goPlanButton()+'</article>';
  }
  function homeStructure(rows){
    const items=catalog.lines.map((label,index)=>({label,index,rows:rows.filter(r=>r.line===index)})).filter(x=>x.rows.length);
    return '<article class="asi32-card asi32-home-lines"><div class="asi32-home-cardhead"><div><span class="asi32-eyebrow">Organización del Plan</span>'+
      '<h3>Líneas estratégicas</h3><p>Distribución de metas producto en la selección actual.</p></div></div>'+
      '<div class="asi32-home-lines-list">'+items.map(x=>
        '<button type="button" class="asi32-home-line" data-asi-home-line="'+x.index+'"><span class="asi32-home-line-name">'+esc(x.label)+'</span>'+
        '<span class="asi32-home-line-bar">'+bar(x.rows.length/Math.max(1,rows.length),'#248866')+'</span>'+
        '<strong>'+x.rows.length+' metas</strong><span aria-hidden="true">›</span></button>').join('')+'</div>'+
      '<p class="asi32-source">El número de metas representa registros de la matriz, no un porcentaje de ejecución. Selecciona una línea para explorar sus metas.</p></article>';
  }
  function homeCoverage(rows){
    const subset=yearsToDisplay();
    return '<article class="asi32-card asi32-home-coverage"><div class="asi32-home-cardhead"><div><span class="asi32-eyebrow">Calidad y cobertura de la fuente</span>'+
      '<h3>¿Qué información está disponible?</h3><p>Antes de interpretar las gráficas, comprueba cuántas metas tienen reporte.</p></div></div>'+
      '<div class="asi32-home-coverage-grid">'+years.map((year,i)=>{
        if(!subset.includes(i))return '';
        const count=rows.filter(r=>Number.isFinite(r.physical[i])).length;
        return '<div class="asi32-home-coverage-item"><span>'+yearLabel(year)+'</span><strong>'+(count?count+' / '+rows.length:'Sin reporte')+'</strong>'+
          '<small>'+(count?'Metas con porcentaje físico':'Hoja anual no diligenciada')+'</small></div>';
      }).join('')+'</div>'+
      '<div class="asi32-home-method"><strong>Sobre los datos</strong><p>La matriz aporta programación de los cuatro años y ejecución 2024–2025. El Excel independiente Plan de Acción 2026 3T aporta ejecución de enero a septiembre de 2026. La ausencia de datos en 2027 no se interpreta como cero.</p></div></article>';
  }
  function columns(items,label,formatValue=pct){
    const valid=items.map(x=>x.value).filter(Number.isFinite);
    const max=Math.max(1,...valid);
    return '<div class="asi32-plot-scroll" tabindex="0" role="region" aria-label="'+esc(label)+'"><div class="asi32-data-columns" style="--columns:'+Math.max(1,items.length)+'">'+items.map(x=>
      '<div class="asi32-vcolumn"><strong>'+esc(formatValue(x.value))+'</strong><div class="asi32-vtrack">'+
      (Number.isFinite(x.value)?'<span style="height:'+(Math.max(0,x.value)/max*100).toFixed(4)+'%;background:'+esc(x.color||'#087d50')+'"></span>':'<div class="asi32-home-missing">Sin reporte</div>')+
      '</div><b>'+(x.goal?'<button type="button" class="asi32-meta-link" data-asi-goal="'+x.goal+'">'+esc(x.label)+'</button>':esc(x.label))+'</b><small>'+esc(x.note||'')+'</small></div>').join('')+'</div></div>';
  }
  function pairedExecution(rows){
    const items=yearsToDisplay().flatMap(i=>{
      const count=rows.filter(r=>Number.isFinite(r.physical[i])).length,b=budget(rows,i);
      return [{label:yearLabel(years[i])+' · Física',value:physical(rows,i),color:'#e6b322',note:count+' de '+rows.length+' metas con reporte'},
        {label:yearLabel(years[i])+' · Pagos / saldo',value:financialRatio(rows,i),color:'#138151',note:b.n+' de '+rows.length+' metas con ambos valores'}];
    });
    return '<article class="asi32-card asi32-paired"><h3>Ejecución física y presupuestal</h3><p class="asi32-sub">Dos columnas por vigencia, sin sumar porcentajes anuales.</p>'+columns(items,'Ejecución física y pagos respecto al saldo definitivo')+
      '<p class="asi32-source">Física: promedio simple de porcentajes de metas con reporte. Financiera: suma de pagos / suma del saldo definitivo de las mismas metas con ambos campos numéricos y denominador positivo. Son medidas diferentes. Escala compartida: de 0 % al mayor valor entre 100 % y los reportes visibles. Los años sin reporte se conservan vacíos.</p></article>';
  }
  function financialStages(rows){
    const selected=yearsToDisplay(),stages=['Saldo definitivo','CDP','Registros presupuestales','Obligaciones','Pagos'];
    const tones=['#127db5','#238c58','#ed9039','#348f9a','#c25255'];
    const items=stages.map((label,col)=>{
      const values=rows.flatMap(r=>selected.map(i=>details[r.id]?.financial[i][col])).filter(Number.isFinite);
      return {label,value:values.length?sum(values):null,color:tones[col],note:values.length+' de '+(rows.length*selected.length)+' campos meta–año'};
    });
    return '<article class="asi32-card asi32-stages"><h3>Gestión financiera · Cinco etapas del Plan de Acción</h3><p class="asi32-sub">'+
      (state.year==='all'?'Cuatrienio seleccionado; importes reportados en 2024, 2025 y 2026 3T.':'Vigencia '+yearLabel(state.year))+
      '</p>'+columns(items,'Cinco etapas financieras en millones de pesos',v=>Number.isFinite(v)?'$ '+fmt.format(v/1e6)+' M':'Sin reporte')+
      '<p class="asi32-source">Valores en millones de COP; altura proporcional al mayor importe visible (base cero). Campos AI:AM (2024), AR:AV (2025) de la matriz y AW:BA del Plan de Acción 2026 3T, una fila resumen por meta. El saldo definitivo no se suma a la programación del Plan Indicativo. Obligaciones es causación de cuentas; no es una etapa independiente de facturación. Las etapas no se suman entre sí.</p></article>';
  }
  function pendingSources(){
    const requested=['estados','facturacion'];
    return '<section class="asi32-block asi32-pending" data-asi-pending><h3>Información pendiente de fuente institucional</h3><div class="asi32-requirements">'+evidence.sourceRequirements.filter(x=>requested.includes(x.id)).map(requirement).join('')+'</div></section>';
  }
  function requirement(item){return '<article class="asi32-card asi32-requirement" data-asi-requirement="'+esc(item.id)+'"><span class="asi32-eyebrow">Fuente pendiente</span><h3>'+esc(item.title)+'</h3><p>'+esc(item.current)+'</p><details><summary>Información necesaria para completar este componente</summary><p>'+esc(item.missing)+'</p><p><strong>Permitirá activar:</strong> '+esc(item.enables)+'</p></details></article>';}
  function evidenceRows(rows){
    const selected=new Set(rows.map(r=>r.id));
    return evidence.records.filter(r=>selected.has(r.goal)&&(state.year==='all'||String(r.year)===state.year));
  }
  function evidenceSection(rows){
    const records=evidenceRows(rows);
    const dates=new Intl.DateTimeFormat('es-CO',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
    const months=new Intl.DateTimeFormat('es-CO',{month:'long',year:'numeric',timeZone:'UTC'});
    const dateLabel=r=>r.documentDate?'Fecha del documento: '+dates.format(new Date(r.documentDate+'T00:00:00Z')):'Periodo del documento: '+months.format(new Date(r.documentMonth+'-01T00:00:00Z'));
    return '<section class="asi32-block asi32-evidence" id="asi32-resultados" data-asi-evidence>'+pageTitle('Resultados y documentos de seguimiento','Documentos revisados y vinculados a una meta y actividad. Se conserva la fecha o el mes que identifica la fuente, sin presentarlos como noticias recientes.','Seguimiento documentado')+
      '<div class="asi32-evidence-grid">'+(records.length?records.map(r=>'<article class="asi32-card asi32-evidence-card" data-asi-evidence-id="'+esc(r.id)+'"><span class="asi32-eyebrow">Meta '+r.goal+' · Actividad '+esc(r.activity)+'</span><h3>'+esc(r.title)+'</h3><p>'+esc(r.summary)+'</p><p class="asi32-evidence-date">'+esc(r.institution)+'<br>'+esc(dateLabel(r))+'</p><a class="asi32-action" href="'+esc(r.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Leer documento PDF ↗</a><button class="asi32-action asi32-action--ghost" type="button" data-asi-open-meta="'+r.goal+'">Consultar meta '+r.goal+'</button><details class="asi32-source"><summary>Procedencia y alcance</summary><p>'+esc(r.sourceTitle)+' · '+esc(r.sourceSections)+'. Periodo: '+esc(r.period)+'.</p><p>'+esc(r.matrixReference)+'. Documento localizado en la carpeta de soportes de la matriz y leído durante la revisión documental. El contenido se atribuye a su fuente; no certifica el cumplimiento total de la meta.</p></details></article>').join(''):'<div class="asi32-empty" role="status">No hay documentos revisados para las metas y la vigencia seleccionadas. Para incorporar resultados se necesita un informe que identifique la meta o actividad, entidad, periodo y soporte verificable.</div>')+'</div><p class="asi32-source">Los documentos no actualizan automáticamente los porcentajes almacenados en la Matriz de Control. Pueden describir otro corte o un alcance diferente. No se suman los participantes ni se atribuyen porcentajes de una actividad al conjunto de la meta.</p></section>';
  }
  function editorialAvailability(){
    return '<section class="asi32-block asi32-editorial-availability" data-asi-editorial><div class="asi32-requirements">'+evidence.sourceRequirements.filter(x=>['fotografias','reconocimiento'].includes(x.id)).map(requirement).join('')+'</div></section>';
  }
  function publications(){
    const scoped=['line','sector','program','owner'].some(k=>state[k]!=='all')||!!state.q;
    const records=scoped?[]:evidence.publications.filter(r=>state.year==='all'||String(r.year)===state.year);
    return '<section class="asi32-block" data-asi-publications>'+pageTitle('Publicaciones institucionales','Publicaciones con fecha y procedencia verificadas. No se atribuyen a una meta sin una relación documentada.','Información municipal')+'<div class="asi32-evidence-grid">'+(records.length?records.map(r=>'<article class="asi32-card" data-asi-publication="'+esc(r.id)+'"><p class="asi32-eyebrow">Publicado el '+esc(new Intl.DateTimeFormat('es-CO',{dateStyle:'long',timeZone:'UTC'}).format(new Date(r.publishedAt+'T00:00:00Z')))+'</p><h3>'+esc(r.title)+'</h3><p>'+esc(r.summary)+'</p><p>'+esc(r.institution)+'</p><a class="asi32-action" href="'+esc(r.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Leer publicación original ↗</a></article>').join(''):'<p class="asi32-empty">No hay publicaciones verificadas vinculadas a esta selección. La publicación municipal disponible no tiene una meta asignada en la fuente.</p>')+'</div><p class="asi32-source">La fecha corresponde a la publicación original; no es una actualización de los porcentajes de la matriz ni una certificación de resultados.</p></section>';
  }
  function start(rows){
    return '<section class="asi32-block asi32-home-intro">'+
      pageTitle('Inicio · Seguimiento del cuatrienio 2024–2027',
        'Consulta de metas producto con información física y financiera de la matriz y del Plan de Acción 2026 3T.',
        'Así cumplimos · 3.2')+
      '<div class="asi32-home-lead"><strong>Vista general</strong><span>Elige vigencia, línea, sector, programa o dependencia para actualizar todas las cifras de esta página.</span><button class="asi32-owner-shortcut" data-asi-show-exec type="button">Ver gráfica de las 8 secretarías ↗</button>'+sources.shortcut()+'</div>'+
      '<div class="asi32-home-main-grid">'+homeProgress(rows)+homeFinance(rows)+'</div></section>'+
      '<section class="asi32-block asi32-home-bottom">'+
      '<div class="asi32-home-bottom-grid">'+homeStructure(rows)+homeCoverage(rows)+'</div></section>'+evidenceSection(rows)+publications()+editorialAvailability()+quickAccess();
  }
  function quickAccess(){return '<section class="asi32-block asi32-quick-access"><h3>Accesos rápidos</h3><div><button type="button" class="asi32-action" data-asi-jump="metas">Consultar metas</button><button type="button" class="asi32-action" data-asi-jump="ejecutivo">Comparar entidades</button><button type="button" class="asi32-action" data-asi-jump="indicadores">Indicadores y fuentes</button>'+goPlanButton()+'<a class="asi32-action asi32-action--ghost" data-asi-citizen href="'+esc(evidence.citizenChannel.url)+'" target="_blank" rel="noopener noreferrer">'+esc(evidence.citizenChannel.title)+'</a></div><p class="asi32-sub">'+esc(evidence.citizenChannel.scope)+'</p></section>';}
  function executive(rows){
    return '<section class="asi32-block">'+pageTitle('Dashboard ejecutivo',
      'Lectura comparativa de la ejecución física y los pagos reportados por las secretarías y entidades.','Seguimiento del cuatrienio')+
      '</section>'+ownerBar(rows)+
      '<section class="asi32-block">'+pairedExecution(rows)+'</section><section class="asi32-block">'+financialStages(rows)+'</section>'+pendingSources();
  }
  function plan(rows){
    const lines=catalog.lines.map((name,id)=>({name,id,rows:rows.filter(r=>r.line===id)})).filter(x=>x.rows.length);
    return '<section class="asi32-block">'+pageTitle('Plan de Desarrollo · Programación y seguimiento por línea','Comparación por línea y vigencia. Desplázate dentro de la tabla para consultar todos los campos.','Plan 2024–2027')+
      '<div class="asi32-table-scroll" tabindex="0" role="region" aria-label="Matriz anual por línea estratégica"><table class="asi32-table asi32-plan-table"><thead><tr><th>Línea estratégica</th><th>Año</th><th>Reportes físicos</th><th>Promedio físico</th><th>Programación Indicativo COP</th><th>Saldo definitivo COP</th><th>Pagos COP</th><th>Pagos / saldo</th><th>Explorar</th></tr></thead><tbody>'+
      lines.map(x=>yearsToDisplay().map(i=>{const b=budget(x.rows,i),n=x.rows.filter(r=>Number.isFinite(r.physical[i])).length;
        return '<tr><th scope="row">'+esc(x.name)+'</th><td>'+yearLabel(years[i])+'</td><td>'+n+' / '+x.rows.length+'</td><td>'+pct(physical(x.rows,i))+'</td><td>'+money.format(sum(x.rows.map(r=>r.indicative[i])))+'</td><td>'+esc(b.n?money.format(b.b):'Sin reporte')+'</td><td>'+esc(b.n?money.format(b.p):'Sin reporte')+'</td><td>'+pct(financialRatio(x.rows,i))+'</td><td><button type="button" class="asi32-action" data-asi-drill="line" data-index="'+x.id+'">Ver metas</button></td></tr>';
      }).join('')).join('')+'</tbody></table></div><p class="asi32-source">Programación: Plan Indicativo AV, CI, DU y FG. Ejecución: resúmenes de los planes de acción; blancos excluidos del promedio, nunca tratados como cero. La programación no equivale al saldo definitivo. Las cifras de cada línea respetan los filtros; el botón permite consultar sus metas.</p>'+goPlanButton()+'</section>'+sources.poai(rows)+sources.independent();
  }
  function grouping(rows,kind){
    const dict=catalog[ids(kind)];const title=kind==='line'?'Líneas estratégicas':kind==='sector'?'Sectores MGA':kind==='program'?'Programas':'Dependencias responsables';
    const desc='Explora '+title.toLowerCase()+' y profundiza hasta la ficha de cada meta.';
    return '<section class="asi32-block">'+pageTitle(title,desc,'Visor por clasificación')+'<div class="asi32-section-grid">'+dict.map((value,index)=>{
      const sub=kind==='owner'?ownerScope(rows,index):rows.filter(r=>r[kind]===index);if(!sub.length)return '';
      return '<article class="asi32-group"><span class="asi32-eyebrow">'+sub.length+' metas asociadas</span><h3>'+esc(value)+'</h3><div class="asi32-pills"><span class="asi32-pill">'+unique(sub.map(r=>r.sector))+' sectores</span><span class="asi32-pill">'+unique(sub.map(r=>r.program))+' programas</span></div>'+
        '<div class="asi32-class-chart" aria-label="Avance físico por vigencia">'+yearsToDisplay().map(i=>{
          const v=physical(sub,i),count=sub.filter(r=>Number.isFinite(r.physical[i])).length;
          return '<div class="asi32-class-row" data-asi-class-row><b>'+yearLabel(years[i])+'</b>'+bar(v,colorYear[i])+'<strong>'+pct(v)+'</strong><small>'+count+' / '+sub.length+' reportes · Pagos / saldo: '+pct(financialRatio(sub,i))+'</small></div>';
        }).join('')+'</div><p class="asi32-source">Física: promedio simple de metas informadas, escala de barras 0–100 % (valor exacto visible). Programado '+(state.year==='all'?'2024–2027':state.year)+': '+compact(stat(sub).indicative)+' · '+unique(sub.map(r=>ownerAt(r,latestReported())))+' responsables. Pagos / saldo usa las mismas metas con ambos campos numéricos.</p>'+
        '<button class="asi32-action" type="button" data-asi-drill="'+kind+'" data-index="'+index+'">'+(kind==='owner'?'Ver ficha y todas las metas':'Explorar metas')+' ↗</button></article>';
    }).join('')+'</div></section>';
  }
  function goalCard(r){
    const meta=details[r.id];
    const which=yearsToDisplay();const annual=which.map(i=>{
      const p=r.physical[i],b=r.action[i],paid=r.paid[i];
      return '<div class="asi32-finance"><strong>'+yearLabel(years[i])+'</strong>'+bar(p,colorYear[i])+'<strong>'+pct(p)+'</strong></div>'+
        '<small>Programación física: '+esc(Number.isFinite(meta?.targets[i])?quantity.format(meta.targets[i])+' '+meta.unit:'Sin dato')+' · Programación presupuestal: '+compact(r.indicative[i])+'. '+(Number.isFinite(b)?'Saldo definitivo: '+compact(b)+' · Pagos: '+compact(paid):'Sin ejecución presupuestal registrada')+'</small>';
    }).join('');
    return '<article class="asi32-goal" id="asi32-meta-'+r.id+'" tabindex="-1"><div class="asi32-goal-meta"><span class="asi32-goal-number">META '+r.id+'</span><small>BPIN '+esc(r.bpin||'no informado')+'</small></div>'+
      '<h3>'+esc(r.name)+'</h3><div class="asi32-pills"><span class="asi32-pill">'+esc(catalog.owners[ownerAt(r,latestReported())])+'</span><span class="asi32-pill">'+esc(catalog.lines[r.line])+'</span></div>'+
      '<small><strong>Sector:</strong> '+esc(catalog.sectors[r.sector])+'</small><small><strong>Programa:</strong> '+esc(catalog.programs[r.program])+'</small>'+
      '<small><strong>Indicador '+esc(meta?.code)+':</strong> '+esc(meta?.indicator)+' · Unidad: '+esc(meta?.unit)+'</small>'+sources.goalInfo(r)+annual+
      (which.includes(2)?'<small data-asi-meta-2026><strong>2026 3T:</strong> corte 30/09/2026 · fila '+meta?.action2026?.sourceRow+' · '+(meta?.action2026?.activities.length||0)+' actividades. Responsable del corte: '+esc(meta?.action2026?.agency)+'. Porcentaje presupuestal del Excel: '+pct(meta?.action2026?.budgetPct)+' (RP / saldo). Códigos de indicador del archivo 3T: '+esc([meta?.action2026?.info?.indicatorCode].flat().filter(v=>v!=null).join(' · '))+'</small>':'')+
      '<details class="asi32-source"><summary>Fuente y metodología de la meta</summary><p>Plan Indicativo, fila '+meta?.row+'. Línea base: '+esc(meta?.base??'Sin dato')+'; valor esperado del cuatrienio: '+esc(meta?.expected??'Sin dato')+' '+esc(meta?.unit)+'. Tipo: '+esc(meta?.type)+'; acumulación: '+esc(meta?.accumulation)+'. Fuente de línea base: '+esc(meta?.source||'No informada')+'.</p><p>Porcentajes físicos reportados en Acción 2024 AG'+meta?.actionRows[0]+' y Acción 2025 AP'+meta?.actionRows[1]+'. Finanzas: AI:AM / AR:AV en las mismas filas resumen. Para 2026: Plan de Acción 3T, columna AU y etapas AW:BA, fila '+meta?.action2026?.sourceRow+', corte 30/09/2026. Los porcentajes físicos no se suman entre vigencias. La programación física y el porcentaje de actividades ejecutadas son medidas distintas.</p></details></article>';
  }
  function metas(rows){
    return '<section class="asi32-block">'+pageTitle('Metas producto','Cada meta conserva su redacción del Excel, sector, programa, responsable, programación y ejecución por año.','Seguimiento desde la matriz')+
      '<p class="asi32-filter-count">'+rows.length+' metas visibles con los filtros actuales</p><div class="asi32-goals">'+(rows.length?rows.map(goalCard).join(''):'<div class="asi32-empty">No hay metas con estos filtros.</div>')+'</div></section>'+sources.contracts(rows);
  }
  function indicatorPage(rows){
    return '<section class="asi32-block">'+pageTitle('Indicadores de metas producto','Catálogo de indicadores del Plan Indicativo asociado a cada meta, con unidad, programación y procedencia.','Variables de la fuente')+
      '<p class="asi32-sub">'+rows.length+' asociaciones meta–indicador. Un código puede aparecer en varias metas; no se presenta este conteo como indicadores únicos.</p>'+
      '<div class="asi32-table-scroll" tabindex="0" role="region" aria-label="Indicadores y programación física"><table class="asi32-table asi32-indicator-table"><thead><tr><th>Meta / código</th><th>Indicador</th><th>Unidad</th><th>Línea base</th><th>Esperado cuatrienio</th>'+yearsToDisplay().map(i=>'<th>'+yearLabel(years[i])+' · Programación / reporte físico</th>').join('')+'<th>Tipo y acumulación</th><th>Procedencia</th></tr></thead><tbody>'+
      rows.map(r=>{const d=details[r.id];return '<tr><th scope="row"><button type="button" class="asi32-meta-link" data-asi-open-meta="'+r.id+'">Meta '+r.id+'</button><br>'+esc(d.code)+'</th><td>'+esc(d.indicator)+'</td><td>'+esc(d.unit)+'</td><td>'+esc(d.base??'Sin dato')+'</td><td>'+esc(d.expected??'Sin dato')+'</td>'+yearsToDisplay().map(i=>'<td>'+esc(d.targets[i]??'Sin dato')+' '+esc(d.unit)+'<br>Reporte físico: '+pct(r.physical[i])+'</td>').join('')+'<td>'+esc(d.type)+' · '+esc(d.accumulation)+'</td><td>Plan Indicativo K'+d.row+':AA'+d.row+'<br>Fuente de línea base: '+esc(d.source||'Sin dato')+'</td></tr>';}).join('')+'</tbody></table></div><p class="asi32-source">Los valores esperados conservan la unidad del Excel. El reporte físico es el porcentaje de seguimiento del Plan de Acción; no se transforma en una cantidad ejecutada del indicador. Se requiere validación institucional para certificar resultados, ponderaciones o acumulados.</p></section>';
  }
  function detailOwner(rows){
    const idx=state.detailOwner;if(idx===null)return grouping(rows,'owner');
    const label=catalog.owners[idx],sub=ownerScope(rows,idx);
    const fullLabel=label==='Secretaría de Gobierno'?'Secretaría General y de Gobierno':label;
    const s=stat(sub),yy=latestReported(),fin=budget(sub,yy);
    return '<section class="asi32-block"><button type="button" class="asi32-action asi32-action--ghost" data-asi-back>← Regresar al '+(returnTab==='ejecutivo'?'consolidado':'listado de dependencias')+'</button>'+
      '<header class="asi32-detail-banner"><span class="asi32-eyebrow" style="color:#bdecd3">Detalle institucional · '+(state.year==='all'?'Cuatrienio 2024–2027':yearLabel(years[yy]))+'</span><h2>'+esc(fullLabel)+'</h2><p>Información de la entidad y sus metas, según los filtros generales. En cuatrienio completo, la cartera corresponde a responsables de 2026 3T y las series históricas muestran esas mismas metas.'+(fullLabel!==label?' El Plan Indicativo identifica este responsable como «'+esc(label)+'»; los informes institucionales usan su nombre completo.':'')+'</p></header>'+
      '<div class="asi32-grid-3"><article class="asi32-card"><h3>Información estratégica</h3><p class="asi32-sub">Estructura de la entidad dentro del plan</p>'+[
        [unique(sub.map(r=>r.line)),'Líneas estratégicas'],[unique(sub.map(r=>r.sector)),'Sectores MGA'],[unique(sub.map(r=>r.program)),'Programas'],[sub.length,'Metas producto']].map(x=>'<div class="asi32-finance" style="grid-template-columns:55px 1fr"><strong style="font-size:24px;color:#0b8653">'+x[0]+'</strong><span>'+x[1]+'</span></div>').join('')+'</article>'+
      '<article class="asi32-card"><h3>Presupuesto de la entidad</h3><p class="asi32-sub">Saldo definitivo del Plan de Acción '+yearLabel(years[yy])+(state.year==='all'?' · Última vigencia con reporte':'')+'</p><strong style="font-size:clamp(22px,2.5vw,34px);color:#106a47">'+compact(fin.n?fin.b:null)+'</strong><p>Pagos informados: <strong>'+compact(fin.n?fin.p:null)+'</strong></p><p class="asi32-source">'+fin.n+' de '+sub.length+' metas con datos financieros. Plan Indicativo '+(state.year==='all'?'2024–2027':state.year)+': '+compact(s.indicative)+' programados.</p></article>'+
      '<article class="asi32-card"><h3>Resultados y soportes</h3><p class="asi32-sub">'+evidenceRows(sub).length+' documentos revisados para esta selección</p><p>Los documentos se presentan con su entidad, actividad, periodo y fuente. No certifican por sí solos el cumplimiento total de la meta.</p><button type="button" class="asi32-action asi32-action--ghost" data-asi-results>Consultar resultados documentados</button></article></div></section><section class="asi32-block">'+pairedExecution(sub)+'</section>'+goalComparison(sub)+evidenceSection(sub)+metas(sub);
  }
  function goalComparison(rows){
    const i=latestReported(),items=rows.flatMap(r=>[
      {label:'Meta '+r.id+' · Física',value:r.physical[i],color:'#e6b322',goal:r.id},
      {label:'Meta '+r.id+' · Pagos / saldo',value:Number.isFinite(r.paid[i])&&Number.isFinite(r.action[i])&&r.action[i]>0?r.paid[i]/r.action[i]:null,color:'#138151',goal:r.id}
    ]);
    return '<section class="asi32-block"><article class="asi32-card asi32-goal-chart"><h3>Comparación de metas de la entidad · '+yearLabel(years[i])+'</h3><p class="asi32-sub">'+(state.year==='all'?'Última vigencia con ejecución documentada: 2026 3T. ':'')+rows.length+' metas. Desplázate horizontalmente y selecciona el número para abrir su ficha.</p>'+columns(items,'Avance físico y pagos por meta de la entidad')+'<p class="asi32-source">Dos columnas por meta: porcentaje físico reportado y pagos / saldo definitivo positivo. Cero informado se conserva como 0 %; un campo vacío o denominador cero se muestra sin reporte. Escala compartida de base cero, con referencia mínima de 100 %; los valores por encima de 100 % se conservan.</p></article></section>';
  }
  function content(rows){
    switch(state.tab){
      case 'inicio':return start(rows);
      case 'ejecutivo':return executive(rows);
      case 'plan':return plan(rows);
      case 'lineas':return grouping(rows,'line');
      case 'sectores':return grouping(rows,'sector');
      case 'programas':return grouping(rows,'program');
      case 'dependencias':return grouping(rows,'owner');
      case 'metas':return metas(rows);
      case 'indicadores':return indicatorPage(rows)+sources.ods(rows)+sources.coverage();
      case 'detalle':return detailOwner(rows);
      default:return start(rows);
    }
  }
  function renderFilters(){
    const node=root.querySelector('[data-asi-filters]');if(!node)return;
    const defs=[
      ['year','Vigencia',[['all','Cuatrienio completo (2024–2027)'],...years.map(y=>[String(y),yearLabel(y)])]],
      ['line','Línea estratégica',[['all','Todas las líneas'],...catalog.lines.map((s,i)=>[String(i),s])]],
      ['sector','Sector MGA',[['all','Todos los sectores'],...catalog.sectors.map((s,i)=>[String(i),s])]],
      ['program','Programa',[['all','Todos los programas'],...catalog.programs.map((s,i)=>[String(i),s])]],
      ['owner','Dependencia',[['all','Todas las dependencias'],...catalog.owners.map((s,i)=>[String(i),s])]]
    ];
    node.innerHTML=defs.map(x=>'<label class="asi32-filter"><span>'+esc(x[1])+'</span><select data-asi-filter="'+x[0]+'">'+x[2].map(o=>opt(o[0],o[1],state[x[0]])).join('')+'</select></label>').join('')+
      '<label class="asi32-filter"><span>Buscar en metas</span><input type="search" data-asi-search placeholder="Meta, sector, BPIN…" value="'+esc(state.q)+'"></label>'+
      '<button type="button" class="asi32-clear" data-asi-clear>Limpiar filtros</button>';
  }
  function renderTopCards(){const node=root.querySelector('[data-asi-kpis]');if(node)node.innerHTML=topCards(selectedRows());}
  function renderNav(){
    const nav=root.querySelector('[data-asi-tabs]');if(!nav)return;
    const active=state.tab==='detalle'?'dependencias':state.tab;
    nav.innerHTML=sections.map(x=>'<button type="button" role="tab" id="asi32-tab-'+x[0]+'" aria-controls="asi32-panel" data-asi-tab="'+x[0]+'" aria-selected="'+(active===x[0])+'" tabindex="'+(active===x[0]?'0':'-1')+'">'+visualIcon(tabIcons[x[0]])+'<span>'+esc(x[1])+'</span></button>').join('');
  }
  function renderContent(){const dest=root.querySelector('[data-asi-body]');if(dest){dest.innerHTML=executionNotice()+content(selectedRows());decorateContent(dest);dest.setAttribute('aria-labelledby','asi32-tab-'+(state.tab==='detalle'?'dependencias':state.tab));}}
  function render(){renderFilters();renderTopCards();renderNav();renderContent();}
  root.addEventListener('change',event=>{
    const filter=event.target.closest('[data-asi-filter]');if(!filter)return;
    state[filter.dataset.asiFilter]=filter.value;
    if(filter.dataset.asiFilter==='owner'&&state.tab==='detalle'&&filter.value!=='all')state.detailOwner=Number(filter.value);
    render();
  });
  root.addEventListener('input',event=>{
    if(!event.target.matches('[data-asi-search]'))return;
    state.q=event.target.value;renderTopCards();renderContent();
  });
  root.addEventListener('click',event=>{
    const jump=event.target.closest('[data-asi-jump]');if(jump){state.tab=jump.dataset.asiJump;renderNav();renderContent();root.querySelector('[data-asi-body]')?.scrollIntoView({block:'start'});return;}
    if(event.target.closest('[data-asi-results]')){root.querySelector('[data-asi-evidence]')?.scrollIntoView({block:'start'});return;}
    const openMeta=event.target.closest('[data-asi-open-meta]');
    if(openMeta){state.tab='metas';renderNav();renderContent();const node=root.querySelector('#asi32-meta-'+openMeta.dataset.asiOpenMeta);node?.focus({preventScroll:true});node?.scrollIntoView({block:'start'});return;}
    const goal=event.target.closest('[data-asi-goal]');
    if(goal){const node=root.querySelector('#asi32-meta-'+goal.dataset.asiGoal);node?.focus({preventScroll:true});node?.scrollIntoView({block:'start',behavior:'smooth'});return;}
    const tab=event.target.closest('[data-asi-tab]');
    if(tab){state.tab=tab.dataset.asiTab;renderNav();renderContent();return;}
    const homeLine=event.target.closest('[data-asi-home-line]');
    if(homeLine){state.line=homeLine.dataset.asiHomeLine;state.tab='lineas';render();return;}
    const clear=event.target.closest('[data-asi-clear]');
    if(clear){Object.assign(state,{year:'all',line:'all',sector:'all',program:'all',owner:'all',q:'',detailOwner:null,tab:'inicio'});render();return;}
    if(event.target.closest('[data-asi-show-exec]')){state.tab='ejecutivo';renderNav();renderContent();root.querySelector('[data-asi-owner-section]')?.scrollIntoView({block:'start'});return;}
    const owner=event.target.closest('[data-asi-owner]');
    if(owner){returnTab=state.tab;state.detailOwner=Number(owner.dataset.asiOwner);state.tab='detalle';render();return;}
    const drill=event.target.closest('[data-asi-drill]');
    if(drill){const kind=drill.dataset.asiDrill,idx=drill.dataset.index;
      if(kind==='owner'){returnTab=state.tab;state.detailOwner=Number(idx);state.tab='detalle';}
      else{state[kind]=idx;state.detailOwner=null;state.tab='metas';}
      render();return;
    }
    if(event.target.closest('[data-asi-back]')){state.detailOwner=null;state.tab=returnTab;render();return;}
    if(event.target.closest('[data-asi-go-plan]')){
      const next=document.getElementById('tab-desarrollo-accion');
      if(next){next.click();document.getElementById('desarrollo-accion')?.scrollIntoView({block:'start'});}
      return;
    }
  });
  root.innerHTML='<header class="asi32-hero asi32-hero--compact" aria-label="Así cumplimos, visor del Plan de Desarrollo">'+
    '<div class="asi32-hero-content"><span class="asi32-kicker">SUBACHOQUE · EL MEJOR PLAN · 2024–2027</span>'+
    '<h1>Así cumplimos</h1><p>Seguimiento del Plan de Desarrollo con datos trazables de la matriz municipal.</p></div>'+
    '<div class="asi32-hero-aside"><strong>Cuatrienio + 2026 3T</strong><span>Matriz · Plan de Acción enero–septiembre 2026</span></div></header>'+
    '<div class="asi32-filters" data-asi-filters aria-label="Filtros del visor"></div>'+
    '<div class="asi32-topmetrics" data-asi-kpis aria-label="Indicadores generales de la selección"></div>'+
    '<nav class="asi32-nav" role="tablist" aria-label="Secciones de Así cumplimos" data-asi-tabs></nav>'+
    '<div class="asi32-body" id="asi32-panel" role="tabpanel" data-asi-body aria-live="polite"><p class="asi32-loading">Consultando la matriz consolidada del cuatrienio…</p></div>';
  root.addEventListener('keydown',event=>{
    const tab=event.target.closest('[data-asi-tab]');if(!tab)return;
    const pos=sections.findIndex(x=>x[0]===tab.dataset.asiTab);
    const next=event.key==='ArrowRight'?(pos+1)%sections.length:event.key==='ArrowLeft'?(pos+sections.length-1)%sections.length:event.key==='Home'?0:event.key==='End'?sections.length-1:null;
    if(next===null)return;event.preventDefault();state.tab=sections[next][0];renderNav();renderContent();root.querySelector('[data-asi-tab="'+state.tab+'"]').focus();
  });
  async function load(){
    try {
      const response=await fetch('data/asi-cumplimos-32.gz.b64.txt',{cache:'no-store'});
      if(!response.ok)throw new Error('Fuente local no disponible (HTTP '+response.status+').');
      const base64=(await response.text()).trim();
      if(!base64||typeof DecompressionStream!=='function')throw new Error('No fue posible descomprimir los registros en este navegador.');
      const bytes=Uint8Array.from(atob(base64),ch=>ch.charCodeAt(0));
      let data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      if(data.s!==1||data.g.length!==109||data.o.length!==8||data.l.length!==6||data.sct.length!==19||data.pr.length!==29||Object.keys(data.details||{}).length!==109)throw new Error('La fuente no superó la verificación estructural.');
      const q3Response=await fetch('data/plan-accion-2026-3t.gz.b64.txt',{cache:'no-store'});
      if(!q3Response.ok)throw new Error('No se pudo cargar el Plan de Acción 2026 3T.');
      const q3Bytes=Uint8Array.from(atob((await q3Response.text()).trim()),ch=>ch.charCodeAt(0));
      const q3=await new Response(new Blob([q3Bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      if(!window.TI32Execution2026)throw new Error('No se pudo cargar la integración del corte 2026.');
      data=window.TI32Execution2026.integrate(data,q3);execution2026=data.execution2026;
      catalog={lines:data.l,sectors:data.sct,programs:data.pr,owners:data.o};
      details=data.details||{};
      goals=data.g.map(row);
      if(unique(goals.map(g=>g.id))!==109)throw new Error('Metas duplicadas o incompletas.');
      if(!window.TI32Sources)throw new Error('No se pudo cargar la consulta de hojas originales.');
      sources=window.TI32Sources.create({root,getState:()=>state,getDetails:()=>details,getExecution2026:()=>execution2026,navigate:tab=>{state.tab=tab;renderNav();renderContent();}});
      await sources.load();
      const documentary=await fetch('data/asi-cumplimos-32-evidencias.json',{cache:'no-store'});
      if(!documentary.ok)throw new Error('No se pudo comprobar el inventario de soportes documentales.');
      evidence=await documentary.json();
      if(evidence.schema!==1||evidence.matrixSha256!==data.audit.sha256||!Array.isArray(evidence.records)||!Array.isArray(evidence.publications)||!evidence.citizenChannel||!Array.isArray(evidence.sourceRequirements))throw new Error('Las evidencias no corresponden a la matriz auditada.');
      render();
    } catch(error) {
      const area=root.querySelector('[data-asi-body]');
      if(area)area.innerHTML='<div class="asi32-empty" role="alert"><strong>No se pueden verificar los datos del cuatrienio.</strong><p>'+esc(error.message)+'</p><p>El visor no presenta porcentajes ni presupuestos sin fuente.</p></div>';
    }
  }
  load();
})();
