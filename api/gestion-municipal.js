// Public, read-only integration with the exact endpoint used by Ando Cumpliendo.
// No fabricated entries, no governor media, no entity displayed in the UI.
const SOURCE = 'https://mecomprometoa.cundinamarca.gov.co/api/public/proyectos-por-municipio?municipio=SUBACHOQUE';
const PRIORITIES=['ICCU','IDACO','SALUD','EDUCACION','AGROCAMPESINADO','ACODER','BIENESTAR VERDE','EPC','IDECUT','INDEPORTES','MINAS','VIVIENDA','DE LO SOCIAL Y LA FAMILIA','UAEGRD','MUJER','TRANSFORMACION DIGITAL','CIENCIA','IPYBAC','GOBIERNO'];
const sectorForEntity=value=>{
 const e=String(value||'').toUpperCase().trim();
 if(['ICCU','IDACO','FERREA','MOVILIDAD','VIVIENDA'].includes(e))return 'Infraestructura y vías';
 if(['EPC','MINAS'].includes(e))return 'Servicios Públicos';
 if(e==='SALUD')return 'Salud';
 if(e==='EDUCACION')return 'Educación';
 if(e==='GOBIERNO')return 'Seguridad';
 if(['ACODER','AGROCAMPESINADO','CIENCIA','TRANSFORMACION DIGITAL'].includes(e))return 'Competitividad';
 if(['GENERAL','DE LO SOCIAL Y LA FAMILIA','IDECUT','INDEPORTES','MUJER','PENSIONES','BENEFICENCIA','CORPORACION SOCIAL'].includes(e))return 'Social';
 if(['BIENESTAR VERDE','UAEGRD','IPYBAC','CATASTRO','PROSPECTIVA'].includes(e))return 'Bienestar Verde';
 return 'Social';
};
function validLink(raw){
 try{const url=new URL(String(raw||'').trim());return ['http:','https:'].includes(url.protocol)?url.href:''}catch{return ''}
}
function mapProject(row){
 const entity=String(row.entidad||'').toUpperCase().trim();
 const title=(entity==='ICCU'||entity==='IDECUT'?row.objeto_documento:row.detalle_especifico)||row.objeto_documento||row.detalle_especifico||row.compromiso_especifico||'Proyecto sin título registrado';
 const val=row.valor_documento;
 const invested=val==null||String(val).trim()===''?null:Number(val);
 const rawYear=row['año_inversion'];
 const year=rawYear==null||String(rawYear).trim()===''?null:Number.parseInt(String(rawYear),10);
 return {
  id:row.id,
  proyecto:String(title).trim(),
  sector:sectorForEntity(entity),
  inversion:Number.isFinite(invested)?invested:null,
  anio:Number.isFinite(year)?year:null,
  responsable:String(row.responsable_ejecucion||'Gobernación').trim(),
  estado:String(row.estado||'Sin dato').trim(),
  modelo:String(row.tipo_documento||'Contrato directo').trim(),
  secop:validLink(row.link_secop)
 };
}
export default async function handler(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Método no permitido'})}
 try{
  const upstream=await fetch(SOURCE,{signal:AbortSignal.timeout(20000),headers:{'Accept':'application/json'}});
  if(!upstream.ok)throw Error('Fuente pública respondió '+upstream.status);
  const data=await upstream.json();
  if(!Array.isArray(data))throw Error('Respuesta no es un listado');
  // Same inclusion and ordering rules as the official Angular municipality page.
  const projects=data.filter(item=>item.valor_documento!=0||item.estado==='COMPLETADO').sort((a,b)=>{
   const ea=String(a.entidad||'').toUpperCase(),eb=String(b.entidad||'').toUpperCase();
   const ia=PRIORITIES.indexOf(ea),ib=PRIORITIES.indexOf(eb);
   if(ia!==-1&&ib!==-1&&ia!==ib)return ia-ib;
   if(ia!==-1&&ib===-1)return -1;
   if(ib!==-1&&ia===-1)return 1;
   if(ea!==eb)return ea.localeCompare(eb,'es');
   return Number(b.valor_documento||0)-Number(a.valor_documento||0);
  }).map(mapProject);
  res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=600');
  return res.status(200).json({ok:true,municipio:'Subachoque',origen:'Ando Cumpliendo - Gobernación de Cundinamarca',consultadoEn:new Date().toISOString(),registrosOrigen:data.length,total:projects.length,proyectos:projects});
 }catch(error){
  res.setHeader('Cache-Control','no-store');
  return res.status(503).json({ok:false,error:'No se pudo obtener el catálogo actualizado de la Gobernación'});
 }
}