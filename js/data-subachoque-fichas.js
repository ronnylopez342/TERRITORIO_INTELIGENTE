/* Data Subachoque 2.2 — imported municipal indicator sheets.
 * Replaces the previous 2.2-only navigation without touching 2.3.
 * Source of truth: nine user-supplied Excel workbooks, parsed server-side into
 * data/fichas-2026-consolidadas.json with literal values and cell provenance.
 * Blank series are NOT public metrics; missing topics remain visibly disabled.
 */
(()=>{
 'use strict';
 const root=document.getElementById('data-subachoque');
 if(!root)return;
 const by=id=>root.querySelector('#'+id);
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','"':'&#39;'}[c]));
 const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const slug=x=>norm(x).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,58);
 const number=(x,max=2)=>new Intl.NumberFormat('es-CO',{maximumFractionDigits:max}).format(x);
 const nice=s=>String(s||'').trim().replace(/\s+/g,' ');
 const stripCode=s=>nice(s).replace(/^\d+(?:\.\d+){1,3}\s*[.:–\-]*\s*/,'');
 const trace=r=>r.sourceFile+' · Hoja '+r.sourceSheet;
 const dimLabels={social:'Dimensión Social',economica:'Dimensión Económica',ambiental:'Dimensión Ambiental y Territorial',institucional:'Dimensión Institucional'};
 const icons={social:'♧',economica:'▰',ambiental:'♧',institucional:'▤'};
 const state={dim:'institucional',area:null,topic:null,indicator:null,series:0,chartMode:'temporal',chartZoom:1,search:'',relatedPage:0,relatedExpanded:false,topicPage:0};
 let catalog=null, dataset=null,lookup=new Map(),catalogIndex=[];
 const dimensions=()=>catalog?.dimensiones||[];
 const dim=()=>dimensions().find(d=>d.id===state.dim)||dimensions()[0];
 const area=()=>dim()?.areas.find(a=>a.id===state.area)||dim()?.areas.find(a=>a.available)||dim()?.areas[0];
 const topic=()=>area()?.topics.find(t=>t.id===state.topic)||area()?.topics.find(t=>t.available)||area()?.topics[0];
 const indicators=t=>(t?.fichas||[]).map(id=>lookup.get(id)).filter(Boolean);
 const active=()=>state.indicator?lookup.get(state.indicator)||null:null;
 const selectedClass=(isSelected)=>isSelected?' active':'';
 const hasData=r=>r&&r.available&&((r.series||[]).some(s=>s.points?.length)||r.categories?.length);
 const liveCode=raw=>{
  const s=nice(raw);
  if(!s)return 'No consignado en el Excel';
  if(/lo asignamos|pendiente|por confirmar|por definir|no aplica/i.test(s))return 'Pendiente según el Excel';
  if(/^\d+$/.test(s))return s+' (sin validar)';
  return s;
 };
 const validLink=raw=>{
  const m=String(raw||'').match(/https?:\/\/[^\s<>";]+/i);
  if(!m)return '';
  try{const u=new URL(m[0]);return u.protocol==='https:'&&!/uniandes-my[.]sharepoint[.]com/i.test(u.hostname)?u.href:'';}catch{return '';}
 };
 const startsWithCode=(value,prefix)=>String(value||'').startsWith(prefix+'.');
 const inferArea=(r,d)=>{
  const x=norm([r.name,r.areaLabel,r.topicLabel].join(' '));
  const key=d.id;
  if(key==='social'){
   if(/cultur|museo|biblioteca|artist/.test(x))return d.areas.find(a=>a.code==='1.4');
   if(/deport|recreaci|escuela de formaci[oó]n/.test(x))return d.areas.find(a=>a.code==='1.5');
   if(/educaci|estudiante|colegio/.test(x))return d.areas.find(a=>a.code==='1.2');
   if(/mujer|violencia|vulnerab|pobreza/.test(x))return d.areas.find(a=>a.code==='1.3');
   return d.areas.find(a=>a.code==='1.1');
  }
  if(key==='ambiental')return d.areas.find(a=>a.code==='3.2')||d.areas[0];
  if(key==='economica')return d.areas.find(a=>a.code==='2.6')||d.areas[0];
  return d.areas.find(a=>a.code==='4.1')||d.areas[0];
 };
 function normalizeSourceRecord(r){
  // Nothing is interpolated as trusted HTML. No fabricated codes or goals.
  return {...r,available:hasData(r)};
 }
 function merge(source,original){
  const data=structuredClone(original);
  // Se conserva íntegro el catálogo de cuatro dimensiones, áreas y categorías.
  // Solo las fichas publicadas pertenecen a Hacienda; las demás categorías
  // permanecen visibles sin datos, sin alterar su navegación ni su diseño.
  const unique=new Set();
  lookup=new Map();
  for(const raw of source.records){
   if(unique.has(raw.id))throw Error('Identificador duplicado '+raw.id);
   unique.add(raw.id);
   const r=normalizeSourceRecord(raw);lookup.set(r.id,r);
   const d=data.dimensiones.find(v=>v.id===r.dim);
   if(!d)throw Error('Dimensión no reconocida: '+r.dim);
   const rawArea=(r.areaCode||'').match(/^[1-4]\.\d+/)?.[0]||'';
   let a=d.areas.find(x=>x.code===rawArea);
   if(!a&&r.areaLabel)a=d.areas.find(x=>norm(x.title)===norm(stripCode(r.areaLabel)));
   if(!a&&rawArea){
    a={id:'nueva-area-'+slug(rawArea+'-'+r.areaLabel),code:rawArea,
      title:stripCode(r.areaLabel)||'Área incorporada de las fichas',topics:[],new:true};
    d.areas.push(a);
   }
   if(!a)a=inferArea(r,d);
   if(!a)throw Error('No se pudo clasificar: '+r.name);
   let topicCode=r.topicCode||'';
   if(topicCode&&!(topicCode.startsWith(a.code+'.')))topicCode='';
   let t=topicCode?a.topics.find(x=>x.documentCode===topicCode):null;
   if(!t&&r.topicLabel){
    const label=stripCode(r.topicLabel).split(/[;/]/)[0].trim();
    if(label)t=a.topics.find(x=>norm(x.title)===norm(label));
   }
   if(!t&&topicCode){
    const label=stripCode(r.topicLabel).split(/[;/]/)[0].trim();
    t={id:'nuevo-tema-'+slug(a.id+'-'+topicCode),documentCode:topicCode,
      title:label||r.name,new:true};
    a.topics.push(t);
   }
   if(!t){
    const label=stripCode(r.topicLabel).split(/[;/]/)[0].trim();
    const title=label&&label.length>3?label:r.name;
    t=a.topics.find(x=>norm(x.title)===norm(title));
    if(!t){
     t={id:'nuevo-tema-'+slug(a.id+'-'+title),documentCode:'',title,new:true};
     a.topics.push(t);
    }
   }
   if(!t.fichas)t.fichas=[];
   if(!t.fichas.includes(r.id))t.fichas.push(r.id);
   r.nav={dimension:d.id,area:a.id,topic:t.id};
  }
  for(const d of data.dimensiones){
   for(const a of d.areas){
    for(const t of a.topics){
     t.fichas=t.fichas||[];
     t.available=t.fichas.some(id=>lookup.get(id)?.available);
     t.loaded=t.fichas.length;
     t.published=t.fichas.filter(id=>lookup.get(id)?.available).length;
    }
    a.available=a.topics.some(t=>t.available);
    a.published=a.topics.reduce((n,t)=>n+t.published,0);
   }
   d.available=d.areas.some(a=>a.available);
  }
  catalogIndex=data.dimensiones.flatMap(d=>d.areas.flatMap(a=>a.topics.flatMap(t=>indicators(t).map(r=>({d,a,t,r})))));
  return data;
 }
 function availableTopic(a){return a?.topics.find(t=>t.available)||null;}
 function resolve(did,aid,tid,rid){
  const d=dimensions().find(v=>v.id===did)||dimensions().find(v=>v.available)||dimensions()[0];
  const a=d.areas.find(v=>v.id===aid||v.code===aid)||d.areas.find(v=>v.available)||d.areas[0];
  const t=a.topics.find(v=>v.id===tid||v.documentCode===tid)||availableTopic(a)||a.topics[0];
  // La ficha se abre solo con selección explícita o enlace que incluya ?ficha=.
  const sameArea=state.dim===d.id&&state.area===a.id;
  const r=indicators(t).find(v=>v.id===rid&&v.available)||null;
  if(state.indicator!==r?.id)state.chartZoom=1;
  state.dim=d.id;state.area=a.id;state.topic=t.id;state.indicator=r?.id||null;
  // Agrupar categorías en páginas de tres y mantener visible la selección.
  const topicIndex=a.topics.findIndex(item=>item.id===t.id);
  const topicPages=Math.max(1,Math.ceil(a.topics.length/3));
  if(!sameArea || state.topicPage>=topicPages || topicIndex<state.topicPage*3 || topicIndex>=state.topicPage*3+3){
   state.topicPage=Math.floor(Math.max(0,topicIndex)/3);
  }
  state.series=0;state.chartMode='temporal';
  // Conservar la página si se consulta otra ficha del mismo carrusel.
  if(!sameArea||!r){state.relatedPage=0;state.relatedExpanded=false;}
  if(r&&!state.relatedExpanded){
   const rows=a.topics.flatMap(item=>indicators(item)).filter(item=>item.available);
   const index=rows.findIndex(item=>item.id===r.id);
   const first=state.relatedPage*3;
   if(index>=0&&(index<first||index>=first+3))state.relatedPage=Math.floor(index/3);
  }
 }
 function readHash(){
  if(!catalog)return;
  const [route,query='']=location.hash.slice(1).split('?');
  if(route!=='data')return;
  const p=new URLSearchParams(query);
  if(p.get('seccion')!=='data-subachoque')return;
  resolve(p.get('dimension')||'institucional',p.get('area'),p.get('tema'),p.get('ficha'));
  render();
 }
 function updateHash(){
  const p=new URLSearchParams(location.hash.split('?')[1]||'');
  for(const key of ['nivel','indicador','grafica','sub','vista'])p.delete(key);
  p.set('seccion','data-subachoque');p.set('dimension',state.dim);
  p.set('area',state.area);p.set('tema',state.topic);
  if(state.indicator)p.set('ficha',state.indicator);
  else p.delete('ficha');
  history.pushState({section:'data-subachoque'},'','#data?'+p.toString());
 }
 function change(did,aid,tid,rid){
  resolve(did,aid,tid,rid);state.search='';updateHash();render();
 }
 function renderDimensions(){
  by('ds4-dimension-breadcrumb').textContent=dim().titulo;
  by('ds4-dims').innerHTML=dimensions().map(d=>
   '<button type="button" class="k23-dim'+selectedClass(d.id===state.dim)+'" data-ds5-dim="'+esc(d.id)+'" aria-pressed="'+(d.id===state.dim)+'">'+
   '<span class="k23-dim-index">0'+(dimensions().indexOf(d)+1)+'</span><span class="k23-dim-copy"><strong>'+
   esc(d.titulo)+'</strong><small>'+esc(d.subtitulo||'')+'</small></span>'+
   '<span class="k23-dim-arrow" aria-hidden="true">↗</span></button>'
  ).join('');
 }
 function renderFilters(){
  by('ds4-areas').innerHTML=dim().areas.map(a=>
   '<button type="button" class="k23-area'+selectedClass(a.id===state.area)+
   '" data-ds5-area="'+esc(a.id)+'" aria-pressed="'+(a.id===state.area)+'">'+
   esc(a.title)+'</button>').join('');
  const topics=area().topics;
  const pages=Math.max(1,Math.ceil(topics.length/3));
  state.topicPage=Math.max(0,Math.min(state.topicPage,pages-1));
  const start=state.topicPage*3;
  const displayed=topics.slice(start,start+3);
  by('ds4-topics').innerHTML=
   '<button type="button" class="ds5-topic-arrow" data-ds5-topic-page="-1" aria-label="Ver tres categorías anteriores" title="Categorías anteriores"'+(state.topicPage===0?' disabled':'')+'>'+
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>'+
   '<div class="ds5-topic-window" aria-label="Categorías '+(start+1)+' a '+(start+displayed.length)+' de '+topics.length+'">'+displayed.map(t=>
    '<button type="button" class="k23-topic'+selectedClass(t.id===state.topic)+
    '" data-ds5-topic="'+esc(t.id)+'" aria-pressed="'+(t.id===state.topic)+'">'+
    '<span>'+esc((t.documentCode?t.documentCode+' ':'')+t.title)+'</span></button>'
   ).join('')+'</div>'+
   '<button type="button" class="ds5-topic-arrow" data-ds5-topic-page="1" aria-label="Ver tres categorías siguientes" title="Categorías siguientes"'+(state.topicPage===pages-1?' disabled':'')+'>'+
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>';
  by('ds4-topic-breadcrumb').textContent=dim().titulo+' › '+area().title+' › '+topic().title;
 }
 function renderSearch(){
  const slot=by('ds5-results');slot.innerHTML='';
  if(!state.search.trim()){slot.hidden=true;return;}
  const q=norm(state.search);const seen=new Set();
  // Un código exacto se resuelve a una sola ficha antes de la búsqueda
  // textual para evitar coincidencias accidentales entre códigos parecidos.
  const exact=catalogIndex.filter(({r})=>r.available&&(norm(r.graphCode)===q||norm(r.shortCode)===q||norm(r.catalogCode)===q));
  const matches=exact.length?exact:catalogIndex.filter(({d,a,t,r})=>
    r.available&&norm(r.graphCode+' '+r.shortCode+' '+r.catalogCode+' '+r.name+' '+r.meta?.code+' '+t.title+' '+a.title+' '+d.titulo).includes(q));
  const results=matches.filter(({r})=>{if(seen.has(r.id))return false;seen.add(r.id);return true;}).slice(0,35);
  slot.hidden=false;
  slot.innerHTML=results.length?results.map(({d,a,t,r})=>
    '<button type="button" class="ds5-search-result" data-ds5-search="'+esc(r.id)+'">'+
    '<strong>'+esc(r.name)+'</strong><small class="ds5-search-code">'+esc(r.graphCode)+'</small><small>'+esc(d.titulo+' · '+a.title+' · '+t.title)+'</small></button>'
  ).join(''):'<p class="ds5-empty-search">No encontramos indicadores con datos para esa búsqueda.</p>';
 }
 function availableSeries(r){
  return (r?.series||[]).filter(s=>s.points&&s.points.length>0);
 }
 function chartSeries(r){
  const ser=availableSeries(r);
  return ser[Math.max(0,Math.min(state.series,ser.length-1))]||null;
 }
 function normalizedPoints(r,s){
  if(!s)return [];
  const raw=s.points.filter(p=>Number.isFinite(+p[0])&&Number.isFinite(+p[1])).map(p=>({year:+p[0],raw:+p[1]}))
    .sort((a,b)=>a.year-b.year);
  const unit=norm(r?.meta?.unit);
  const million=unit.includes('millon')&&raw.some(p=>Math.abs(p.raw)>=1e8);
  const percent=(unit.includes('porcentaje')||unit.includes('%'))&&raw.length>0&&raw.every(p=>Math.abs(p.raw)<=2);
  return raw.map(p=>({...p,value:p.raw*(million?1e-6:percent?100:1)}));
 }
 function unitInfo(r,s){
  const raw=(s?.points||[]).map(p=>+p[1]).filter(Number.isFinite);
  const meta=norm(r?.meta?.unit);
  const million=meta.includes('millon')&&raw.some(n=>Math.abs(n)>=1e8);
  const percent=(meta.includes('porcentaje')||meta.includes('%'))&&raw.length&&raw.every(n=>Math.abs(n)<=2);
  const score=r?.graphCode==='GRA-IN-002'||/^POL\d{2}$/.test(r?.shortCode||'')||/escala (?:de )?0 a 100\b/.test(norm(r?.meta?.definition));
  const percentUnit=/^(?:porcentaje\s*\(?%?\)?|%)$/.test(meta);
  return {million,percent,score,unit:million?'millones de pesos':score?'puntos':percentUnit?'%':r?.meta?.unit||'valor reportado',
    note:million?'Valores de origen expresados en pesos colombianos; visualización convertida a millones (÷ 1.000.000).':
     percent?'Fracciones originales transformadas a porcentajes (× 100) para visualización.':''};
 }
 const valueText=(n,info)=>{
  if(n===null||n===undefined||!Number.isFinite(n))return 'Sin dato';
  const decimals=info?.unit==='%'?2:Math.abs(n)<10?2:1;
  const a=number(n,decimals);
  return a+(info?.unit==='%'?' %':info?.million?' millones':info?.unit&&norm(info.unit)!=='numero'&&norm(info.unit)!=='número'?' '+info.unit:'');
 };
 function mainMeasure(r){
  const ser=availableSeries(r);
  return ser.slice().sort((a,b)=>b.points.length-a.points.length)[0]||null;
 }
 function pointsFor(r){return normalizedPoints(r,chartSeries(r)||mainMeasure(r));}
 function metrics(r){
  const p=pointsFor(r),info=unitInfo(r,chartSeries(r)||mainMeasure(r));
  const latest=p.at(-1)||null,previous=p.at(-2)||null;
  const max=p.length?p.reduce((a,b)=>b.value>a.value?b:a):null;
  const missingYears=p.length>1?Math.max(0,p.at(-1).year-p[0].year+1-p.length):0;
  return {p,info,latest,previous,max,missingYears};
 }
 function changeText(delta,info){
  return (delta>0?'+':'')+(info.unit==='%'?number(delta,2)+' p. p.':valueText(delta,info));
 }
 function indicatorDescription(r,mode='full'){
  // Tarjeta: entrada corta. Ficha y PDF: explicación íntegra y contextual.
  // No se modifica la definición oficial conservada en la ficha técnica.
  return window.TIDataDescriptions?.describe(r,mode)||
   nice(r.meta?.definition)||'La ficha municipal no registra una definición.';
 }
 function renderIndicatorIntroduction(r){
  const holder=by('ds5-subtitle');
  holder.replaceChildren();
  const segments=indicatorDescription(r,'full').split(/\n\s*\n/).filter(Boolean);
  for(const segment of segments){
   const p=document.createElement('p');
   p.className='ds5-explanation-paragraph';
   const match=segment.match(/^(Qué mide|Cómo se obtiene|Cómo leerlo):\s*/i);
   if(match){
    const label=document.createElement('strong');
    label.className='ds5-explanation-label';
    label.textContent=match[1]+': ';
    p.append(label,document.createTextNode(segment.slice(match[0].length)));
   }else p.textContent=segment;
   holder.appendChild(p);
  }
 }
 function keyFacts(r){
  const {info,latest,previous}=metrics(r);
  const reportedUpdate=nice(r.meta?.updated);
  const updated=reportedUpdate.match(/^\d{4}\b/)?.[0]||reportedUpdate;
  const sourceNote=updated?'Fecha de actualización consignada en la ficha: '+updated+'.':
    'La ficha original no indica una fecha de actualización.';
  if(latest){
   const difference=previous?latest.value-previous.value:null;
   return [
    {label:'Último valor ('+latest.year+')',value:valueText(latest.value,info),icon:'bars',
     note:'Última observación de la serie publicada; año '+latest.year+'.'},
    previous?
     {label:'Variación '+previous.year+' → '+latest.year,value:changeText(difference,info),icon:'trend',
      note:'Diferencia entre '+valueText(previous.value,info)+' en '+previous.year+
       ' y '+valueText(latest.value,info)+' en '+latest.year+'.'}:
     {label:'Comparación temporal',value:'Sin año comparable',icon:'trend',
      note:'La serie sólo registra un periodo: no es posible calcular una variación anual.'},
    {label:'Actualización',value:updated?'Ficha actualizada en '+updated+'.':'Fecha no indicada',icon:'calendar',
     note:sourceNote}
   ];
  }
  // Una categoría no representa necesariamente un año. Nunca se interpreta
  // el último par de grupos diferentes como una variación cronológica.
  const {rows,info:categoryInfo}=categoryData(r);
  const observed=rows[0];
  return [
   {label:'Valor desagregado',value:observed?valueText(observed.value,categoryInfo):'Sin dato',
    icon:'bars',note:observed?'Categoría de referencia: '+observed.name+'.':'Sin dato numérico publicable.'},
   {label:'Comparación temporal',value:'No disponible',icon:'trend',
    note:'Las categorías de esta ficha no conforman una serie anual homogénea.'},
   {label:'Actualización',value:updated?'Ficha actualizada en '+updated+'.':'Fecha no indicada',
    icon:'calendar',note:sourceNote}
  ];
 }
 const KPI_ICONS={
  bars:'<rect x="3" y="13" width="4" height="8" rx="1"/><rect x="10" y="8" width="4" height="13" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/>',
  trend:'<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/><path d="M8 15l3 3 5-5"/>'
 };
 function kpis(r){
  return keyFacts(r).map(k=>'<div class="ds5-kpi" title="'+esc(k.note||'')+'">'+
   '<span class="ds5-kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"'+
   ' stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+KPI_ICONS[k.icon]+'</svg></span>'+
   '<div class="ds5-kpi-copy"><p>'+esc(k.label)+'</p><strong>'+esc(k.value)+'</strong>'+
   (k.note?'<small class="ds5-kpi-note">'+esc(k.note)+'</small>':'')+
   '</div></div>').join('');
 }
 // Chart: SVG with independent plot/legend zones; no overlapping labels.
 // Layout uses the LIVE size of its parent card. W/H are SVG viewBox units
 // matching the onscreen CSS pixels; no artificial empty area or stretched text.
 function lineChart(r,width=850,height=525){
  const series=chartSeries(r)||mainMeasure(r),p=normalizedPoints(r,series),inf=unitInfo(r,series);
  if(!p.length)return '<p class="ds5-missing">No hay puntos publicables para la serie.</p>';
  const W=Math.max(120,Math.round(width)),H=Math.max(160,Math.round(height));
  const narrow=W<530,small=W<720;
  const ft=narrow?10:small?11:12;
  const yearFont=narrow?12:small?13:14;
  // Etiquetas monetarias completas: tamaño adaptado a la longitud real.
  const valueFont=narrow?11:small?12:13;
  const isPercent=inf.unit==='%';
  const isCurrency=!isPercent && /(?:pesos|cop)/i.test(inf.unit||'');
  const values=p.map(q=>q.value);
  const initialAxis=TIData.zeroBasedAxis(values,inf.score||isPercent?100:0);
  // Las gráficas monetarias en miles de millones muestran subdivisiones
  // de 5.000.000.000 COP; las demás conservan su escala automática.
  const currencyAxis=!isPercent && /(?:pesos|cop)/i.test(inf.unit||'') &&
    Math.max(...values)>=10000000000 && values.every(v=>v>=0);
  const axisMax=currencyAxis?Math.ceil(Math.max(...values)/5000000000)*5000000000:initialAxis.max;
  const ticks=currencyAxis?Array.from({length:Math.round(axisMax/5000000000)+1},(_,i)=>i*5000000000):initialAxis.ticks;
  const ymin=currencyAxis?0:initialAxis.min,ymax=axisMax;
  const tickStep=ticks[1]-ticks[0];
  const axisDecimals=tickStep<1?Math.min(8,Math.ceil(-Math.log10(tickStep))+1):2;
  const fullNumber=v=>new Intl.NumberFormat('es-CO',{useGrouping:true,maximumFractionDigits:10}).format(v);
  const graphNumber=v=>(isCurrency?'$ ':'')+fullNumber(v)+(isPercent?' %':'');
  const axisText=v=>graphNumber(v);
  const minX=Math.min(...p.map(q=>q.year)),maxX=Math.max(...p.map(q=>q.year));
  const yStrings=ticks.map(axisText);
  const estimated=Math.max(...yStrings.map(x=>x.length))*ft*.59;
  const left=Math.max(140,estimated+54);
  const right=narrow?19:29,top=narrow?46:58,bottom=narrow?55:67;
  const usableW=W-left-right,usableH=H-top-bottom;
  const sx=x=>minX===maxX?left+usableW/2:left+(x-minX)/(maxX-minX)*usableW;
  const sy=y=>H-bottom-(y-ymin)/(ymax-ymin)*usableH;
  const grid=ticks.map((v,i)=>'<g>'+
    '<line x1="'+left.toFixed(1)+'" y1="'+sy(v).toFixed(1)+'" x2="'+(W-right)+'" y2="'+sy(v).toFixed(1)+
      '" stroke="#477b8d" stroke-width="'+(v===0?2:1)+'" opacity=".65"/>'+
    '<text class="ds5-graph-tick" x="'+(left-13).toFixed(1)+'" y="'+(sy(v)+ft*.36).toFixed(1)+
      '" text-anchor="end" fill="#d1e9f1" font-size="'+ft+'" font-weight="650">'+esc(yStrings[i])+'</text></g>').join('');
  const barWidth=Math.max(18,Math.min(88,usableW/(Math.max(2,p.length)*1.65)));
  const bars=p.map(q=>q.value===0?
   '<circle cx="'+sx(q.year).toFixed(1)+'" cy="'+sy(0).toFixed(1)+'" r="4" fill="#38c7d7"><title>'+
   esc(q.year+': '+valueText(q.value,inf))+'</title></circle>':'<rect x="'+(sx(q.year)-barWidth/2).toFixed(1)+'" y="'+Math.min(sy(q.value),sy(0)).toFixed(1)+
    '" width="'+barWidth.toFixed(1)+'" height="'+Math.abs(sy(0)-sy(q.value)).toFixed(1)+
    '" rx="5" fill="#38c7d7" opacity=".9"><title>'+esc(q.year+': '+valueText(q.value,inf))+'</title></rect>').join('');
  const path=p.map((q,i)=>(i?'L':'M')+sx(q.year).toFixed(1)+' '+sy(q.value).toFixed(1)).join(' ');
  const dataMarks=p.length>1?
   '<path d="'+path+'" fill="none" stroke="#36d8e8" stroke-width="'+(narrow?3:3.8)+'" stroke-linecap="round" stroke-linejoin="round"/>'+
   p.map(q=>'<circle cx="'+sx(q.year).toFixed(1)+'" cy="'+sy(q.value).toFixed(1)+'" r="'+(narrow?5:7)+
    '" fill="#ffce31" stroke="#063648" stroke-width="2"><title>'+esc(q.year+': '+valueText(q.value,inf))+'</title></circle>').join(''):bars;
  // Render every point and year in accessible text, but only paint labels when
  // there is room for their actual text. Prioritize the first and last year.
  const maxYearLabels=Math.max(2,Math.floor(usableW/(narrow?55:68)));
  const step=p.length<=maxYearLabels?1:Math.ceil((p.length-1)/(maxYearLabels-1));
  const years=p.filter((q,i)=>i===0||i===p.length-1||i%step===0).map(q=>
   '<text class="ds5-graph-year" x="'+sx(q.year).toFixed(1)+'" y="'+(H-bottom+yearFont+17).toFixed(1)+
   '" text-anchor="middle" font-size="'+yearFont+'" font-weight="750" fill="#eefaff">'+q.year+'</text>').join('');
  const boxes=[];const labels=[];
  // Label the observed values visibly, not with the tiny original 13px.
  const items=p.map((q,i)=>({q,i,priority:i===p.length-1?3:i===0?2:1})).sort((a,b)=>b.priority-a.priority||a.i-b.i);
  for(const {q,i} of items){
   // Ningún valor se abrevia: ni 'M' ni 'mil M'.
   const text=graphNumber(q.value);
   const estimatedWidth=text.length*valueFont*.59+10;
   const px=sx(q.year),py=sy(q.value);
   const cx=Math.max(left+estimatedWidth/2+5,Math.min(W-right-estimatedWidth/2-5,px));
   const opts=[
    {x:cx,y:py-(narrow?15:20)},
    {x:cx,y:py+valueFont+18},
    {x:Math.max(left+estimatedWidth/2+5,cx-estimatedWidth*.28),y:py-17},
    {x:Math.min(W-right-estimatedWidth/2-5,cx+estimatedWidth*.28),y:py-17}
   ];
   let chosen=null,rect;
   for(const opt of opts){
    const x1=opt.x-estimatedWidth/2,x2=opt.x+estimatedWidth/2;
    const y1=opt.y-valueFont,y2=opt.y+5;
    if(y1<top-7||y2>H-bottom-7||x1<left||x2>W-right)continue;
    if(boxes.some(b=>x1<b.x2+4&&x2>b.x1-4&&y1<b.y2+3&&y2>b.y1-3))continue;
    chosen=opt;rect={x1,x2,y1,y2};break;
   }
   if(chosen){
    boxes.push(rect);
    labels.push({i,html:'<text class="ds5-graph-value" data-point-index="'+i+'" x="'+chosen.x.toFixed(1)+
      '" y="'+chosen.y.toFixed(1)+'" text-anchor="middle" font-size="'+valueFont+
      '" font-weight="850" fill="#fff">'+esc(text)+'</text>'});
   }
  }
  labels.sort((a,b)=>a.i-b.i);
  const pointDescription=p.map(q=>q.year+': '+graphNumber(q.value)).join('; ');
  // No convertir a millones: el eje y los valores se presentan en COP completos.
  const axisYName=r.name+(isCurrency?' (pesos colombianos, COP)':isPercent?' (%)':' ('+(inf.unit||'unidades')+')');
  const yAxisSize=axisYName.length>75?10:axisYName.length>50?11:12;
  const axisLabels='<text class="ds5-graph-axis-y" transform="translate(17 '+(H/2).toFixed(1)+') rotate(-90)"'+
   ' text-anchor="middle" font-size="'+yAxisSize+'" font-weight="750" fill="#224c60">'+esc(axisYName)+'</text>'+
   '<text class="ds5-graph-axis-x" x="'+(W/2).toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle"'+
   ' font-size="14" font-weight="750" fill="#224c60">Vigencia</text>';
  return '<svg class="ds5-chart-svg" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet" role="img"'+
   ' aria-label="'+esc('Evolución de '+(series?.name||r.name)+'. '+pointDescription)+'">'+
   '<g class="ds5-graph-grid">'+grid+'</g><g class="ds5-graph-data">'+dataMarks+
    years+labels.map(x=>x.html).join('')+'</g>'+axisLabels+'</svg>';
 }
 function categoryData(r){
  const rows=(r.categories||[]).flatMap(c=>c.values.map(v=>({name:c.name+(c.values.length>1?' · '+v[0]:''),value:Number(v[1])})))
    .filter(v=>Number.isFinite(v.value));
  const info=unitInfo(r,null);
  if(info.unit==='%'&&rows.every(row=>Math.abs(row.value)<=1)){
   for(const row of rows)row.value*=100;
  }
  return {rows,info};
 }
 function categoricalChart(r){
  const {rows,info}=categoryData(r);
  if(!rows.length)return '<p class="ds5-missing">No hay desagregaciones publicables.</p>';
  const {min,max}=TIData.zeroBasedAxis(rows.map(row=>row.value),info.unit==='%'?100:0);
  const scale=value=>(value-min)/(max-min)*100;
  const zero=scale(0);
  const percent=info.unit==='%'?' %':'';
  return '<div class="ds5-bar-list" aria-label="Desagregaciones con base cero">'+rows.map(row=>
    '<div class="ds5-bar-row"><span class="ds5-bar-label">'+esc(row.name)+'</span>'+
    '<span class="ds5-bar-track" style="--ds5-bar-zero:'+zero+'%"><span class="ds5-bar-fill" style="margin-inline-start:'+
    Math.min(zero,scale(row.value))+'%;width:'+Math.abs(scale(row.value)-zero)+'%"></span></span>'+
    '<strong>'+esc(number(row.value,2)+percent)+'</strong></div>').join('')+'</div>';
 }
 function chart(r){
  const all=availableSeries(r),m=metrics(r);
  const hasCats=(r.categories||[]).some(c=>c.values&&c.values.length);
  const useCategories=hasCats&&(state.chartMode==='categorias'||all.length===0);
  const graph=useCategories?categoricalChart(r):lineChart(r);
  const switches=hasCats&&all.length?
   '<div class="ds5-modes" role="group" aria-label="Explorar todas las representaciones de la ficha">'+
    '<button type="button" data-ds5-chartmode="temporal" aria-pressed="'+(!useCategories)+'" class="'+(!useCategories?'active':'')+'">Serie temporal</button>'+
    '<button type="button" data-ds5-chartmode="categorias" aria-pressed="'+useCategories+'" class="'+(useCategories?'active':'')+'">Desagregaciones</button></div>':'';
  const seriesSelect=!useCategories&&all.length>1?'<label class="ds5-series-selector">Serie de la ficha <select id="ds5-series-select" aria-label="Elegir serie para la gráfica">'+
   all.map((s,i)=>'<option value="'+i+'"'+(i===state.series?' selected':'')+'>'+esc(s.name)+'</option>').join('')+
   '</select></label>':'';
  const zoomControls='<div class="ds5-chart-zoom" role="group" aria-label="Controles de zoom de la gráfica">'+
   '<button type="button" data-ds5-chart-zoom="out" aria-label="Reducir gráfica" title="Reducir gráfica">−</button>'+
   '<span data-ds5-chart-zoom-level aria-live="polite">'+Math.round(state.chartZoom*100)+'%</span>'+
   '<button type="button" data-ds5-chart-zoom="in" aria-label="Ampliar gráfica" title="Ampliar gráfica">+</button>'+
   '<button type="button" data-ds5-chart-zoom="reset" aria-label="Restablecer tamaño de la gráfica" title="Restablecer tamaño">Restablecer</button></div>';
  return '<section class="ds5-chart-card" aria-labelledby="ds5-chart-title">'+
   '<div class="ds5-chart-head"><h3 id="ds5-chart-title">'+(useCategories?'Desagregaciones del indicador':'Evolución del indicador')+'</h3>'+seriesSelect+'</div>'+
   switches+
   '<div class="ds5-chart-frame">'+zoomControls+
    '<div class="ds5-chart-viewport" id="ds5-chart-viewport" tabindex="0" aria-label="Gráfica ampliable; desplázate dentro de esta área para explorarla">'+
    '<div class="ds5-chart-zoom-content">'+graph+'</div></div></div>'+
   (!useCategories&&all.length?'<div class="ds5-chart-axis-name">'+
     esc((chartSeries(r)||mainMeasure(r)).name)+' · '+esc(unitInfo(r,chartSeries(r)||mainMeasure(r)).unit)+'</div>':'')+
   '</section>';
 }
 function metadata(r){
  const m=r.meta||{},entries=[
   ['Nombre del indicador',r.name],['Código de gráfica',r.graphCode],
   ['Definición',m.definition],['Unidad de medida',m.unit],
   ['Fórmula',m.formula],['Periodicidad',m.periodicity],
   ['Fuente de información',[m.source,m.sourceEntity].filter(Boolean).join(' · ')],
   ['Responsable del dato',m.responsible],['Metodología',m.methodology],
   ['Año de actualización',m.updated],
   ['Observaciones',m.observations],['Aclaración metodológica de la fuente',r.sourceCaveat]
  ];
  const rows=entries.map(([label,value])=>'<div class="ds5-meta-row"><dt>'+esc(label)+'</dt>'+
   '<dd>'+ (value?
     esc(nice(value)) :
     '<span class="ds5-not-supplied">No consignado en la ficha</span>')+'</dd></div>').join('');
  return '<section class="ds5-meta-card"><h3>Ficha del indicador</h3><dl>'+rows+'</dl>'+
    '</section>';
 }
 // Narrativa sencilla para una lectura rápida, sin suponer causas o metas.
 function changeMagnitude(delta,info){
  if(info.unit==='%')return number(Math.abs(delta),2)+' puntos porcentuales';
  const abs=Math.abs(delta);
  const rounded=Number.isInteger(abs)?number(abs,0):number(abs,2);
  return rounded+' '+(info.unit||'unidades');
 }
 function analytical(r){
  const m=metrics(r),p=m.p;
  if(state.chartMode==='categorias'&&(r.categories||[]).some(c=>c.values?.length)){
   const {rows}=categoryData(r);
   return 'Esta vista muestra '+rows.length+' resultados separados por categorías. '+
    'Puedes comparar lo que aparece en cada barra, pero no debes leer estas diferencias como cambios entre años.';
  }
  if(p.length>=2){
   const prior=p.at(-2),last=p.at(-1),delta=last.value-prior.value;
   const movement=delta>0?'subió '+changeMagnitude(delta,m.info):
    delta<0?'bajó '+changeMagnitude(delta,m.info):'no cambió';
   return 'En '+last.year+', el indicador registró '+valueText(last.value,m.info)+
    '. Frente a '+prior.year+', '+movement+'. '+
    'Esto muestra cómo cambió el dato registrado, pero no explica por sí solo por qué ocurrió.';
  }
  if(p.length===1)return 'En '+p[0].year+', el indicador registró '+valueText(p[0].value,m.info)+
   '. No tenemos otro año comparable para saber si subió o bajó.';
  const {rows}=categoryData(r);
  if(rows.length)return 'Hay '+rows.length+' resultados separados por categorías. '+
   'La gráfica permite ver cada resultado, pero no hay suficientes fechas comparables para decir si aumentó o disminuyó.';
  return 'Todavía no hay valores suficientes para explicar cómo se comporta este indicador.';
 }
 // La lectura técnica es determinista: usa únicamente valores, unidad, periodos
 // y procedencia del indicador seleccionado. Regresión solo con >=4 años distintos.
 function technicalParagraphs(r){
  const m=metrics(r),p=m.p,sections=[];
  if(state.chartMode==='categorias'&&(r.categories||[]).some(c=>c.values?.length)){
   const {rows}=categoryData(r),groups=(r.categories||[]).length;
   sections.push({title:'Cobertura de la vista',text:'Se visualizan '+rows.length+
    ' valores numéricos procedentes de '+groups+' agrupación(es) de categorías registradas en la ficha.'});
   sections.push({title:'Comparabilidad de los grupos',text:'Cada barra corresponde a su categoría original. No se suman los valores ni se calcula un promedio entre grupos que pueden tener universos distintos.'});
   sections.push({title:'Alcance estadístico',text:'Esta representación no es una serie temporal: la altura relativa de las barras no justifica una tasa anual de cambio, una regresión ni una explicación causal.'});
   return sections;
  }
  if(p.length>=2){
   const first=p[0],last=p.at(-1),previous=p.at(-2);
   const diff=last.value-first.value,recent=last.value-previous.value;
   const sign=n=>n>0?'+':n<0?'−':'';
   const relative=(a,b)=>b>0?' ('+sign(a-b)+number(Math.abs((a-b)/b*100),1)+' % respecto al valor inicial)':'';
   sections.push({title:'Cobertura y continuidad',text:'Se analizaron '+p.length+
    ' observaciones entre '+first.year+' y '+last.year+'. '+
    (m.missingYears?'Faltan '+m.missingYears+' año(s) con dato dentro de ese intervalo; por tanto, no se supone continuidad.':
     'No se identifican años intermedios ausentes en los registros de esta serie.')});
   sections.push({title:'Cambio más reciente',text:'El último dato es '+valueText(last.value,m.info)+' ('+last.year+
    '). Frente a '+previous.year+', la diferencia absoluta es '+sign(recent)+changeMagnitude(recent,m.info)+
    (previous.value>0?' ('+sign(recent)+number(Math.abs(recent/previous.value*100),1)+' % relativo a '+previous.year+')':'')+
    '. Se distingue la diferencia absoluta del cambio porcentual relativo.'});
   sections.push({title:'Balance y variabilidad',text:'Entre '+first.year+' y '+last.year+
    ', la variación neta es '+sign(diff)+changeMagnitude(diff,m.info)+relative(last.value,first.value)+
    '. El mínimo observado es '+valueText(Math.min(...p.map(x=>x.value)),m.info)+
    ' y el máximo es '+valueText(Math.max(...p.map(x=>x.value)),m.info)+
    '; el rango es '+changeMagnitude(Math.max(...p.map(x=>x.value))-Math.min(...p.map(x=>x.value)),m.info)+
    '. La media aritmética de los registros es '+valueText(p.reduce((sum,x)=>sum+x.value,0)/p.length,m.info)+
    ' (sin ponderación por población u otras variables).'});
   const uniqueYears=new Set(p.map(x=>x.year)).size;
   if(uniqueYears>=4&&p.length>=4){
    const xbar=p.reduce((sum,x)=>sum+x.year,0)/p.length;
    const ybar=p.reduce((sum,x)=>sum+x.value,0)/p.length;
    const sxx=p.reduce((sum,x)=>sum+(x.year-xbar)**2,0);
    const syy=p.reduce((sum,x)=>sum+(x.value-ybar)**2,0);
    const sxy=p.reduce((sum,x)=>sum+(x.year-xbar)*(x.value-ybar),0);
    if(sxx>0&&syy>0){
     const slope=sxy/sxx,r2=Math.min(1,Math.max(0,sxy*sxy/(sxx*syy)));
     sections.push({title:'Ajuste lineal descriptivo',text:'Con '+p.length+
      ' puntos se estimó una regresión lineal por mínimos cuadrados: pendiente de '+
      sign(slope)+changeMagnitude(slope,m.info)+' por año y R² = '+number(r2,3)+
      ' (medida del ajuste de la recta a los datos observados). '+
      'Este ajuste no sustituye las fluctuaciones de la serie ni constituye un pronóstico.'});
    }else{
     sections.push({title:'Ajuste lineal descriptivo',text:'No se estima una pendiente informativa porque los valores no presentan variación suficiente.'});
    }
   }else{
    sections.push({title:'Alcance del análisis',text:'La serie no tiene al menos cuatro años distintos; se reportan cambios observados, pero no se presenta una regresión lineal para evitar una lectura demasiado concluyente.'});
   }
   return sections;
  }
  if(p.length===1){
   sections.push({title:'Cobertura temporal',text:'Solo se documenta un valor: '+valueText(p[0].value,m.info)+' ('+p[0].year+').'});
   sections.push({title:'Comparabilidad',text:'Sin una segunda observación comparable no es posible calcular variaciones anuales, tendencia ni regresión. El resultado describe únicamente el periodo reportado.'});
  }else{
   const {rows}=categoryData(r),categoryCount=(r.categories||[]).length;
   sections.push({title:'Cobertura de las desagregaciones',text:rows.length?
    'La fuente contiene '+rows.length+' valores numéricos distribuidos en '+categoryCount+
    ' agrupación(es) de categorías. Se conservan los valores individuales sin agregarlos entre grupos potencialmente distintos.':
    'No hay datos numéricos comparables para calcular variaciones.'});
   sections.push({title:'Comparabilidad y alcance',text:'Estas desagregaciones no constituyen una serie anual homogénea. No se calculan tasas de crecimiento, promedios entre poblaciones diferentes ni regresiones temporales.'});
  }
  return sections;
 }
 function findings(r){
  const paragraphs=technicalParagraphs(r);
  return '<section class="ds5-findings ds5-technical-analysis" aria-label="Interpretación técnica y metodológica">'+
   '<h3><span aria-hidden="true">▤</span> Interpretación técnica y metodológica</h3>'+
   '<div class="ds5-technical-body">'+paragraphs.map(item=>
    '<p class="ds5-technical-paragraph"><strong>'+esc(item.title)+'.</strong> '+
    esc(item.text)+'</p>').join('')+'</div></section>';
 }
 // Organizador editorial — las cantidades y las fichas siempre se obtienen del
 // catálogo realmente publicado. Nunca se suman puntuaciones con pesos o tasas.
 const relatedSymbols={
  all:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  gestion:'<path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/><circle cx="12" cy="12" r="4.3"/>',
  planeacion:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18m-13 5 2 2 5-5"/>',
  control:'<path d="M12 2 20 6v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-4Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  transparencia:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5M8.5 11h5m-2.5-2.5v5"/>',
  ingresos:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M3 11h18M8 15h3M6 3h12"/>',
  tributos:'<path d="M4 5h16v14H4zM8 9h8m-8 4h8m-8 4h5"/>',
  presupuesto:'<path d="M3 19V5h18v14M7 15l3-4 4 2 4-5"/><path d="M7 19h10"/>',
  deuda:'<path d="M4 8h16M5 12h14M7 16h10M12 3v4m0 10v4"/>',
  otros:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  medalla:'<circle cx="12" cy="9" r="6"/><path d="m8 14-2 8 6-3 6 3-2-8M12 6l.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1L9 8.2l2.1-.3z"/>',
  compras:'<circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/><path d="M2 3h3l3 13h12l2-10H6"/>'
 };
 function relatedIcon(type){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(relatedSymbols[type]||relatedSymbols.otros)+'</svg>';
 }
 function groupForRelated(r,context){
  const t=context.topics.find(x=>x.id===r.nav?.topic);
  const n=norm(r.name);
  // 4.1: categorías editoriales para las políticas de gestión, no escalas
  // comparables entre sí. El identificador POL se usa cuando existe.
  if(context.code==='4.1'&&context.dimension==='institucional'){
   const pol=(n.match(/\bpol\s*0?(\d{1,2})\b/)||[])[1];
   const id=pol?Number(pol):null;
   if(/indice de desempeno institucional/.test(n)||[1,5,6,7,11,16,18].includes(id))return 'gestion';
   if([3,4,14,17].includes(id))return 'planeacion';
   if([2,8,9,19].includes(id))return 'control';
   if([12,13,15].includes(id))return 'transparencia';
   return 'otros';
  }
  // Hacienda: clasificación coherente con la naturaleza financiera de la ficha.
  if(context.code==='2.6'&&context.dimension==='economica'){
   if(/deuda|cartera|tesoreria/.test(n))return 'deuda';
   if(/presupuest|inversion|gasto publico/.test(n))return 'presupuesto';
   if(/predial|industria y comercio|sobretasa|recaudo tributario|avisos y tableros/.test(n))return 'tributos';
   if(/ingresos|recaudo no tributario|regalias|transferencia/.test(n))return 'ingresos';
   return 'otros';
  }
  return t?.id||'otros';
 }
 const relatedBuiltins={
  gestion:'Gestión',planeacion:'Planeación',control:'Control',
  transparencia:'Transparencia',ingresos:'Ingresos',tributos:'Tributos',
  presupuesto:'Presupuesto e inversión',deuda:'Deuda y cartera',otros:'Otros'
 };
 function relatedContext(){
  const a=area();
  // Los indicadores visibles pertenecen a la categoría seleccionada,
  // no a la suma de las categorías de Hacienda.
  const rows=indicators(topic()).filter(x=>x.available);
  const seen=new Set();
  const unique=rows.filter(r=>{if(seen.has(r.id))return false;seen.add(r.id);return true;});
  const context={dimension:state.dim,code:a.code,topics:a.topics,rows:unique};
  const groups=new Map();
  for(const r of unique){
   const id=groupForRelated(r,context);
   const label=relatedBuiltins[id]||a.topics.find(t=>t.id===id)?.title||'Otros';
   if(!groups.has(id))groups.set(id,{id,label,count:0,icon:relatedSymbols[id]?id:'all'});
   groups.get(id).count++;
  }
  const order=context.code==='4.1'&&state.dim==='institucional'?
   ['gestion','planeacion','control','transparencia','otros']:
   context.code==='2.6'&&state.dim==='economica'?
   ['ingresos','tributos','presupuesto','deuda','otros']:[];
  context.groups=[...groups.values()].sort((a,b)=>{
    if(order.length)return order.indexOf(a.id)-order.indexOf(b.id);
    const ai=context.topics.findIndex(t=>t.id===a.id),bi=context.topics.findIndex(t=>t.id===b.id);
    return (ai<0?999:ai)-(bi<0?999:bi);
  });
  return context;
 }
 function relatedValue(r){
  const series=availableSeries(r)[0];
  const info=unitInfo(r,series),data=normalizedPoints(r,series),last=data.at(-1);
  const cat=(r.categories||[])[0]?.values?.[0];
  if(last){
   const original=last.value;
   const unit=norm(r.meta?.unit);
   // Format only the label; original exact values remain in the full fiche.
   const isCOP=/pesos colombianos|cop/.test(unit)&&!info.million&&Math.abs(original)>=1e6;
   if(isCOP)return {value:number(original/1e6,1)+' M',note:'COP · '+last.year,full:valueText(original,info)};
   return {value:valueText(original,info),note:'Vigencia '+last.year,full:valueText(original,info)};
  }
  if(cat&&Number.isFinite(Number(cat[1])))return {value:number(Number(cat[1]),2),note:'Desagregación disponible',full:number(Number(cat[1]),2)};
  return {value:'Ver ficha',note:'Dato disponible en ficha',full:'Ver ficha'};
 }
 function relatedSparkline(r){
  const s=availableSeries(r)[0],data=normalizedPoints(r,s);
  if(data.length<2||new Set(data.map(x=>x.year)).size<2)return '';
  const p=data.slice(-7);
  const {min,max}=TIData.zeroBasedAxis(p.map(x=>x.value));
  const lo=p[0].year,hi=p.at(-1).year;
  const y=v=>35-(v-min)/(max-min)*25,x=v=>6+(v-lo)/(hi-lo)*114;
  const points=p.map(z=>x(z.year).toFixed(1)+','+y(z.value).toFixed(1)).join(' ');
  const last=p.at(-1);
  return '<svg class="ds5-related-spark" viewBox="0 0 126 43" aria-hidden="true" focusable="false"><polyline points="'+
   points+'" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>'+
   '<circle cx="'+x(last.year).toFixed(1)+'" cy="'+y(last.value).toFixed(1)+'" r="4" fill="currentColor"/></svg>';
 }
 function relatedCard(r,context,current){
  const selected=r.id===current?.id;
  const description=indicatorDescription(r,'card');
  // Protección local: ninguna hoja externa puede volver a pintar barras
  // amarillas detrás de los textos de la tarjeta seleccionada.
  const clear='background:transparent!important;background-color:transparent!important;'+
   'background-image:none!important;-webkit-user-select:none!important;user-select:none!important;';
  return '<button type="button" class="ds5-related-card'+(selected?' is-current':'')+'" data-ds5-indicator="'+esc(r.id)+'"'+
    ' aria-pressed="'+selected+'"'+(selected?' aria-current="true"':'')+'>'+
    '<span class="ds5-related-card-top" style="'+clear+'"><span class="ds5-related-ref">'+esc(r.graphCode)+'</span>'+
    (selected?'<span class="ds5-related-current">En consulta</span>':'')+'</span>'+
    '<span class="ds5-related-name" style="'+clear+'color:#f8fdff!important;" title="'+esc(r.name)+'">'+esc(r.name)+'</span>'+
    '<span class="ds5-related-description" style="'+clear+'color:#cce6ed!important;" title="'+esc(description)+'">'+esc(description)+'</span></button>';
 }
 // La tarjeta es un botón de navegación, no un bloque para seleccionar texto.
 // Restablecer sus tres áreas si un estilo inyectado o un marcador externo
 // altera la presentación. No se modifica el catálogo, el texto ni la ficha.
 function repairRelatedSelection(){
  const holder=by('ds5-related-root');
  if(!holder)return;
  const chosen=holder.querySelector('.ds5-related-card.is-current');
  if(!chosen)return;
  const r=active();
  if(!r)return;
  const targets=[
   [chosen.querySelector('.ds5-related-card-top'),null,null],
   [chosen.querySelector('.ds5-related-name'),r.name,'#f8fdff'],
   [chosen.querySelector('.ds5-related-description'),indicatorDescription(r,'card'),'#cce6ed']
  ];
  for(const [node,plain,color] of targets){
   if(!node)continue;
   // Los marcadores tipo <mark> de extensiones pueden reaparecer tras navegar.
   if(plain!==null && (node.textContent!==plain || node.childNodes.length!==1 ||
       node.firstChild?.nodeType!==Node.TEXT_NODE))node.textContent=plain;
   // Leer las propiedades normalizadas: Chromium expone el shorthand
   // background como "none transparent" y los colores como rgb(...).
   // Comparar contra "transparent" o "#fff" sin normalizar causaría
   // un bucle de mutaciones infinito.
   const bgColor=node.style.getPropertyValue('background-color');
   const bgImage=node.style.getPropertyValue('background-image');
   if(bgColor!=='transparent'||bgImage!=='none'||
      node.style.getPropertyPriority('background-color')!=='important'||
      node.style.getPropertyPriority('background-image')!=='important')
    node.style.setProperty('background','none transparent','important');
   if(color){
    const rgb=color==='#f8fdff'?'rgb(248, 253, 255)':'rgb(204, 230, 237)';
    const current=node.style.getPropertyValue('color');
    if((current!==color&&current!==rgb)||node.style.getPropertyPriority('color')!=='important')
     node.style.setProperty('color',color,'important');
   }
  }
 }
 function clearRelatedSelection(){
  const selected=window.getSelection?.();
  if(!selected||selected.isCollapsed||!selected.rangeCount)return;
  const inside=node=>{
   const el=node?.nodeType===1?node:node?.parentElement;
   return Boolean(el?.closest?.('#ds5-related-root'));
  };
  if(inside(selected.anchorNode)||inside(selected.focusNode))selected.removeAllRanges();
 }
 function relatedList(current,context){
  if(!context.rows.length)return '<p class="ds5-related-empty">Esta categoría todavía no tiene indicadores publicados.</p>';
  const pages=Math.max(1,Math.ceil(context.rows.length/3));
  const page=Math.min(Math.max(0,state.relatedPage),pages-1);
  state.relatedPage=page;
  const display=state.relatedExpanded?context.rows:context.rows.slice(page*3,page*3+3);
  return '<div class="ds5-related-grid">'+display.map(r=>relatedCard(r,context,current)).join('')+'</div>';
 }
 function related(current){
  const context=relatedContext(),total=context.rows.length;
  const pages=Math.max(1,Math.ceil(total/3)),page=Math.min(Math.max(state.relatedPage,0),pages-1);
  state.relatedPage=page;
  const expanded=state.relatedExpanded;
  const first=total?page*3+1:0,last=Math.min(total,(page+1)*3);
  const left='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
  const right='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  const controls=!expanded&&total>3?
   '<nav class="ds5-related-pagination" aria-label="Navegar de tres en tres">'+
   '<span class="ds5-related-page-label" aria-live="polite">'+first+'–'+last+' de '+total+'</span>'+
   '<button type="button" class="ds5-related-arrow" data-ds5-related-page="-1" aria-label="Ver los tres indicadores anteriores"'+(page===0?' disabled':'')+'>'+left+'</button>'+
   '<button type="button" class="ds5-related-arrow" data-ds5-related-page="1" aria-label="Ver los tres indicadores siguientes"'+(page===pages-1?' disabled':'')+'>'+right+'</button></nav>':'';
  // La acción es optativa y va después del contador y las flechas, no al
  // final del catálogo. El total proviene siempre de los datos del área.
  const toggle=total>3?
   '<button type="button" class="ds5-related-show-all" data-ds5-related-expand="'+(!expanded)+'" aria-expanded="'+expanded+'" aria-controls="ds5-related-results">'+
    '<svg class="ds5-related-show-all-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+
    '<path d="M4 5h12l-2 13H2L4 5Z"/></svg>'+
    (expanded?'Volver al carrusel':'Ver todos los '+total+' indicadores')+'</button>':'';
  return '<section class="ds5-related '+(expanded?'is-expanded':'is-carousel')+'" aria-label="Seleccionar indicador">'+
   '<div class="ds5-related-heading"><small>'+total+' '+(total===1?'indicador disponible en esta categoría':'indicadores disponibles en esta categoría')+'</small>'+
   '<div class="ds5-related-toolbar">'+controls+toggle+'</div></div>'+
   '<div class="ds5-related-results" id="ds5-related-results">'+relatedList(current,context)+'</div></section>';
 }
 // Build line plots to the available viewport size; zoom stays inside that viewport.
 // ResizeObserver only tracks the chart frame, avoiding global layout changes.
 let plotObserver=null;
 function fitChartFrame(frame){
  if(!frame?.isConnected)return;
  const r=active();
  if(!r||!availableSeries(r).length)return;
  if(state.chartMode==='categorias'&&(r.categories||[]).some(c=>c.values?.length))return;
  const viewport=frame.querySelector('.ds5-chart-viewport');
  const content=frame.querySelector('.ds5-chart-zoom-content');
  if(!viewport||!content)return;
  const width=Math.round(viewport.getBoundingClientRect().width);
  const height=Math.round(viewport.getBoundingClientRect().height);
  if(width<120||height<120)return;
  const signature=r.id+':'+state.series+':'+width+'x'+height;
  if(frame.dataset.plotSize===signature)return;
  frame.dataset.plotSize=signature;
  // Si los números completos no caben, ensanchar únicamente la gráfica
  // dentro de su visor desplazable; nunca truncar cifras.
  const series=chartSeries(r)||mainMeasure(r);
  const points=normalizedPoints(r,series);
  const formatter=new Intl.NumberFormat('es-CO',{useGrouping:true,maximumFractionDigits:10});
  const longest=Math.max(10,...points.map(p=>formatter.format(p.value).length));
  const minSlot=Math.max(106,Math.ceil((longest+2)*13*.59)+29);
  const fullWidth=Math.max(width,Math.ceil(points.length*minSlot+180));
  content.dataset.plotBaseWidth=String(fullWidth);
  content.dataset.plotBaseHeight=String(height);
  content.innerHTML=lineChart(r,fullWidth,height);
  updateChartZoom();
 }
 function updateChartFit(){
  if(plotObserver){plotObserver.disconnect();plotObserver=null;}
  requestAnimationFrame(()=>{
   const frame=root.querySelector('.ds5-chart-frame');
   if(!frame||!frame.isConnected)return;
   fitChartFrame(frame);
   if('ResizeObserver' in window){
    plotObserver=new ResizeObserver(entries=>{
     for(const entry of entries)if(entry.target===frame)fitChartFrame(frame);
    });
    plotObserver.observe(frame);
   }
  });
 }
 function updateChartZoom(){
  const content=root.querySelector('.ds5-chart-zoom-content');
  const level=root.querySelector('[data-ds5-chart-zoom-level]');
  if(!content||!level)return;
  const scale=state.chartZoom;
  const viewport=content.closest('.ds5-chart-viewport');
  const baseWidth=Number(content.dataset.plotBaseWidth)||viewport?.clientWidth||0;
  const baseHeight=Number(content.dataset.plotBaseHeight)||viewport?.clientHeight||0;
  // Los estilos de la plataforma usan width:100%!important; el ancho
  // calculado debe tener prioridad para evitar superponer cifras completas.
  content.style.setProperty('width',baseWidth>0?Math.ceil(baseWidth*scale)+'px':(scale*100)+'%','important');
  content.style.setProperty('min-width',baseWidth>0?Math.ceil(baseWidth*scale)+'px':(scale*100)+'%','important');
  content.style.setProperty('height',baseHeight>0?Math.ceil(baseHeight*scale)+'px':(scale*100)+'%','important');
  const bars=content.querySelector('.ds5-bar-list');
  if(bars){
   bars.style.width=(100/scale)+'%';
   bars.style.transform=scale===1?'':'scale('+scale+')';
   bars.style.transformOrigin='top left';
  }
  level.textContent=Math.round(state.chartZoom*100)+'%';
  const out=root.querySelector('[data-ds5-chart-zoom="out"]');
  const reset=root.querySelector('[data-ds5-chart-zoom="reset"]');
  const inside=root.querySelector('[data-ds5-chart-zoom="in"]');
  if(out)out.disabled=state.chartZoom<=1;
  if(reset)reset.disabled=state.chartZoom===1;
  if(inside)inside.disabled=state.chartZoom>=3;
 }
 function chooseIndicator(r){
  const code=r.graphCode;
  by('ds5-title').textContent=r.name;
  by('ds5-code').textContent=code;
  by('ds5-code').title='Código de gráfica: '+r.graphCode;
  renderIndicatorIntroduction(r);
  by('ds5-source-tag').textContent=trace(r);
  by('ds5-kpis').innerHTML=kpis(r);
  by('ds5-dual').innerHTML=chart(r)+metadata(r);
  updateChartZoom();
  updateChartFit();
  by('ds5-interpretation').textContent=analytical(r);
  by('ds5-findings-root').innerHTML=findings(r);
  by('ds5-ficha-card').hidden=false;
  by('ds5-unavailable').hidden=true;
 }
 function render(){
  if(!catalog)return;
  renderDimensions();renderFilters();renderSearch();
  const r=active();
  by('ds5-related-root').innerHTML=related(r);
  repairRelatedSelection();
  clearRelatedSelection();
  if(r&&r.available)chooseIndicator(r);
  else by('ds5-ficha-card').hidden=true;
  by('ds5-unavailable').hidden=true;
  root.dataset.ready='true';
 }
 function printPdf(){
  const r=active();if(!r)return;
  try{
   if(!window.TIDataPdf?.download)throw Error('El generador PDF no ha cargado');
   window.TIDataPdf.download(
     r,chartSeries(r)||mainMeasure(r),
     by('ds5-interpretation').textContent,
     [...root.querySelectorAll('#ds5-findings-root .ds5-technical-paragraph')].map(p=>p.textContent.trim()),
     keyFacts(r),indicatorDescription(r)
   );
  }catch(error){
   console.error('Ficha PDF:',error);
   // The browser's native print-to-PDF remains a universal fallback.
   document.title='Data Subachoque - '+r.name;
   window.print();
  }
 }
 function bind(){
  const relatedRoot=by('ds5-related-root');
  // Se aplica al cambiar de tarjeta y al recuperar una selección guardada
  // por el navegador o una extensión. La ficha técnica permanece intacta.
  if(relatedRoot&&'MutationObserver' in window){
   const observer=new MutationObserver(()=>{
    repairRelatedSelection();
    clearRelatedSelection();
   });
   observer.observe(relatedRoot,{subtree:true,childList:true,attributes:true,attributeFilter:['style']});
  }
  document.addEventListener('selectionchange',clearRelatedSelection);
  root.addEventListener('pointerup',e=>{
   if(e.target.closest?.('.ds5-related-card'))clearRelatedSelection();
  });
  root.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||b.disabled||!root.contains(b))return;
   if(b.dataset.ds5Dim)change(b.dataset.ds5Dim,null,null,null);
   else if(b.dataset.ds5Area)change(state.dim,b.dataset.ds5Area,null,null);
   else if(b.dataset.ds5Topic)change(state.dim,state.area,b.dataset.ds5Topic,null);
   else if(b.dataset.ds5TopicPage){
    const pages=Math.max(1,Math.ceil(area().topics.length/3));
    state.topicPage=Math.max(0,Math.min(pages-1,state.topicPage+Number(b.dataset.ds5TopicPage)));
    renderFilters();
    by('ds4-topics').querySelector('[data-ds5-topic-page="'+b.dataset.ds5TopicPage+'"]:not(:disabled)')?.focus({preventScroll:true});
   }
   else if(b.dataset.ds5Indicator){
    const r=lookup.get(b.dataset.ds5Indicator);
    if(r?.nav&&r.available){
      if(r.id!==state.indicator)change(r.nav.dimension,r.nav.area,r.nav.topic,r.id);
      repairRelatedSelection();
      clearRelatedSelection();
      requestAnimationFrame(()=>by('ds5-ficha-card')?.scrollIntoView({behavior:'smooth',block:'start'}));
    }
   }
   else if(b.dataset.ds5RelatedPage){
    const pages=Math.max(1,Math.ceil(relatedContext().rows.length/3));
    const next=Math.min(pages-1,Math.max(0,state.relatedPage+Number(b.dataset.ds5RelatedPage)));
    if(next!==state.relatedPage){
     state.relatedPage=next;
     by('ds5-related-root').innerHTML=related(active());
     root.querySelector('.ds5-related-arrow[data-ds5-related-page="'+b.dataset.ds5RelatedPage+'"]:not(:disabled)')?.focus({preventScroll:true});
    }
   }
   else if(b.dataset.ds5RelatedExpand){
    state.relatedExpanded=b.dataset.ds5RelatedExpand==='true';
    if(!state.relatedExpanded&&active()){
     const rows=relatedContext().rows,index=rows.findIndex(item=>item.id===active().id);
     if(index>=0)state.relatedPage=Math.floor(index/3);
    }
    by('ds5-related-root').innerHTML=related(active());
    root.querySelector('.ds5-related-show-all')?.focus({preventScroll:true});
   }
   else if(b.dataset.ds5Search){
    const r=lookup.get(b.dataset.ds5Search);if(r?.nav)change(r.nav.dimension,r.nav.area,r.nav.topic,r.id);
    by('ds5-search').value='';
   }
   else if(b.dataset.ds5Chartmode){
    state.chartMode=b.dataset.ds5Chartmode;
    const r=active();
    if(r){
      root.querySelector('.ds5-chart-card')?.replaceWith(document.createRange().createContextualFragment(chart(r)));
      updateChartFit();
      updateChartZoom();
      by('ds5-interpretation').textContent=analytical(r);
      by('ds5-findings-root').innerHTML=findings(r);
    }
   }
   else if(b.dataset.ds5ChartZoom){
    if(b.dataset.ds5ChartZoom==='in')state.chartZoom=Math.min(3,Number((state.chartZoom+0.25).toFixed(2)));
    else if(b.dataset.ds5ChartZoom==='out')state.chartZoom=Math.max(1,Number((state.chartZoom-0.25).toFixed(2)));
    else state.chartZoom=1;
    updateChartZoom();
   }
   else if(b.id==='ds5-download')printPdf();
  });
  root.addEventListener('change',e=>{
   if(e.target.id==='ds5-series-select'){
    state.series=Number(e.target.value)||0;
    const r=active();if(r){
     by('ds5-kpis').innerHTML=kpis(r);
     root.querySelector('.ds5-chart-card')?.replaceWith(document.createRange().createContextualFragment(chart(r)));
     updateChartFit();
     updateChartZoom();
     by('ds5-interpretation').textContent=analytical(r);
     by('ds5-findings-root').innerHTML=findings(r);
    }
   }
  });
  by('ds5-search').addEventListener('input',e=>{state.search=e.target.value;renderSearch();});
  window.addEventListener('popstate',readHash);
  window.addEventListener('hashchange',readHash);
  window.addEventListener('afterprint',()=>{document.title='Territorio Inteligente';});
 }
 bind();
 Promise.all([
  fetch('data/data-subachoque-dimensiones.json').then(r=>{if(!r.ok)throw Error('Catálogo 2.2 inaccesible');return r.json();}),
  fetch('data/fichas-hacienda-2026.json?v=20261222-grafica-ficha-vertical-v2').then(r=>{if(!r.ok)throw Error('Fichas Excel inaccesibles');return r.json();})
 ]).then(([tax,sources])=>{
  if(sources.version!==5||sources.records?.length!==15||
     tax.dimensiones?.length!==4||sources.audit?.validation?.available!==15||
     sources.audit.validation.series!==15||sources.audit.validation.points!==137||
     sources.records.some(r=>r.dim!=='economica'||r.areaCode!=='2.6'||!r.available)||
     new Set(sources.records.map(r=>r.id)).size!==15||
     new Set(sources.records.map(r=>r.topicCode)).size!==14||
     new Set(sources.records.map(r=>r.graphCode)).size!==15||
     sources.records.some(r=>r.graphCode!==('GRA-EC-'+String(Number(r.sourceSheet)).padStart(3,'0'))||r.graphCodeStatus!=='vigente'))
    throw Error('Los 15 indicadores de Hacienda no superaron la validación de integridad.');
  dataset=sources;
  catalog=merge(sources,tax);
  const extraAreas=catalog.dimensiones.flatMap(d=>d.areas).filter(a=>a.new).length;
  const extraTopics=catalog.dimensiones.flatMap(d=>d.areas.flatMap(a=>a.topics)).filter(t=>t.new).length;
  root.dataset.fichasTotal=String(sources.records.length);
  root.dataset.fichasConDatos=String(sources.records.filter(r=>r.available).length);
  root.dataset.extraAreas=String(extraAreas);
  root.dataset.extraTopics=String(extraTopics);
  readHash();
  if(root.dataset.ready!=='true'){
   const d=catalog.dimensiones.find(d=>d.id==='economica');
   const a=d.areas.find(a=>a.code==='2.6');
   const t=a?.topics.find(t=>t.documentCode==='2.6.1');
   resolve('economica',a?.id,t?.id);
   render();
  }
 }).catch(error=>{
  console.error('Data Subachoque / Excel:',error);
  by('ds4-dims').innerHTML='<p role="alert">No fue posible cargar las fichas de indicadores. Actualiza la página.</p>';
  root.dataset.ready='error';
 });
})();
