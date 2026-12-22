/* Self-contained, offline-capable PDF exporter for Data Subachoque indicator
 * sheets. No CDN/library, tracking, external service, or fabricated values.
 * Latin-1/WinAnsi Helvetica fonts permit Spanish accented texts.
 */
window.TIDataPdf=(()=>{
 'use strict';
 const W=595,H=842,M=35;
 const format=n=>new Intl.NumberFormat('es-CO',{maximumFractionDigits:2}).format(n);
 const clean=s=>String(s??'').replace(/[\u2000-\u200f\u2028-\u202f]/g,' ').replace(/\s+/g,' ').trim();
 const sanitize=s=>clean(s).replace(/[^\x20-\x7e\u00a0-\u00ff\u20ac\u2013\u2014\u2018\u2019\u201c\u201d]/g,'?');
 const bytes=s=>{
  const map={0x20ac:128,0x2013:150,0x2014:151,0x2018:145,0x2019:146,0x201c:147,0x201d:148};
  return Uint8Array.from(Array.from(s,ch=>{const n=ch.charCodeAt(0);return map[n]??(n<=255?n:63)}));
 };
 const literal=s=>sanitize(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
 const color=(r,g,b)=>[r/255,g/255,b/255].map(v=>v.toFixed(3)).join(' ');
 const navy=color(10,42,60),teal=color(19,111,130),gray=color(77,110,129),white='1 1 1',green=color(25,130,84);
 const colors=[teal,green,color(36,139,179)];
 class Page{
  constructor(){this.ops=[];this.y=H-35;this.pageNo=0;}
  fill(x,y,w,h,c){this.ops.push(c+' rg '+x.toFixed(2)+' '+y.toFixed(2)+' '+w.toFixed(2)+' '+h.toFixed(2)+' re f');}
  strokeLine(x1,y1,x2,y2,c=gray,w=.65){
   this.ops.push(c+' RG '+w+' w '+x1.toFixed(2)+' '+y1.toFixed(2)+' m '+x2.toFixed(2)+' '+y2.toFixed(2)+' l S');
  }
  text(x,y,s,size=10,bold=false,c=navy){
   const line=literal(s);
   this.ops.push(c+' rg BT /F'+(bold?'2':'1')+' '+size+' Tf '+x.toFixed(2)+' '+y.toFixed(2)+' Td ('+line+') Tj ET');
  }
  wrap(s,width,size=10,bold=false){
   const maxChars=Math.max(12,Math.floor(width/(size*(bold?.60:.54))));
   const out=[];let line='';
   for(const word of sanitize(s).split(/\s+/)){
    if(!word)continue;
    if((line?line.length+1:0)+word.length<=maxChars){
     line+=(line?' ':'')+word;continue;
    }
    if(line){out.push(line);line='';}
    if(word.length>maxChars){
     for(let i=0;i<word.length;i+=maxChars)out.push(word.slice(i,i+maxChars));
    }else line=word;
   }
   if(line)out.push(line);
   return out.length?out:['No consignado'];
  }
  paragraph(s,x,width,size=10,step=14,c=navy){
   const lines=this.wrap(s,width,size);
   for(const line of lines){
    this.ensure(step+M);
    this.text(x,this.y,line,size,false,c);this.y-=step;
   }
  }
  ensure(yLimit){
   if(this.y<yLimit)nextPage();
  }
  finish(){return this.ops.join('\n')+'\n';}
 }
 const pages=[];let page;
 function nextPage(){
  page=new Page();page.pageNo=pages.length+1;pages.push(page);
  page.fill(0,H-8,W,8,navy);
  page.fill(M,H-27,20,4,teal);page.fill(M+23,H-27,20,4,green);
  page.y=H-48;
 }

 const pale=color(233,246,249),pale2=color(247,251,252),lightline=color(205,225,231);
 function section(title){
  page.ensure(100);
  page.y-=18;
  page.fill(M,page.y-5,4,20,teal);
  page.text(M+14,page.y,title.toLocaleUpperCase('es-CO'),12,true,navy);
  page.y-=27;
 }
 function field(label,value,index=0){
  const v=clean(value)||'No consignado en la ficha';
  const width=W-2*M,labelW=167,bodyW=width-labelW;
  const labels=page.wrap(label,labelW-18,8.8,true);
  const lines=page.wrap(v,bodyW-22,9.1,false);
  const step=13.3;
  const h=Math.max(34,Math.max(labels.length,lines.length)*step+19);
  page.ensure(h+52);
  const bottom=page.y-h;
  page.fill(M,bottom,width,h,index%2?pale2:pale);
  page.fill(M,bottom,labelW,h,color(219,239,244));
  page.strokeLine(M,bottom,W-M,bottom,lightline,.6);
  labels.forEach((t,i)=>page.text(M+10,page.y-17-i*step,t,8.8,true,navy));
  lines.forEach((t,i)=>page.text(M+labelW+11,page.y-17-i*step,t,9.1,false,navy));
  page.y=bottom;
 }
 function info(r,series){
  const unit=clean(r.meta?.unit||'');
  const vals=(series?.points||[]).map(x=>+x[1]).filter(Number.isFinite);
  const isPct=/%|porcentaje/i.test(unit)&&vals.length>0&&vals.every(x=>Math.abs(x)<=2);
  const isMoney=/pesos|cop|monetari/i.test(unit);
  return {unit:isPct?'%':unit||'Unidades',mult:isPct?100:1,isPct,isMoney};
 }
 function annualValues(r,series){
  const u=info(r,series);
  const p=(series?.points||[]).map(([yr,raw])=>({year:+yr,value:+raw}))
    .filter(x=>Number.isFinite(x.year)&&Number.isFinite(x.value))
    .sort((a,b)=>a.year-b.year);
  p.forEach(x=>{x.value*=u.mult});
  return {p,u};
 }
 function formValue(value,u){
  return (u.isMoney?'$ ':'')+new Intl.NumberFormat('es-CO',{maximumFractionDigits:10}).format(value)+(u.isPct?' %':'');
 }
 function drawChart(r,series){
  if(!series){page.paragraph('Sin serie anual disponible.',M,W-2*M,9,14,gray);return}
  const {p,u}=annualValues(r,series);
  if(!p.length){page.paragraph('Sin valores numéricos publicables.',M,W-2*M,9,14,gray);return}
  // Siempre un bloque completo por página: gráfica y ejes juntos.
  page.ensure(278);
  const plot={x:M+117,y:page.y-222,w:W-2*M-133,h:177};
  const score=/escala (?:de )?0 a 100\b/i.test(r.meta?.definition||'');
  const values=p.map(q=>q.value),vMax=Math.max(...values);
  const currencyTicks=u.isMoney&&vMax>=1e10&&values.every(v=>v>=0);
  const max=currencyTicks?Math.ceil(vMax/5e9)*5e9:TIData.zeroBasedAxis(values,score||u.isPct?100:0).max;
  const min=currencyTicks?0:TIData.zeroBasedAxis(values,score||u.isPct?100:0).min;
  const ticks=currencyTicks?Array.from({length:Math.round(max/5e9)+1},(_,i)=>i*5e9):TIData.zeroBasedAxis(values,score||u.isPct?100:0).ticks;
  const first=p[0].year,last=p[p.length-1].year;
  const sx=yr=>first===last?plot.x+plot.w/2:plot.x+(yr-first)/(last-first)*plot.w;
  const sy=v=>plot.y+(v-min)/(max-min||1)*plot.h;
  ticks.forEach(t=>{
    const y=sy(t);
    page.strokeLine(plot.x,y,plot.x+plot.w,y,lightline,t===0?1:.55);
    // Eje monetario con separador de miles, sin sufijos ambiguos.
    const lab=formValue(t,u);
    page.text(M+2,y-2,lab,7.25,false,gray);
  });
  for(let i=0;i<p.length;i++){
    const x=sx(p[i].year),y=sy(p[i].value);
    if(i)page.strokeLine(sx(p[i-1].year),sy(p[i-1].value),x,y,teal,2.4);
    page.fill(x-3.3,y-3.3,6.6,6.6,green);
    if(p.length<=13)page.text(x-10.5,plot.y-17,String(p[i].year),7.25,false,navy);
  }
  page.text(plot.x+plot.w/2-25,plot.y-38,'Vigencia',9,true,navy);
  page.y=plot.y-56;
 }
 function yearTable(r,series){
  const {p,u}=annualValues(r,series);
  if(!p.length)return;
  section('Serie de valores registrados');
  const gap=12,colW=(W-2*M-gap)/2,rowH=24;
  const perColumn=Math.ceil(p.length/2);
  const h=(perColumn+1)*rowH+10;
  page.ensure(h+65);
  for(let side=0;side<2;side++){
    const x=M+side*(colW+gap),records=p.slice(side*perColumn,(side+1)*perColumn);
    const top=page.y;
    page.fill(x,top-rowH,colW,rowH,navy);
    page.text(x+10,top-16,'Vigencia',9,true,white);
    page.text(x+72,top-16,'Valor registrado',9,true,white);
    records.forEach((q,i)=>{
      const y=top-(i+2)*rowH;
      page.fill(x,y,colW,rowH,i%2?pale2:pale);
      page.text(x+10,y+8,String(q.year),9.2,true,navy);
      page.text(x+72,y+8,formValue(q.value,u),9.2,false,navy);
    });
  }
  page.y-=h+10;
 }
 function download(r,series,analysis,findings,facts,description){
  if(!r?.available)throw Error('No hay datos publicables para generar el PDF.');
  pages.length=0;nextPage();
  // Cabecera institucional con jerarquía clara y contenido respirado.
  page.fill(0,H-117,W,81,navy);
  page.fill(M,H-56,28,4,color(250,203,43));
  page.text(M,H-73,'TERRITORIO INTELIGENTE / DATA SUBACHOQUE',10,true,white);
  page.text(M,H-97,'FICHA MUNICIPAL DE INDICADORES',16,true,white);
  page.y=H-140;
  page.text(M,page.y,'INDICADOR  /  '+clean(r.graphCode),10,true,teal);
  page.y-=25;
  for(const line of page.wrap(clean(r.name),W-2*M,17,true)){
    page.ensure(90);page.text(M,page.y,line,17,true,navy);page.y-=23;
  }
  page.y-=4;
  if(clean(description)){
    page.paragraph(description,M,W-2*M,10,15.5,gray);
    page.y-=10;
  }
  const cards=Array.isArray(facts)?facts.slice(0,3):[];
  if(cards.length){
    const gap=10,cardW=(W-2*M-gap*(cards.length-1))/cards.length,cardH=99;
    page.ensure(cardH+55);
    const top=page.y;
    cards.forEach((fact,i)=>{
      const x=M+i*(cardW+gap);
      page.fill(x,top-cardH,cardW,cardH,pale);
      page.fill(x,top-4,cardW,4,i===0?teal:i===1?green:color(242,187,50));
      const labels=page.wrap(fact.label||'',cardW-20,8.4,true).slice(0,2);
      const values=page.wrap(fact.value||'Sin dato',cardW-20,12.5,true).slice(0,2);
      const annotations=page.wrap(fact.note||'',cardW-20,7.7).slice(0,2);
      labels.forEach((v,j)=>page.text(x+10,top-24-j*12,v,8.4,true,teal));
      values.forEach((v,j)=>page.text(x+10,top-54-j*15,v,12.5,true,navy));
      annotations.forEach((v,j)=>page.text(x+10,top-80-j*10,v,7.7,false,gray));
    });
    page.y-=cardH+14;
  }
  const m=series||r.series?.find(v=>v.points?.length);
  page.ensure(328);
  section('Evolución del indicador');
  drawChart(r,m);
  // El detalle en cifras exactas se presenta aparte de la gráfica:
  // evita etiquetas amontonadas sobre los puntos.
  const values=m?.points?.length||0;
  if(values){
    const h=(Math.ceil(values/2)+1)*24+10;
    page.ensure(h+95);
    yearTable(r,m);
  }
  // Continuar después de la tabla si cabe; evitar una página casi vacía
  // dedicada exclusivamente a los años y otra a las interpretaciones.
  page.ensure(130);
  section('Interpretación analítica');
  page.paragraph(analysis||'La información permite describir los valores registrados, sin atribuir causas.',M,W-2*M,10,16,navy);
  page.y-=14;
  if(findings?.length){
    section('Interpretación técnica y metodológica');
    for(const statement of findings.filter(x=>clean(x)).slice(0,9)){
      page.ensure(70);
      page.fill(M,page.y-4,5,5,teal);
      page.paragraph(statement,M+14,W-2*M-14,9.6,15,navy);
      page.y-=13;
    }
  }
  // La ficha técnica tiene tabla dinámica y saltos de página entre filas.
  nextPage();
  section('Ficha técnica del indicador');
  const meta=r.meta||{};
  const fields=[
   ['Nombre del indicador',r.name],
   ['Código de gráfica',r.graphCode],
   ['Definición',meta.definition],['Objetivo',meta.objective],
   ['Unidad de medida',meta.unit],['Fórmula',meta.formula],
   ['Periodicidad',meta.periodicity],['Fuente de información',meta.source],
   ['Entidad responsable',meta.sourceEntity],['Responsable del dato',meta.responsible],
   ['Metodología',meta.methodology],['Año de actualización',meta.updated],
   ['Observaciones',meta.observations],
   ['Aclaración metodológica',meta.technicalAnalysis]
  ].filter(([,v])=>clean(v));
  fields.forEach(([label,value],i)=>field(label,value,i));
  page.y-=18;
  page.ensure(90);
  page.paragraph('Nota: los valores se presentan según la ficha original. Los registros ausentes no se reemplazan por estimaciones.',M,W-2*M,8.5,13,gray);
  // Footer is added after all pages are known.
  for(let i=0;i<pages.length;i++){
   const p=pages[i];p.strokeLine(M,26,W-M,26,color(218,229,237),.7);
   p.text(M,14,'Territorio Inteligente  |  '+clean(r.graphCode),7,false,gray);
   p.text(W-86,14,'Página '+(i+1)+' de '+pages.length,7,false,gray);
  }
  // Construct a minimal valid PDF with standard WinAnsi fonts (no external assets).
  const objects=[null,
   '<< /Type /Catalog /Pages 2 0 R >>',
   '<< /Type /Pages /Kids ['+pages.map((p,i)=>(5+i*2)+' 0 R').join(' ')+'] /Count '+pages.length+' >>',
   '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
   '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  for(let i=0;i<pages.length;i++){
   const no=5+i*2,cn=no+1,str=pages[i].finish();
   objects[no]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+cn+' 0 R >>';
   objects[cn]='<< /Length '+bytes(str).length+' >>\nstream\n'+str+'endstream';
  }
  const parts=[],offsets=[0];let pos=0;
  const write=s=>{const a=bytes(s);parts.push(a);pos+=a.length;};
  write('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  for(let i=1;i<objects.length;i++){
   offsets[i]=pos;write(i+' 0 obj\n'+objects[i]+'\nendobj\n');
  }
  const ref=pos;write('xref\n0 '+objects.length+'\n0000000000 65535 f \n');
  for(let i=1;i<objects.length;i++)write(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
  write('trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+ref+'\n%%EOF\n');
  const blob=new Blob(parts,{type:'application/pdf'});
  const url=URL.createObjectURL(blob),anchor=document.createElement('a');
  const filename='Data-Subachoque-'+clean(r.graphCode)+'-'+clean(r.name).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,72)+'.pdf';
  anchor.href=url;anchor.download=filename;anchor.style.display='none';
  document.body.appendChild(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2500);
  return {filename,bytes:blob.size,pages:pages.length};
 }
 return {download};
})();
