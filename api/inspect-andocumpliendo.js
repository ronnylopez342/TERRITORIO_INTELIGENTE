export default async function handler(req,res){
 const urls=['https://archivodigital.cundinamarca.gov.co/andocumpliendo/municipio/Subachoque','https://archivodigital.cundinamarca.gov.co/andocumpliendo/'];
 const out=[];
 for(const url of urls){try{
  const response=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 (compatible; TerritorioInteligente/1.0)','Accept':'text/html,application/xhtml+xml,*/*'},redirect:'follow',signal:AbortSignal.timeout(9000)});
  const body=await response.text();
  out.push({url,status:response.status,final:response.url,type:response.headers.get('content-type'),length:body.length,frame:response.headers.get('x-frame-options'),content:body.slice(0,9500)});
 }catch(error){out.push({url,error:String(error)})}}
 res.setHeader('Cache-Control','no-store');res.status(200).json(out);
}
