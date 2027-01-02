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
 '<section class="gm34-filter" aria-labelledby="gm34-filter-title"><h3 id="gm34-filter-title"><span>▽</span> Filtrar por sector</h3><div id="gm34-sectors" class="gm34-chips" role="group" aria-label="Filtrar proyectos por sector"></div></section>'+
 '<section class="gm34-projects gm34-native-results" id="gm34-native-results" aria-labelledby="gm34-project-title">'+
  '<div class="gm34-project-head"><div><h3 id="gm34-project-title">▤ Proyectos de Gestión Municipal</h3><span id="gm34-count" class="gm34-count"></span></div>'+
   '<div class="gm34-actions"><button id="gm34-import" type="button" class="gm34-download">Importar Excel / CSV</button><input id="gm34-file" type="file" accept=".xlsx,.xls,.csv,.tsv,.json" hidden/><label class="gm34-search"><span>⌕</span><input id="gm34-search" type="search" placeholder="Buscar proyecto..." aria-label="Buscar proyecto por nombre"/></label>'+
    '<label class="gm34-order">Ordenar <select id="gm34-sort" aria-label="Orden de proyectos"><option value="year-desc">Año más reciente</option><option value="value-desc">Mayor inversión</option><option value="value-asc">Menor inversión</option><option value="name">Nombre A–Z</option></select></label>'+
    '<button id="gm34-download" type="button" class="gm34-download">⇩ Descargar CSV</button></div></div>'+
  '<p id="gm34-data-status" class="gm34-status" role="status"></p>'+
  '<div class="gm34-table-viewport"><table class="gm34-table"><thead><tr><th>Proyecto</th><th>Sector</th><th>Inversión</th><th>Año</th><th>Responsable de ejecución</th><th>Estado</th><th>Modelo contractual</th><th>SECOP</th></tr></thead><tbody id="gm34-rows"></tbody></table></div>'+
  '<div class="gm34-pagination"><span id="gm34-range"></span><nav id="gm34-pages" aria-label="Páginas de proyectos"></nav></div>'+
 '</section>'+

'</div>';
function drawSectors(){
 const host=id('gm34-sectors');
 host.innerHTML=sectors.map((s,i)=>'<button type="button" data-gm-sector="'+escape(s)+'" class="gm34-chip'+(s===sector?' active':'')+'" aria-pressed="'+(s===sector)+'"><i aria-hidden="true">'+sectorIcons[i]+'</i>'+escape(s)+'</button>').join('');
}
function view(){
 const q=norm(search);
 let result=records.filter(r=>(sector==='Todos'||norm(r.sector)===norm(sector))&&(!q||norm(r.name+' '+r.executor+' '+r.model).includes(q)));
 result=result.slice().sort((a,b)=>sort==='value-desc'?Number(b.investment)-Number(a.investment):sort==='value-asc'?Number(a.investment)-Number(b.investment):sort==='name'?String(a.name).localeCompare(String(b.name),'es'):Number(b.year)-Number(a.year));
 const pages=Math.max(1,Math.ceil(result.length/pageSize));page=Math.min(Math.max(0,page),pages-1);
 const visible=result.slice(page*pageSize,(page+1)*pageSize);
 id('gm34-rows').innerHTML=visible.length?visible.map((r,i)=>{
  const url=safeLink(r.secop);
  return '<tr><td><span class="gm34-project-name">'+escape(r.name)+'</span></td>'+
   '<td><span class="gm34-sector-pill">'+escape(r.sector||'—')+'</span></td>'+

   '<td class="gm34-money">'+money(r.investment)+'</td>'+
   '<td>'+escape(r.year||'—')+'</td>'+
   '<td>'+escape(r.executor||'—')+'</td>'+
   '<td><span class="gm34-state">'+escape(r.status||'—')+'</span></td>'+
   '<td><span class="gm34-contract">'+escape(r.model||'—')+'</span></td>'+
   '<td>'+(url?'<a class="gm34-secop" href="'+escape(url)+'" target="_blank" rel="noopener noreferrer" aria-label="Abrir enlace SECOP de '+escape(r.name)+'">Ver SECOP ↗</a>':'<span class="gm34-missing-link" title="La URL específica de SECOP aún no se ha publicado en esta ficha">Pendiente</span>')+'</td></tr>';
 }).join(''):'<tr><td colspan="8" class="gm34-empty">No hay proyectos disponibles para esta búsqueda.</td></tr>';
 const start=result.length?page*pageSize+1:0,end=Math.min(result.length,(page+1)*pageSize);
 id('gm34-count').textContent=verified?format.format(records.length)+' proyectos disponibles':format.format(records.length)+' registros disponibles';
 id('gm34-data-status').textContent=verified?'Catálogo de proyectos cargado. El filtro y los enlaces SECOP corresponden al archivo importado.':'Esta tabla contiene solamente cuatro registros disponibles; la fuente de la Gobernación reporta 153. Importa el archivo Excel o CSV completo para consultar todas las filas y sus enlaces SECOP.';
 id('gm34-range').textContent='Mostrando '+start+'–'+end+' de '+result.length+' resultados';
 const nav=id('gm34-pages'),last=pages-1;
 const pageButtons=[...new Set([0,...Array.from({length:5},(_,i)=>Math.max(0,Math.min(last,page-2+i))),last])].sort((a,b)=>a-b);
 let html='<button type="button" data-gm-page="'+(page-1)+'" '+(page===0?'disabled':'')+' aria-label="Página anterior">‹</button>';
 for(let i=0;i<pageButtons.length;i++){
  const n=pageButtons[i];if(i>0&&n-pageButtons[i-1]>1)html+='<span>…</span>';
  html+='<button type="button" data-gm-page="'+n+'" '+(n===page?'class="active" aria-current="page"':'')+'>'+(n+1)+'</button>';
 }
 html+='<button type="button" data-gm-page="'+(page+1)+'" '+(page===last?'disabled':'')+' aria-label="Página siguiente">›</button>';
 nav.innerHTML=html;
}
try{const local=JSON.parse(localStorage.getItem('ti-gm34-local-catalog')||'null');if(Array.isArray(local)&&local.length){records=local;verified=true}}catch{}
drawSectors();view();
panel.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn||!panel.contains(btn))return;
 if(btn.id==='gm34-import'){id('gm34-file').click();return;}
 if(btn.hasAttribute('data-gm-sector')){sector=btn.dataset.gmSector;page=0;drawSectors();view();}
 if(btn.hasAttribute('data-gm-page')){page=Number(btn.dataset.gmPage);view();}
 if(btn.id==='gm34-download'){
  const data=records.filter(r=>sector==='Todos'||norm(r.sector)===norm(sector)).filter(r=>!search||norm(r.name+' '+r.executor+' '+r.model).includes(norm(search)));
  const headers=['Proyecto','Sector','Inversión','Año','Responsable de ejecución','Estado','Modelo contractual','SECOP'];
  const cols=['name','sector','investment','year','executor','status','model','secop'];
  const csv=[headers,...data.map(r=>cols.map(col=>String(r[col]??'')))].map(row=>row.map(v=>'"'+v.replace(/"/g,'""')+'"').join(';')).join('\r\n');
  const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),anchor=document.createElement('a');
  anchor.href=url;anchor.download='gestion-municipal-subachoque.csv';anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),500);
 }
});

  function parseCSV(text,separator){
    let records=[],row=[],cell='',quoted=false;
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(quoted){
        if(ch==='"'&&text[i+1]==='"'){cell+='"';i++}
        else if(ch==='"')quoted=false;
        else cell+=ch;
      }else if(ch==='"')quoted=true;
      else if(ch===separator){row.push(cell);cell=''}
      else if(ch==='\n'){row.push(cell.replace(/\r$/,''));records.push(row);row=[];cell=''}
      else cell+=ch;
    }
    row.push(cell);if(row.some(x=>x.trim()))records.push(row);
    const [head,...body]=records;
    return body.map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]??''])));
  }
  const canonical=v=>norm(v).replace(/[_\s]+/g,' ').replace(/[^\w ]/g,'');
  const fieldNames={
    name:['proyecto','nombre proyecto','nombre del proyecto','objeto','nombre'],
    sector:['sector','categoria sector'],
    investment:['inversion','valor inversion','valor del proyecto','valor','presupuesto'],
    year:['ano','año','vigencia'],
    executor:['responsable de ejecucion','responsable','ejecutor'],
    status:['estado','estado proyecto'],
    model:['modelo contractual','tipo de contrato','modalidad contractual'],
    secop:['secop','enlace secop','url secop','link secop','enlace']
  };
  function normalizeRows(rows){
    return rows.map(row=>{
      if(!row||typeof row!=='object')return null;
      const get=key=>{
        const aliases=fieldNames[key].map(canonical);
        const name=Object.keys(row).find(k=>aliases.includes(canonical(k)));
        return name===undefined?'':row[name];
      };
      const name=String(get('name')).trim();if(!name)return null;
      const raw=String(get('investment')).replace(/[^\d,.-]/g,'');
      const cleaned=/^\d{1,3}([.,]\d{3})+$/.test(raw)?raw.replace(/[.,]/g,''):raw.replace(/,/g,'');
      const year=String(get('year')).match(/20\d{2}/);
      return {name,sector:String(get('sector')||'Sin clasificar'),investment:cleaned===''?null:Number(cleaned),
        year:year?Number(year[0]):null,executor:String(get('executor')||''),
        status:String(get('status')||''),model:String(get('model')||''),secop:safeLink(get('secop'))};
    }).filter(Boolean);
  }
  function applyImport(rows){
    const imported=normalizeRows(rows);
    if(imported.length<1)throw Error('No se encontraron registros válidos. Revisa los nombres de columnas.');
    records=imported;verified=true;page=0;sector='Todos';search='';
    id('gm34-search').value='';drawSectors();view();
    try{localStorage.setItem('ti-gm34-local-catalog',JSON.stringify(imported))}catch{}
  }
  async function readImport(file){
    const buffer=await file.arrayBuffer();
    if(/\.json$/i.test(file.name)){
      const j=JSON.parse(new TextDecoder().decode(buffer));
      return Array.isArray(j)?j:(j.projects||j.data||[]);
    }
    if(/\.(xlsx|xls)$/i.test(file.name)){
      if(typeof XLSX==='undefined')throw Error('El lector de Excel no está disponible. Exporta el archivo como CSV.');
      const book=XLSX.read(buffer,{type:'array'}),sheet=book.Sheets[book.SheetNames[0]];
      const rows=XLSX.utils.sheet_to_json(sheet,{defval:'',raw:false});
      const headers=XLSX.utils.sheet_to_json(sheet,{header:1,defval:''})[0]||[];
      const index=headers.findIndex(h=>fieldNames.secop.map(canonical).includes(canonical(h)));
      if(index>=0)rows.forEach((row,i)=>{const cell=sheet[XLSX.utils.encode_cell({r:i+1,c:index})];if(cell?.l?.Target)row[headers[index]]=cell.l.Target;});
      return rows;
    }
    const text=new TextDecoder().decode(buffer).replace(/^\uFEFF/,'');
    const head=text.split(/\r?\n/)[0]||'';
    return parseCSV(text,/\.tsv$/i.test(file.name)?'\t':(head.split(';').length>head.split(',').length?';':','));
  }
  id('gm34-file').addEventListener('change',async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{applyImport(await readImport(file))}
    catch(error){id('gm34-data-status').textContent='No se pudo importar: '+error.message}
    e.target.value='';
  });

id('gm34-search').addEventListener('input',e=>{search=e.target.value;page=0;view()});
id('gm34-sort').addEventListener('change',e=>{sort=e.target.value;page=0;view()});
// The full registry is optional; use validated JSON only, never placeholders.
// Deploy data/gestion-municipal-subachoque.json with all rows to activate it.
fetch('data/gestion-municipal-subachoque.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
 if(!Array.isArray(data?.projects)||data.projects.length<153)return;
 const parsed=data.projects.filter(r=>r&&typeof r.name==='string'&&r.name.trim()).map(r=>({
  name:String(r.name),sector:String(r.sector||''),entity:String(r.entity||''),
  investment:r.investment,year:r.year,executor:String(r.executor||''),
  status:String(r.status||''),model:String(r.model||''),secop:safeLink(r.secop)
 }));
 if(parsed.length<153)return;
 records=parsed;verified=true;page=0;id('gm34-native-results').hidden=false;drawSectors();view();
}).catch(()=>{});
})();