/* 2.3 Caracterizacion y Diagnostico Municipal — KoBo 2026.
   Exclusivamente agregados, SIN respuestas individuales ni identificadores.
   Fuente: export de respuestas KoBo y XLSForm (17/oct/2026).
   Secciones de vivienda/mejoramiento 17–22 y cierre 23 excluidas. */
(()=>{
  'use strict';
  const root=document.getElementById('data-encuesta');
  if(!root||!root.querySelector('#k23-app'))return;
  const $=id=>root.querySelector('#'+id);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  const norm=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const num=n=>new Intl.NumberFormat('es-CO',{maximumFractionDigits:1}).format(n);
  const pct=n=>{
    const decimals=Math.abs(Number(n)*10-Math.round(Number(n)*10))<1e-7?1:2;
    return new Intl.NumberFormat('es-CO',{maximumFractionDigits:decimals}).format(Number(n)||0);
  };
  const COLORS=['#edbe23','#56b8cc','#6497db','#8f84cd','#df9274','#4aa998','#738caa','#a4aeb9','#d7a65a','#ac8fb4'];
  const defaultId={social:'atlas-G13',economica:'2.2-1',ambiental:'3.1-1',percepcion:'per-gestion-gest'};
  const icon={social:'heart-pulse',economica:'chart',ambiental:'leaf',percepcion:'message'};
  const state={dim:'social',area:'1.1',topic:'atlas-G13',metric:0,search:'',atlasView:0,atlasSeries:0};
  let data=null;
  let atlasManifest=null;
  function allTopics(){
    return (data?.dimensiones||[]).flatMap(d=>d.areas.flatMap(a=>a.temas.map(t=>({...t,dimId:d.id,dimName:d.nombre,areaId:a.id,areaName:a.nombre}))));
  }
  const dims=()=>data?.dimensiones||[];
  const dim=()=>dims().find(d=>d.id===state.dim)||dims()[0];
  const area=()=>dim()?.areas.find(a=>a.id===state.area)||dim()?.areas?.[0];
  const topic=()=>allTopics().find(t=>t.id===state.topic);
  const metric=()=>topic()?.metrics[state.metric]||topic()?.metrics[0];
  function setHash(){
    const params=new URLSearchParams(location.hash.split('?')[1]||'');
    params.set('seccion','data-encuesta');
    params.set('dimension',state.dim);
    params.set('area',state.area);
    params.set('tema',state.topic);
    if(topic()?.atlas){
      params.delete('indicador');
      params.set('grafica',String(state.atlasView+1));
      if(state.atlasSeries)params.set('serie',String(state.atlasSeries));else params.delete('serie');
    }else{
      if(state.metric)params.set('indicador',String(state.metric));else params.delete('indicador');
      if(state.atlasView)params.set('grafica',String(state.atlasView+1));
      else params.delete('grafica');
      params.delete('serie');
    }
    params.delete('nivel');params.delete('sub');params.delete('vista');
    const hash='#data?'+params.toString();
    if(location.hash!==hash)history.pushState({route:'data'},'',hash);
  }
  function syncHash(){
    if(!data||location.hash.split('?')[0]!=='#data')return;
    const p=new URLSearchParams(location.hash.split('?')[1]||'');
    if(p.get('seccion')!=='data-encuesta')return;
    let picked=topicFor(p.get('tema'));
    const requested=dims().find(d=>d.id===p.get('dimension'))||dims()[0];
    if(!picked||picked.dimId!==requested.id)picked=null;
    const chosenArea=requested.areas.find(a=>a.id===p.get('area'))||requested.areas[0];
    const base=topicFor(defaultId[requested.id]);
    const selected=picked||chosenArea.temas.find(t=>t.id===p.get('tema'))||(!p.has('area')?base:null)||chosenArea.temas.find(t=>t.atlas)||chosenArea.temas[0];
    state.dim=requested.id;
    state.area=(picked?.areaId||(!p.has('area')?base?.areaId:null)||chosenArea.id);
    state.topic=selected?.id||chosenArea.temas[0]?.id||'';
    const i=Number(p.get('indicador'));
    state.metric=Number.isInteger(i)&&i>=0?i:0;
    const view=Number(p.get('grafica'));
    state.atlasView=Number.isInteger(view)&&view>=1&&view<=6?view-1:0;
    const series=Number(p.get('serie'));
    state.atlasSeries=Number.isInteger(series)&&series>=0?series:0;
    state.search='';
    render();
  }
  function topicFor(id){return allTopics().find(t=>t.id===id)}
  function gotoDim(id){
    const d=dims().find(v=>v.id===id);
    if(!d)return;
    const original=topicFor(defaultId[id]);
    const selectedArea=d.areas.find(a=>a.id===original?.areaId);
    const first=selectedArea?.temas.find(t=>t.atlas)||d.areas.flatMap(a=>a.temas).find(t=>t.atlas)||original||d.areas.flatMap(a=>a.temas)[0];
    const resolved=topicFor(first?.id);
    state.dim=id;state.area=resolved?.areaId||d.areas[0].id;state.topic=resolved?.id||'';
    state.metric=0;state.search='';state.atlasView=0;state.atlasSeries=0;
    setHash();render();
  }
  function gotoArea(id){
    const a=dim()?.areas.find(v=>v.id===id);if(!a)return;
    state.area=id;state.topic=(a.temas.find(t=>t.atlas)||a.temas[0])?.id||'';state.metric=0;state.search='';state.atlasView=0;state.atlasSeries=0;
    setHash();render();
  }
  function gotoTopic(id){
    const t=topicFor(id);if(!t)return;
    state.dim=t.dimId;state.area=t.areaId;state.topic=id;state.metric=0;state.search='';state.atlasView=0;state.atlasSeries=0;
    const searchPanel=root.querySelector('.k23-search-popover');
    if(searchPanel)searchPanel.open=false;
    setHash();render();
  }
  function renderDims(){
    $('k23-dims').innerHTML=dims().map((d,i)=>
      '<button type="button" class="k23-dim'+(d.id===state.dim?' active':'')+'" data-k23-dim="'+esc(d.id)+
      '" aria-pressed="'+(d.id===state.dim)+'"><span class="k23-dim-index">0'+(i+1)+'</span><span class="k23-dim-copy">'+
      '<strong>'+esc(d.nombre)+'</strong><small>'+esc(d.subtitulo)+'</small></span><span class="k23-dim-arrow" aria-hidden="true">↗</span></button>'
    ).join('');
    $('k23-breadcrumb').textContent=dim().nombre;
  }
  function renderAreas(){
    $('k23-areas').innerHTML=dim().areas.map(a=>
      '<button type="button" class="k23-area'+(a.id===state.area?' active':'')+'" aria-pressed="'+(a.id===state.area)+
      '" data-k23-area="'+esc(a.id)+'">'+esc(a.nombre)+'</button>'
    ).join('');
  }
  function renderTopics(){
    // Original notebook JPGs first; KoBo is still available as source-specific
    // published numbers, never silently replaced with a reconstructed chart.
    const ordered=area().temas.slice().sort((a,b)=>Number(Boolean(b.atlas))-Number(Boolean(a.atlas)));
    $('k23-topics').innerHTML=ordered.length?ordered.map(t=>{
      const code=/^[0-9]+[.][0-9]+-[0-9]+$/.test(t.id)?t.id.replace(/-([0-9]+)$/,'.$1'):'';
      const label=t.id==='atlas-G13'?'Aseguramiento · G13 · JPG original':
        t.id==='1.1-1'?'Aseguramiento · KoBo (datos directos)':
        (t.atlas?t.nombre+' · JPG original':(code?code+'  ':'')+t.nombre+' · KoBo');
      return '<button type="button" class="k23-topic'+(t.id===state.topic?' active':'')+'" aria-pressed="'+(t.id===state.topic)+
        '" data-k23-topic="'+esc(t.id)+'"><span>'+esc(label)+'</span></button>';
    }).join(''):'<span class="k23-no-topics">No hay indicadores publicados para esta área.</span>';
    $('k23-search').value=state.search;
    renderSearch();
  }
  function renderSearch(){
    const results=$('k23-results');
    if(!state.search.trim()){results.hidden=true;results.replaceChildren();return;}
    const q=norm(state.search);
    const hits=allTopics().filter(t=>norm(t.nombre+' '+t.areaName+' '+t.dimName).includes(q)).slice(0,30);
    results.hidden=false;
    results.innerHTML=hits.length?hits.map(t=>
      '<button type="button" class="k23-result" data-k23-topic="'+esc(t.id)+'"><strong>'+esc(t.nombre)+
      '</strong><small>'+esc(t.dimName)+' · '+esc(t.areaName)+'</small></button>').join(''):
      '<p>No hay subtemas con esa palabra.</p>';
  }
  function getMetricLabels(m){
    return (m?.a||[]).map((r,i)=>({label:String(r[0]),count:Number(r[1]),pct:Number(r[2]),color:COLORS[i%COLORS.length]}))
      .filter(x=>Number.isFinite(x.count)&&Number.isFinite(x.pct)&&x.count>=5&&x.pct>=0);
  }
  // Import official frozen tables as additional navigable categories,
  // retaining all 48 historical KoBo topics / 49 KoBo metrics unchanged.
  function applyOfficialTaxonomy(loaded,catalog){
    if(catalog?.version!==1||catalog.dimensions?.length!==4)
      throw Error('Taxonomía territorial incompleta.');
    const before=new Set(loaded.dimensiones.flatMap(d=>d.areas.flatMap(a=>a.temas.map(t=>t.id))));
    if(before.size!==48)throw Error('La cantidad original de indicadores KoBo cambió.');
    const remap=catalog.legacyKoboAreaMap;
    for(const d of loaded.dimensiones){
      const official=catalog.dimensions.find(item=>item.id===d.id);
      if(!official)throw Error('Dimensión no reconocida: '+d.id);
      const old=d.areas.flatMap(a=>a.temas.map(t=>({topic:t,legacyArea:a.id})));
      const grouped=new Map(official.areas.map(a=>[a.id,[]]));
      for(const item of old){
        const target=d.id==='percepcion'?remap[item.topic.id]:item.legacyArea;
        if(!grouped.has(target))throw Error('Área sin correspondencia: '+item.topic.id+' -> '+target);
        grouped.get(target).push(item.topic);
      }
      d.areas=official.areas.map(a=>({id:a.id,nombre:a.nombre,temas:grouped.get(a.id)}));
      d.nombre=official.nombre;
    }
    const after=new Set(loaded.dimensiones.flatMap(d=>d.areas.flatMap(a=>a.temas.map(t=>t.id))));
    if(after.size!==48||[...before].some(id=>!after.has(id)))throw Error('Se perdieron categorías originales de KoBo.');
    if(loaded.dimensiones.some((d,i)=>d.areas.length!==[6,6,4,4][i]))
      throw Error('La estructura oficial 6/6/4/4 no coincide.');
  }
  function integrateAtlas(loaded,atlas,catalog){
    if(atlas?.v!==1||!Array.isArray(atlas.q)||atlas.q.length!==41)
      throw Error('El Atlas debe contener 41 preguntas.');
    const ids=new Set();
    for(const q of atlas.q){
      const id=q[0],binding=catalog.atlasBindings[id];
      if(!/^G[0-9]{2}$/.test(id)||id==='G36'||ids.has(id)||!binding)
        throw Error('Identificador del Atlas inválido: '+id);
      ids.add(id);
      const d=loaded.dimensiones.find(item=>item.id===binding.dimension);
      const a=d?.areas.find(item=>item.id===binding.area);
      if(!a)throw Error('Área oficial sin correspondencia: '+id);
      a.temas.push({id:'atlas-'+id,nombre:id+' · '+q[1],metrics:[],atlas:q,
        classification:catalog.classificationNotes?.[id]||''});
    }
    const counts={social:13,economica:6,ambiental:13,percepcion:9};
    for(const [id,count] of Object.entries(counts)){
      const n=loaded.dimensiones.find(d=>d.id===id).areas.reduce((sum,a)=>
        sum+a.temas.filter(t=>t.atlas).length,0);
      if(n!==count)throw Error('Distribución del Atlas incorrecta: '+id+' = '+n);
    }
    return ids.size;
  }

  // Una ficha = una visualización principal. El Atlas conserva las imágenes
  // originales del notebook y KoBo conserva los conteos publicados por pregunta.
  const paperIcon={
    bars:'<rect x="3" y="13" width="4" height="8" rx="1"/><rect x="10" y="8" width="4" height="13" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/>',
    users:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2M17 11h2a3 3 0 0 1 0 6h-2"/>',
    file:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'
  };
  function showSummary(code,title,description,scope){
    $('k23-indicator-code').textContent=code;
    $('k23-topic-title').textContent=title;
    $('k23-metric-title').textContent=description;
    $('k23-scope').textContent=scope;
  }
  function displayFacts(facts){
    $('k23-keyfacts').innerHTML=facts.map(f=>
      '<div class="k23-keyfact" title="'+esc(f.note||'')+'">'+
      '<span class="k23-keyfact-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">'+
      paperIcon[f.icon||'bars']+'</svg></span><div class="k23-keyfact-copy"><span>'+
      esc(f.label)+'</span><strong>'+esc(f.value)+'</strong>'+
      (f.note?'<small>'+esc(f.note)+'</small>':'')+'</div></div>').join('');
  }
  function displayMetadata(rows){
    $('k23-metadata').innerHTML=rows.filter(row=>row[0]).map(([label,value])=>
      '<div class="k23-metadata-row"><dt>'+esc(label)+'</dt><dd>'+
      esc(String(value??'No consignado').trim()||'No consignado')+'</dd></div>').join('');
  }
  function displayTechnical(sections){
    $('k23-technical').innerHTML=sections.map(([heading,text])=>
      '<p class="k23-technical-paragraph"><strong>'+esc(heading)+'.</strong> '+
      esc(text)+'</p>').join('');
    $('k23-findings').replaceChildren(); // no legacy "Principales hallazgos"
  }
  function selectAtlasImage(q,seriesRows){
    const counts=seriesRows.filter(r=>Number.isFinite(Number(r[1]))&&Number(r[1])>=0);
    const total=counts.reduce((acc,r)=>acc+Number(r[1]),0);
    // Dos o tres porciones exclusivas y sin modelación admiten un círculo
    // legible; para subuniversos, múltiples o muchos grupos se prefieren barras.
    if(counts.length>=2&&counts.length<=3&&Number(q[7])===0&&
       Math.abs(total-Number(q[5]))<1)return 4;
    return 0;
  }
  // Fuente Atlas: el universo de una gráfica puede corresponder a personas,
  // viviendas, hogares, respuestas o casos técnicos.  No son intercambiables.
  const ATLAS_VIVIENDAS=new Set(['G01','G02','G03']);
  const ATLAS_HOGARES=new Set(['G04','G09','G15','G24','G25','G37','G38','G39','G40','G41']);
  function atlasScope(q){
    const id=q[0],universe=Number(q[4])||0,eligible=Number(q[5])||0;
    let unit='encuestas de caracterización',shortUnit='encuestas';
    if(universe===971){unit='personas caracterizadas';shortUnit='personas';}
    else if(id==='G42'){unit='casos de mejoramiento';shortUnit='casos';}
    else if(ATLAS_VIVIENDAS.has(id)){unit='viviendas visitadas';shortUnit='viviendas';}
    else if(ATLAS_HOGARES.has(id)){unit='hogares encuestados';shortUnit='hogares';}
    const caption=num(universe)+' '+unit;
    const detail=eligible!==universe?
      'Base aplicable: '+num(eligible)+' '+shortUnit+' · Universo: '+num(universe):
      'Base del indicador: '+num(eligible)+' '+shortUnit;
    return {caption,detail,unit,shortUnit,universe,eligible};
  }
  function atlasHeadingMarkup(q,scope){
    return '<span class="atlas-source-heading-title">'+esc(q[0])+' | '+esc(q[1])+'</span>'+
      '<span class="atlas-source-heading-base">'+esc(scope.caption)+' · '+esc(scope.detail)+'</span>';
  }
  function renderAtlas(t){
    const q=t.atlas,id=q[0],sourceMeta=atlasManifest?.questions?.[id];
    const series=q[10]||[];
    state.atlasSeries=Math.max(0,Math.min(state.atlasSeries,series.length-1));
    const [seriesName,items]=series[state.atlasSeries]||['Sin serie',[]];
    const valid=items.filter(r=>Number.isFinite(Number(r[1]))&&Number(r[1])>=0);
    const sorted=valid.slice().sort((a,b)=>Number(b[1])-Number(a[1]));
    const major=sorted[0],second=sorted[1];
    const rawOriginal=Number(q[6])||0,estimated=Number(q[7])||0;
    const eligible=Number(q[5])||0,universe=Number(q[4])||0;
    const scope=atlasScope(q);
    const status=String(q[8]||'Sin estado de validación');
    const method=String(q[9]||'El Atlas no consigna observaciones metodológicas adicionales.');
    const label=s=>String(s||'Sin especificar').replaceAll('_',' ');
    state.atlasView=selectAtlasImage(q,valid);
    $('k23-chart').className='k23-chart atlas-chart';
    $('k23-topic-breadcrumb').textContent=dim().nombre+' › '+area().nombre+' › '+id;
    showSummary(id,q[1],
      'Distribución de '+label(seriesName).toLowerCase()+
      ' en '+scope.caption.toLowerCase()+'. La ficha diferencia registros originales y estimaciones.',
      'Atlas estadístico integral · Corte 17–18 de noviembre de 2026');
    const selector=$('k23-metric-selector');
    selector.hidden=series.length<=1;
    selector.innerHTML=series.length>1?
      '<div class="atlas-secondary-selector"><label for="atlas-series">Serie del indicador:</label>'+
      '<select id="atlas-series" aria-label="Seleccionar la serie representada">'+
      series.map((entry,n)=>'<option value="'+n+'"'+(state.atlasSeries===n?' selected':'')+'>'+
      esc(label(entry[0]))+'</option>').join('')+'</select></div>':'';
    const image=sourceMeta?.views?.[state.atlasView];
    const allowed=typeof image==='string'&&
      new RegExp('^assets/atlas-original/'+id+'/'+id+'_[0-9]{2}_[a-z0-9_]+[.]jpg$').test(image);
    const visualization=state.atlasView===4?'gráfica circular':'gráfica de barras horizontales';
    if(allowed){
      $('k23-chart').innerHTML='<figure class="atlas-original-figure">'+
        '<button type="button" class="atlas-image-open" data-atlas-open="1" '+
        'aria-label="Ampliar '+esc(visualization)+' de '+esc(id)+'; '+esc(scope.caption)+'">'+
        '<span class="atlas-annotated-image">'+
        '<img id="k23-atlas-image" class="atlas-original-image" src="'+esc(image)+'" '+
        'alt="'+esc(visualization)+' de '+esc(q[1])+'; universo: '+esc(scope.caption)+
        '" loading="eager" decoding="async" />'+
        '<span class="atlas-source-heading" aria-hidden="true">'+atlasHeadingMarkup(q,scope)+'</span>'+
        '</span></button><figcaption>Fuente gráfica original del Atlas; universo: '+esc(scope.caption)+
        '. Clic para ampliar.</figcaption></figure>';
    }else{
      $('k23-chart').innerHTML='<div class="atlas-image-error" role="status">'+
        'La imagen original no está disponible. Se conserva la información numérica de la ficha.</div>';
    }
    $('k23-source-foot').textContent='Fuente: Atlas estadístico integral de Subachoque · '+
      id+' · '+scope.caption+' · '+num(rawOriginal)+' registros originales · '+num(estimated)+
      ' estimaciones de cobertura · Corte 17–18/11/2026.';
    displayFacts([
      {icon:'bars',label:'Respuesta más frecuente',value:major?
        num(major[1])+' registros':'Sin datos',
        note:major?label(major[0])+(major[2]!=null?' · '+pct(major[2])+' % indicado en la fuente':''):'No hay categoría con conteo.'},
      {icon:'users',label:'Base elegible',value:num(eligible)+' '+scope.shortUnit,
        note:scope.detail+'. La base no siempre coincide con el universo.'},
      {icon:'file',label:estimated?'Estimaciones de cobertura':'Registros originales',
        value:num(estimated||rawOriginal),
        note:estimated?'Estimaciones separadas de '+num(rawOriginal)+' registros originales.':
          'Registros originales identificados en el Atlas.'}
    ]);
    displayMetadata([
      ['Nombre del indicador',q[1]],['Código de gráfica',id],
      ['Dimensión',dim().nombre],['Área',area().nombre],
      ['Serie visualizada',label(seriesName)],['Tipo de gráfica',visualization],
      ['Unidad de medida','Frecuencia por categoría · '+scope.shortUnit],
      ['Unidad de análisis',scope.unit],
      ['Universo documental',scope.caption],['Base elegible',num(eligible)+' '+scope.shortUnit],
      ['Registros originales',num(rawOriginal)],
      ['Estimaciones de cobertura',num(estimated)],
      ['Corte de la información','17–18/11/2026'],
      ['Fuente','Atlas estadístico integral · tablas y JPG originales del notebook'],
      ['Estado de validación',status],
      ['Observaciones metodológicas',method]
    ]);
    const first=major?
      'En '+label(seriesName)+', la respuesta que más aparece es '+label(major[0])+
      ', con '+num(major[1])+' registros'+(major[2]!=null?
      ' ('+pct(major[2])+' % según la tabla original)':'')+'.':'No hay suficientes registros para destacar una respuesta.';
    $('k23-insight').innerHTML='<p>'+esc(first)+'</p>'+
      (second?'<p>Le sigue '+esc(label(second[0]))+', con '+num(second[1])+
      ' registros. Estas cifras describen el conjunto documentado, no todo Subachoque.</p>':
      '<p>Los resultados corresponden a la base observada y no representan por sí solos a toda la población municipal.</p>');
    const total=valid.reduce((acc,v)=>acc+Number(v[1]),0);
    const modeledMarks=valid.reduce((acc,v)=>acc+(Number(v[3])||0),0);
    const privacy=valid.some(v=>Number(v[1])>0&&Number(v[1])<5);
    displayTechnical([
      ['Cobertura y denominador','Universo documental de '+scope.caption+
        '; base elegible de '+num(eligible)+' '+scope.shortUnit+
        '. Se visualizan '+num(valid.length)+' categorías con '+num(total)+
        ' marcas en la serie '+label(seriesName)+'. Los porcentajes se conservan según el denominador usado por la fuente; no se recalculan para subgrupos.'],
      ['Origen de la información',num(rawOriginal)+' registros originales y '+
        num(estimated)+' estimaciones de cobertura en esta pregunta. '+
        'Las marcas estimadas por categoría ('+num(modeledMarks)+
        ') no son encuestas nuevas ni equivalen necesariamente a las estimaciones de cobertura.'],
      ['Calidad y límites',status+'. '+method+
        (t.classification?' '+t.classification:'')+
        (privacy?' Existen categorías con frecuencias reducidas: no se publican desgloses personales.':'')],
      ['Criterio gráfico','Se utiliza una única '+visualization+
        ' original del notebook por su capacidad de comparar las categorías. '+
        'Son datos transversales; no permiten calcular una regresión anual ni establecer relaciones causales.']
    ]);
    $('k23-meta').textContent='Atlas '+id+' · '+series.length+' serie(s).';
  }
  function renderKoboBars(values,m){
    if(!values.length)return '<div class="k23-no-published" role="status">'+
      'No hay categorías publicables de al menos cinco respuestas para esta pregunta.</div>';
    const ordered=values.slice().sort((a,b)=>b.count-a.count);
    const max=Math.max(...ordered.map(x=>x.count),1);
    const markup=ordered.map(v=>{
      const width=Math.max(0,Math.min(100,v.count/max*100));
      return '<div class="k23-one-bar"><div class="k23-one-bar-heading"><span>'+
        esc(v.label)+'</span><strong>'+num(v.count)+' · '+pct(v.pct)+' %</strong></div>'+
        '<div class="k23-one-bar-track" aria-label="'+esc(v.label)+': '+num(v.count)+
        ' respuestas publicadas"><span class="k23-one-bar-fill" style="width:'+width.toFixed(3)+'%"></span></div></div>';
    }).join('');
    return '<div class="k23-one-chart-bars" role="img" aria-label="Barras horizontales basadas en los conteos agregados de KoBo">'+
      markup+'</div><p class="k23-bar-caption">Las barras comparan conteos entre categorías publicadas. '+
      'Los porcentajes se transcriben del agregado original; la longitud de cada barra se ajusta respecto al máximo observado.'+
      (m.type==='multi'?' La pregunta permite respuestas múltiples: los porcentajes pueden sumar más de 100 %.':'')+
      '</p>';
  }
  function renderMetric(){
    const t=topic(),m=metric();
    if(t?.atlas)return renderAtlas(t);
    $('k23-chart').className='k23-chart kobo-chart';
    if(!t||!m){
      $('k23-topic-breadcrumb').textContent=dim().nombre+' › '+area().nombre;
      showSummary('—',area()?.nombre||'Sin indicador',
        'Esta área todavía no dispone de indicadores publicados.','Catálogo territorial · sin valor disponible');
      $('k23-metric-selector').hidden=true;
      $('k23-metric-selector').replaceChildren();
      $('k23-chart').innerHTML='<div class="k23-no-published">No se dispone de registros verificables para dibujar una gráfica.</div>';
      $('k23-source-foot').textContent='Catálogo oficial · Sin datos incorporados.';
      $('k23-keyfacts').replaceChildren();
      displayMetadata([['Estado','Sin indicador incorporado'],['Dimensión',dim().nombre],['Área',area().nombre]]);
      $('k23-insight').innerHTML='<p>No hay datos disponibles para explicar este indicador.</p>';
      displayTechnical([['Alcance','No se presentan cifras, tendencias ni estimaciones sin evidencia registrada.']]);
      return;
    }
    state.metric=Math.min(state.metric,t.metrics.length-1);
    const values=getMetricLabels(m),sorted=values.slice().sort((a,b)=>b.count-a.count);
    const largest=sorted[0],runner=sorted[1],unit=m.unit||'respuestas';
    const code=m.q||t.id;
    $('k23-topic-breadcrumb').textContent=dim().nombre+' › '+area().nombre+' › '+t.nombre;
    showSummary(code,t.nombre,m.title,
      'Encuesta de caracterización · KoBo 2026 · '+(m.universe||'Base válida de la pregunta'));
    const selector=$('k23-metric-selector');
    selector.hidden=t.metrics.length<=1;
    selector.innerHTML=t.metrics.length>1?
      '<div class="atlas-secondary-selector"><label for="k23-metric-select">Indicador KoBo:</label>'+
      '<select id="k23-metric-select" aria-label="Seleccionar indicador">'+
      t.metrics.map((entry,n)=>'<option value="'+n+'"'+(n===state.metric?' selected':'')+'>'+
      esc(entry.title)+'</option>').join('')+'</select></div>':'';
    $('k23-chart').innerHTML=renderKoboBars(values,m);
    $('k23-source-foot').textContent='Fuente: KoBo · encuesta agregada de caracterización · '+
      'Pregunta '+code+' · Corte '+data.corte+'. Se excluyen respuestas individuales.';
    displayFacts([
      {icon:'bars',label:'Respuesta más frecuente',value:largest?
        num(largest.count)+' registros':'Sin cifra',note:largest?
        largest.label+' · '+pct(largest.pct)+' % de la base indicada':'Sin categoría publicable.'},
      {icon:'users',label:'Base válida',value:num(m.n)+' registros',
        note:unit+' · '+(m.universe||'denominador de la pregunta')},
      {icon:'file',label:'Categorías publicadas',value:num(values.length),
        note:'Se publican únicamente categorías con cinco o más registros.'}
    ]);
    displayMetadata([
      ['Nombre del indicador',t.nombre],['Código de pregunta',code],
      ['Pregunta original',m.questionLabel||m.title],
      ['Dimensión',dim().nombre],['Área',area().nombre],
      ['Unidad de medida',unit],['Base válida',num(m.n)],
      ['Universo de la pregunta',m.universe||'No detallado'],
      ['Tipo de respuesta',m.type==='multi'?'Selección múltiple':'Según el formulario original'],
      ['Cobertura',m.coverage==='aproximada'?'Aproximación declarada':'Respuesta directa de KoBo'],
      ['Corte de la información',data.corte],
      ['Fuente','Encuesta municipal de caracterización KoBo · datos agregados'],
      ['Observaciones',m.coverageNote||m.focusNote||m.privacyNote||'No se publican datos individuales.']
    ]);
    const highlighted=values.find(v=>v.label===m.focusCategory)||largest;
    $('k23-insight').innerHTML=highlighted?
      '<p>Entre las respuestas publicadas, '+esc(highlighted.label)+
      ' aparece '+num(highlighted.count)+' veces ('+pct(highlighted.pct)+
      ' % según el agregado de la pregunta).</p>'+
      (runner?'<p>Otra respuesta frecuente es '+esc(runner.label)+' ('+
      num(runner.count)+' registros). Se trata de personas u hogares encuestados, no de un censo municipal.</p>':
      '<p>Es una descripción de quienes respondieron, no una medición de todo el municipio.</p>'):
      '<p>No hay categorías publicables suficientes para hacer una lectura comparativa.</p>';
    const sum=values.reduce((acc,v)=>acc+v.count,0);
    displayTechnical([
      ['Cobertura y universo','La pregunta registra '+num(m.n)+' '+unit+
        '. '+(m.universe||'El denominador corresponde a las respuestas válidas.')+
        (m.hasFilter?' La pregunta era condicional y no se aplicó a todas las encuestas.':'')],
      ['Tratamiento estadístico',num(values.length)+' categorías publicables y '+
        num(sum)+' marcas en las frecuencias mostradas. '+
        (m.type==='multi'?'Admite respuestas múltiples; no se deben sumar sus porcentajes como si fueran excluyentes.':
        'Los porcentajes se conservan de la tabla agregada sin alterar sus denominadores.')],
      ['Privacidad y comparabilidad','Los grupos con menos de cinco registros no se presentan en la gráfica. '+
        (m.privacyNote||'No se muestran respuestas individuales ni identificadores.')+
        ' La encuesta no es una muestra probabilística representativa de todo Subachoque.'],
      ['Alcance metodológico',(m.coverageNote||m.focusNote||
        (m.coverage==='aproximada'?'Es una aproximación declarada y no una medición técnica.':
        'Se usan exclusivamente respuestas agregadas de KoBo.'))+
        ' Es una comparación entre categorías, no una serie temporal; no corresponde ajustar una regresión anual.']
    ]);
    $('k23-meta').innerHTML='<div><strong>KoBo · '+esc(code)+
      '</strong><span>Base '+num(m.n)+' · '+esc(data.corte)+'</span></div>';
  }
  function renderGaps(){
    const wrap=$('k23-gaps');
    if(!wrap)return;
    const unmeasured=(data.notMeasured||{})[state.dim]||[];
    if(!unmeasured.length){
      wrap.innerHTML='<p class="k23-covered-note">Esta dimensión reúne preguntas específicas de percepción ciudadana, distintas de los indicadores administrativos de Data Subachoque.</p>';
      return;
    }
    const grouped=new Map();
    for(const item of unmeasured){
      if(!grouped.has(item.area))grouped.set(item.area,[]);
      grouped.get(item.area).push(item);
    }
    const why={
      no_cubierto:'Sin pregunta equivalente en KoBo',
      muestra_insuficiente:'Respuestas insuficientes',
      requiere_validacion:'Excluido por sensibilidad',
      excluida_vivienda:'Fuera de alcance: vivienda'
    };
    wrap.innerHTML='<details class="k23-gaps-details"><summary><span>¿Qué subtemas no cubre KoBo en esta dimensión?</span>'+
      '<strong>'+unmeasured.length+' sin indicador publicable</strong></summary>'+
      '<p>Se conservan en el inventario territorial; no se les atribuyen respuestas o cifras que el formulario no recolectó.</p>'+
      [...grouped].map(([group,items])=>'<section class="k23-gap-group"><h4>'+esc(group)+'</h4><ul>'+
      items.map(item=>'<li><span>'+esc(item.code+' '+item.title)+'</span><small>'+esc(why[item.state]||'Pendiente de validación')+'</small></li>').join('')+
      '</ul></section>').join('')+'</details>';
  }

  function render(){
    if(!data)return;
    renderDims();renderAreas();renderTopics();renderMetric();renderGaps();
    root.dataset.koboReady='true';
  }
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn||!root.contains(btn))return;
    if(btn.hasAttribute('data-k23-dim'))return gotoDim(btn.dataset.k23Dim);
    if(btn.hasAttribute('data-k23-area'))return gotoArea(btn.dataset.k23Area);
    if(btn.hasAttribute('data-k23-topic'))return gotoTopic(btn.dataset.k23Topic);
    if(btn.hasAttribute('data-atlas-view')&&topic()){
      const next=Number(btn.dataset.atlasView);
      if(Number.isInteger(next)&&next>=0&&next<6){
        state.atlasView=next;setHash();renderMetric();
      }
      return;
    }
    if(btn.hasAttribute('data-atlas-open')){
      const image=$('k23-atlas-image'),dialog=$('k23-atlas-dialog');
      if(image?.src&&dialog?.showModal){
        $('k23-atlas-dialog-img').src=image.src;
        $('k23-atlas-dialog-img').alt=image.alt;
        const liveHeading=$('k23-atlas-dialog-source-heading');
        const sourceHeading=root.querySelector('#k23-chart .atlas-source-heading');
        if(liveHeading){liveHeading.innerHTML=sourceHeading?.innerHTML||'';liveHeading.hidden=!sourceHeading;}
        const hasRepair=Boolean(image.closest('.atlas-composition-image-frame'));
        const modalMask=$('k23-atlas-dialog-mask'),modalLegend=$('k23-atlas-dialog-legend');
        const content=$('k23-atlas-dialog-body');
        content.classList.toggle('atlas-dialog-has-repaired-legend',hasRepair);
        modalMask.hidden=!hasRepair;
        modalLegend.hidden=!hasRepair;
        modalLegend.innerHTML=hasRepair?
          (root.querySelector('#k23-chart .atlas-legible-legend')?.outerHTML||''):'';
        dialog.showModal();
      }
      return;
    }
    if(btn.hasAttribute('data-atlas-close')){
      $('k23-atlas-dialog')?.close();
      return;
    }
  });
  root.addEventListener('error',e=>{
    if(e.target?.id!=='k23-atlas-image')return;
    const figure=e.target.closest('.atlas-original-figure');
    if(figure)figure.innerHTML='<div class="atlas-image-error" role="alert">'+
      'No se pudo cargar el JPG original. Los datos y la navegación siguen disponibles.</div>';
  },true);
  root.addEventListener('input',e=>{
    if(e.target.id!=='k23-search')return;
    state.search=e.target.value;renderSearch();
  });
  root.addEventListener('change',e=>{
    if(e.target.id==='atlas-series'&&topic()?.atlas){
      const series=Number(e.target.value);
      if(Number.isInteger(series)&&series>=0&&series<topic().atlas[10].length){
        state.atlasSeries=series;setHash();renderAtlas(topic());
      }
      return;
    }
    if(e.target.id!=='k23-metric-select')return;
    const val=Number(e.target.value);
    if(!Number.isInteger(val)||val<0||val>=topic().metrics.length)return;
    state.metric=val;state.atlasView=0;setHash();renderMetric();
  });
  async function load(){
    const response=await fetch('data/caracterizacion-kobo-2026-agregados.gz.b64',{cache:'no-store'});
    if(!response.ok)throw Error('El archivo agregado de KoBo no está disponible.');
    if(typeof DecompressionStream==='undefined'||typeof atob==='undefined')throw Error('Este navegador no admite la descompresión de datos del visor.');
    const encoded=(await response.text()).replace(/\s+/g,'');
    const binary=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
    const decoded=new Response(new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip')));
    return decoded.json();
  }
  const optionalJSON=path=>fetch(path,{cache:'no-store'}).then(r=>{
    if(!r.ok)throw Error('No disponible: '+path);
    return r.json();
  }).catch(error=>{console.warn(error);return null;});
  const atlasRequest=optionalJSON('data/subachoque-atlas-41.json');
  const taxonomyRequest=optionalJSON('data/atlas-taxonomia-oficial.json');
  const imagesRequest=optionalJSON('data/atlas-original-manifest.json');
  load().then(async loaded=>{
    if(loaded.v!==2||loaded.nEncuestas!==324||loaded.dimensiones?.length!==4||loaded.dimensiones[3]?.id!=='percepcion')
      throw Error('La estructura de la caracterización no pasó las verificaciones.');
    const items=loaded.dimensiones.flatMap(d=>d.areas.flatMap(a=>a.temas));
    const metrics=items.flatMap(t=>t.metrics);
    if(items.length!==48||metrics.length!==49||(loaded.notMeasured?.social?.length+loaded.notMeasured?.economica?.length+loaded.notMeasured?.ambiental?.length)!==53||metrics.some(m=>!Number.isInteger(m.n)||m.n<15||!m.q||!m.title||!m.universe||!m.questionLabel))
      throw Error('Los indicadores agregados no pasaron las verificaciones de integridad.');
    const [atlas,taxonomy,images]=await Promise.all([atlasRequest,taxonomyRequest,imagesRequest]);
    atlasManifest=images?.questions&&Object.keys(images.questions).length===41?images:null;
    if(taxonomy){
      try{
        applyOfficialTaxonomy(loaded,taxonomy);
        if(atlas)integrateAtlas(loaded,atlas,taxonomy);
      }catch(error){
        console.error('Error al integrar el Atlas y la taxonomía:',error);
        // Preserve KoBo even if external mapping fails; do not leave empty UI.
        loaded=(await load());
        atlasManifest=null;
      }
    }
    data=loaded;syncHash();render();
  }).catch(err=>{
    $('k23-load').hidden=false;
    $('k23-load').textContent='No se pudieron cargar los resultados agregados: '+err.message;
  });
  window.TICaracterizacionKobo=Object.freeze({syncHash});
  window.addEventListener('hashchange',syncHash);
  window.addEventListener('popstate',syncHash);
})();
