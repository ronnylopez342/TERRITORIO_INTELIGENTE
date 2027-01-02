// Temporary inspector for the fixed public Ando Cumpliendo JS bundle.
export default async function handler(req,res){
 const assets={
 main:'main-JV65MUD5.js',
 chunk1:'chunk-7CSILJDZ.js',
 chunk2:'chunk-LMHVDDAW.js',
 chunk3:'chunk-TFBZP7A5.js',
 html:'municipio/Subachoque',
 municipio:'chunk-ZSDMHP7M.js',
 home:'chunk-PL5CF3G7.js',
 service:'chunk-ET35ECAL.js',
 projects:'projects',
 sectorlist:'sectorlist'
 };
 const key=String(req.query.file||'main');
 if(!assets[key])return res.status(400).json({error:'Invalid asset'});
 const url=key==='projects'?'https://mecomprometoa.cundinamarca.gov.co/api/public/proyectos-por-municipio?municipio=SUBACHOQUE':key==='sectorlist'?'https://mecomprometoa.cundinamarca.gov.co/api/public/sectores-por-municipio?municipio=SUBACHOQUE':'https://archivodigital.cundinamarca.gov.co/andocumpliendo/'+assets[key];
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(15000)});
  const body=await r.text();
  if(key==='projects'||key==='sectorlist'){
   let data;try{data=JSON.parse(body)}catch{return res.status(200).json({file:key,status:r.status,length:body.length,body:body.slice(0,2000)})}
   const records=Array.isArray(data)?data:(Array.isArray(data?.data)?data.data:Array.isArray(data?.proyectos)?data.proyectos:[]);
   return res.status(200).json({file:key,status:r.status,length:body.length,rootKeys:Object.keys(data||{}).slice(0,25),isArray:Array.isArray(data),items:records.length,examples:records.slice(0,3),tail:records.slice(-1),preview:records.length?null:JSON.stringify(data).slice(0,2400)});
  }
  const pat=/(https?:\/\/[^"'\x60\s\\<>]{6,180}|api\/[a-zA-Z][\w\/?=&.-]{2,160}|(?<![a-zA-Z])(?:proyectos?|secop|municipios?|inversiones?|endpoint|baseurl|graphql|apiUrl|httpClient|assets\/data|\.json\b))/gi;
  const needles=['proyectos','proyecto','secop','httpclient','endpoint','baseurl','municipio','api/','supabase','/v1/','/v2/','.json'];
  const urls=[...new Set([...body.matchAll(/https?:\/\/[^"' \x60<>)\\]{6,220}/gi)].map(x=>x[0]))].slice(0,65);
  const matches=[];
  for(const n of needles){
   let pos=0,k=0;while((pos=body.toLowerCase().indexOf(n,pos))>=0 && k<18){matches.push({term:n,index:pos,text:body.slice(Math.max(0,pos-155),Math.min(body.length,pos+280))});pos+=n.length;k++}
  }
  const start=Math.max(0,Math.min(body.length-1,Number(req.query.start)||0));
  const length=Math.max(0,Math.min(4000,Number(req.query.length)||0));
  return res.status(200).json({file:key,status:r.status,length:body.length,head:body.slice(0,500),urls,matches,segment:length?body.slice(start,start+length):undefined});
 }catch(e){return res.status(200).json({error:String(e),file:key})}
}