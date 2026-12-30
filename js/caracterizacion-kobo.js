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
  const state={dim:'social',area:'1.1',topic:'atlas-G13',metric:0,search:'',atlasView:0,atlasSeries:0,chartStyle:'bars',topicPage:0};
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
    state.metric=0;state.search='';state.atlasView=0;state.atlasSeries=0;state.topicPage=0;state.topicFollowSelection=true;state.topicPage=0;state.topicFollowSelection=true;
    setHash();render();
  }
  function gotoArea(id){
    const a=dim()?.areas.find(v=>v.id===id);if(!a)return;
    state.area=id;state.topic=(a.temas.find(t=>t.atlas)||a.temas[0])?.id||'';state.metric=0;state.search='';state.atlasView=0;state.atlasSeries=0;
    setHash();render();
  }
  function gotoTopic(id){
    const t=topicFor(id);if(!t)return;
    state.dim=t.dimId;state.area=t.areaId;state.topic=id;state.metric=0;state.search='';state.atlasView=0;state.atlasSeries=0;state.topicFollowSelection=true;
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
  function topicLabel(t){
    const code=/^[0-9]+[.][0-9]+-[0-9]+$/.test(t.id)?t.id.replace(/-([0-9]+)$/,'.$1'):'';
    if(t.id==='atlas-G13')return 'Aseguramiento · G13';
    if(t.id==='1.1-1')return 'Aseguramiento · KoBo';
    return t.atlas?t.nombre:(code?code+' · ':'')+t.nombre;
  }
  function orderedTopics(){
    return area()?.temas.slice().sort((a,b)=>Number(Boolean(b.atlas))-Number(Boolean(a.atlas)))||[];
  }
  function topicPageSize(topics){
    const width=$('k23-topics')?.clientWidth||window.innerWidth||800;
    // Only show three if every complete label on that page fits comfortably.
    if(width<850)return 2;
    const firstThree=topics.slice(state.topicPage*3,state.topicPage*3+3);
    return firstThree.length===3&&firstThree.every(t=>topicLabel(t).length<=34)?3:2;
  }
  function renderTopics(){
    const topics=orderedTopics();
    const host=$('k23-topics');
    if(!topics.length){
      host.innerHTML='<span class="k23-no-topics">No hay indicadores publicados para esta área.</span>';
      $('k23-search').value=state.search;renderSearch();return;
    }
    // A page of at most three complete cards; long titles need two roomy cards.
    const short=topics.every(t=>topicLabel(t).length<=34);
    const perPage=host.clientWidth>=850&&short?3:2;
    const pages=Math.ceil(topics.length/perPage);
    const selected=topics.findIndex(t=>t.id===state.topic);
    if(!Number.isInteger(state.topicPage)||state.topicPage<0)state.topicPage=0;
    if(state.topicPage>=pages)state.topicPage=pages-1;
    if(selected>=0&&Math.floor(selected/perPage)!==state.topicPage&&state.topicFollowSelection){
      state.topicPage=Math.floor(selected/perPage);
    }
    const start=state.topicPage*perPage;
    const displayed=topics.slice(start,start+perPage);
    const arrow=(direction,disabled,label,shape)=>
      '<button type="button" class="k23-topic-arrow" data-k23-topic-step="'+direction+'" '+
      'aria-label="'+label+'" title="'+label+'"'+(disabled?' disabled':'')+'>'+
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'+
      '<path d="'+shape+'"/></svg></button>';
    host.innerHTML=arrow('-1',state.topicPage===0,'Categorías anteriores','m15 18-6-6 6-6')+
      '<div class="k23-topic-window" style="--k23-visible:'+perPage+'" aria-label="Categorías '+(start+1)+' a '+Math.min(start+perPage,topics.length)+' de '+topics.length+'">'+
      displayed.map(t=>'<button type="button" class="k23-topic'+(t.id===state.topic?' active':'')+
        '" aria-pressed="'+(t.id===state.topic)+'" data-k23-topic="'+esc(t.id)+'"><span>'+esc(topicLabel(t))+'</span></button>').join('')+
      '</div>'+arrow('1',state.topicPage>=pages-1,'Categorías siguientes','m9 18 6-6-6-6');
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

  // Shared chart engine for the Atlas and KoBo. SVG preserves every published
  // count and percentage while replacing the old horizontal graphics.
  function verticalDistribution(rows,unit,mode){
    const valid=rows.filter(row=>Number.isFinite(Number(row.count))&&Number(row.count)>=0);
    if(!valid.length)return '<div class="k23-no-published">No hay valores disponibles para este indicador.</div>';
    const count=valid.length;
    const useDots=mode==='line';
    const W=Math.max(1100,count*160+160),H=600;
    const left=100,right=45,top=88,bottom=125;
    const plotW=W-left-right,plotH=H-top-bottom;
    const max=Math.max(1,...valid.map(v=>Number(v.count)));
    const rough=max*1.18,order=Math.pow(10,Math.floor(Math.log10(rough))),stepSize=[1,1.25,1.5,2,2.5,5,10].map(v=>v*order).find(v=>v>=rough/4)||10*order;
    const ceiling=Math.max(4,Math.ceil(rough/(4*stepSize))*4*stepSize);
    const step=plotW/count;
    const barWidth=Math.min(154,step*.55);
    const grid=Array.from({length:5},(_,i)=>{
      const val=ceiling*i/4,y=top+plotH-(plotH*i/4);
      return '<line x1="'+left+'" x2="'+(W-right)+'" y1="'+y+'" y2="'+y+'" stroke="#dbe8e8" stroke-width="1"/>'+
        '<text x="'+(left-13)+'" y="'+(y+5)+'" text-anchor="end" font-size="15" fill="#647d84">'+
        esc(num(val))+'</text>';
    }).join('');
    const points=valid.map((row,i)=>[left+step*(i+.5),top+plotH-(Number(row.count)/ceiling)*plotH]);
    const trend=useDots&&count>1?'<polyline points="'+points.map(pair=>pair.map(v=>v.toFixed(2)).join(',')).join(' ')+'" fill="none" stroke="#0ea7b3" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>':'';
    const marks=valid.map((row,i)=>{
      const value=Number(row.count),x=left+step*(i+.5);
      const y=top+plotH-(value/ceiling)*plotH;
      const color=useDots?'#ffd044':'#147d83';
      const amount=num(value),percent=row.pct==null?'':pct(row.pct)+' %';
      const name=String(row.label||'').replaceAll('_',' ').trim();
      const words=name.split(/\s+/);
      const lines=[];let current='';
      words.forEach(word=>{if((current+' '+word).trim().length>16&&current){lines.push(current);current=word;}else current=(current+' '+word).trim();});
      if(current)lines.push(current);
      const labelLines=lines.slice(0,3).map((line,n)=>
        '<tspan x="'+x+'" dy="'+(n===0?0:18)+'">'+esc(line)+'</tspan>').join('');
      const shape=useDots?
        '<circle cx="'+x+'" cy="'+y+'" r="11" fill="#ffcc32" stroke="#06465a" stroke-width="3"/>':
        '<rect x="'+(x-barWidth/2)+'" y="'+y+'" width="'+barWidth+'" height="'+Math.max(0,top+plotH-y)+'" rx="7" fill="'+color+'"/>';
      const textY=Math.max(21,y-25);
      return '<g><title>'+esc(name+': '+amount+' '+unit+(percent?' ('+percent+')':''))+'</title>'+
        shape+
        '<text x="'+x+'" y="'+textY+'" text-anchor="middle" font-size="21" font-weight="800" fill="#143e43">'+esc(amount)+'</text>'+
        (percent?'<text x="'+x+'" y="'+(textY+20)+'" text-anchor="middle" font-size="13" fill="#466c70">'+esc(percent)+'</text>':'')+
        '<text x="'+x+'" y="'+(top+plotH+30)+'" text-anchor="middle" font-size="14" font-weight="650" fill="#254d51">'+labelLines+'</text></g>';
    }).join('');
    const axisY='<text x="18" y="'+(top+plotH/2)+'" transform="rotate(-90 18 '+(top+plotH/2)+')" text-anchor="middle" font-size="15" font-weight="750" fill="#426a70">'+esc(unit)+'</text>';
    const axisX='<text x="'+(left+plotW/2)+'" y="'+(H-12)+'" text-anchor="middle" font-size="16" font-weight="750" fill="#426a70">Respuesta</text>';
    return '<div class="k23-modern-chart '+(useDots?'k23-modern-dots':'k23-modern-columns')+'">'+
      '<div class="k23-modern-chart-scroll"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+
      esc('Distribución por respuesta en '+unit)+
      '" xmlns="http://www.w3.org/2000/svg" style="min-width:'+W+'px">'+
      grid+axisY+axisX+trend+marks+'</svg></div></div>';
  }
  function renderAtlas(t){
    const q=t.atlas,id=q[0],series=q[10]||[];
    state.atlasSeries=Math.max(0,Math.min(state.atlasSeries,series.length-1));
    const [seriesName,items]=series[state.atlasSeries]||['Respuestas',[]];
    const valid=items.filter(row=>Number.isFinite(Number(row[1]))&&Number(row[1])>=0)
      .map(row=>({label:String(row[0]||'Sin especificar'),count:Number(row[1]),pct:row[2]==null?null:Number(row[2])}));
    const sorted=valid.slice().sort((x,y)=>y.count-x.count);
    const major=sorted[0],second=sorted[1],scope=atlasScope(q),eligible=Number(q[5])||0;
    const estimated=Number(q[7])||0,rawOriginal=Number(q[6])||0;
    const seriesLabel=String(seriesName||'Respuestas').replaceAll('_',' ');
    $('k23-chart').className='k23-chart atlas-chart k23-modern-card';
    $('k23-topic-breadcrumb').textContent=dim().nombre+' › '+area().nombre+' › '+id;
    showSummary(id,q[1],seriesLabel,scope.caption+' · '+scope.detail);
    const selector=$('k23-metric-selector');
    selector.hidden=series.length<=1;
    selector.innerHTML=series.length>1?
      '<div class="atlas-secondary-selector"><label for="atlas-series">Serie del indicador</label>'+
      '<select id="atlas-series" aria-label="Seleccionar la serie representada">'+
      series.map((entry,n)=>'<option value="'+n+'"'+(state.atlasSeries===n?' selected':'')+'>'+
      esc(String(entry[0]).replaceAll('_',' '))+'</option>').join('')+'</select></div>':'';
    $('k23-chart').innerHTML=verticalDistribution(valid,scope.shortUnit,state.chartStyle);
    $('k23-source-foot').textContent='Fuente: Atlas estadístico integral de Subachoque · '+id;
    displayFacts([
      {icon:'bars',label:'Respuesta principal',value:major?pct(major.pct??(eligible?major.count/eligible*100:0))+' %':'Sin datos',
        note:major?major.label:''},
      {icon:'users',label:'Personas o unidades registradas',value:major?num(major.count):'—',
        note:major?major.label:''},
      {icon:'file',label:'Base del indicador',value:num(eligible)+' '+scope.shortUnit,note:''}
    ]);
    displayMetadata([
      ['Indicador',q[1]],['Código',id],['Dimensión',dim().nombre],
      ['Área',area().nombre],['Serie',seriesLabel],['Base',num(eligible)+' '+scope.shortUnit],
      ['Universo',scope.caption],['Fuente','Atlas estadístico integral de Subachoque'],
      ...(estimated?[['Condición del dato',num(rawOriginal)+' registros originales; '+num(estimated)+' estimaciones']]:[])
    ]);
    $('k23-insight').innerHTML=major?
      '<p>La respuesta predominante es <strong>'+esc(major.label)+'</strong>, con <strong>'+num(major.count)+
      '</strong> '+esc(scope.shortUnit)+(major.pct!=null?' ('+pct(major.pct)+' %).':'.')+'</p>':
      '<p>No hay respuestas cuantificadas en esta serie.</p>';
    displayTechnical(second?[
      ['Distribución','La siguiente categoría es '+second.label+', con '+num(second.count)+
      ' '+scope.shortUnit+(second.pct!=null?' ('+pct(second.pct)+' %).':'.')]
    ]:[]);
    $('k23-meta').textContent=id+' · '+num(eligible)+' '+scope.shortUnit;
  }
  function renderKoboBars(values,m){
    if(!values.length)return '<div class="k23-no-published" role="status">No hay categorías publicables para este indicador.</div>';
    const rows=values.map(v=>({label:v.label,count:v.count,pct:v.pct}))
      .sort((x,y)=>Number(y.count)-Number(x.count));
    return verticalDistribution(rows,m.unit||'respuestas',state.chartStyle);
  }
  function updateChartButtons(){
    root.querySelectorAll('[data-k23-chart-style]').forEach(btn=>{
      const selected=btn.dataset.k23ChartStyle===state.chartStyle;
      btn.setAttribute('aria-pressed',String(selected));
      btn.classList.toggle('active',selected);
    });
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
      displayTechnical([]);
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
      'Pregunta '+code+' · '+data.corte+'.';
    displayFacts([
      {icon:'bars',label:'Respuesta principal',value:largest?
        pct(largest.pct)+' %':'Sin cifra',note:largest?largest.label:''},
      {icon:'users',label:'Respuestas de la categoría principal',value:largest?num(largest.count):'—',note:largest?largest.label:''},
      {icon:'file',label:'Base válida',value:num(m.n)+' '+unit,note:m.universe||''}
    ]);
    displayMetadata([
      ['Nombre del indicador',t.nombre],['Código de pregunta',code],
      ['Pregunta original',m.questionLabel||m.title],
      ['Dimensión',dim().nombre],['Área',area().nombre],
      ['Unidad de medida',unit],['Base válida',num(m.n)],
      ['Universo de la pregunta',m.universe||'No detallado'],
      ['Tipo de respuesta',m.type==='multi'?'Selección múltiple':'Según el formulario original'],
      ...(m.coverage==='aproximada'?[['Tipo de dato','Aproximación declarada']]:[]),
      ['Corte de la información',data.corte],
      ['Fuente','Encuesta municipal de caracterización KoBo']
    ]);
    const highlighted=values.find(v=>v.label===m.focusCategory)||largest;
    $('k23-insight').innerHTML=highlighted?
      '<p>La respuesta <strong>'+esc(highlighted.label)+'</strong> registra <strong>'+
      num(highlighted.count)+'</strong> '+esc(unit)+' ('+pct(highlighted.pct)+' %).</p>':
      '<p>No hay categorías suficientes para comparar.</p>';
    displayTechnical(runner?[
      ['Comparación','La siguiente respuesta es '+runner.label+', con '+
        num(runner.count)+' '+unit+' ('+pct(runner.pct)+' %).']
    ]:[]);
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
    state.topicFollowSelection=true;
    renderDims();renderAreas();renderTopics();renderMetric();renderGaps();
    updateChartButtons();
    root.dataset.koboReady='true';
  }
  let topicResizeTimer;
  window.addEventListener('resize',()=>{
    if(!data)return;
    window.clearTimeout(topicResizeTimer);
    topicResizeTimer=window.setTimeout(()=>{
      state.topicFollowSelection=true;renderTopics();
    },130);
  });
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn||!root.contains(btn))return;
    if(btn.hasAttribute('data-k23-chart-style')) {
      const next=btn.dataset.k23ChartStyle;
      if(next==='bars'||next==='line'){state.chartStyle=next;renderMetric();updateChartButtons();}
      return;
    }
    if(btn.id==='k23-download'){
      const current=topic();if(!current)return;
      const oldTitle=document.title;
      document.title='Territorio Inteligente - Caracterización - '+String(current.atlas?.[0]||current.id||'indicador');
      document.documentElement.classList.add('k23-print-ficha');
      window.print();
      window.setTimeout(()=>{document.documentElement.classList.remove('k23-print-ficha');document.title=oldTitle;},1500);
      return;
    }
    if(btn.hasAttribute('data-k23-topic-step')){
      const direction=Number(btn.dataset.k23TopicStep);
      if(direction===-1||direction===1){
        state.topicFollowSelection=false;
        state.topicPage+=direction;
        renderTopics();
      }
      return;
    }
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
