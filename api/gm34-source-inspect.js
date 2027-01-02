// Temporary public-source inspection: metadata only, no credentials.
export default async function handler(req,res){
  const url='https://archivodigital.cundinamarca.gov.co/andocumpliendo/municipio/Subachoque';
  try {
    const response=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(12000),headers:{'user-agent':'Mozilla/5.0 (compatible; TerritorioInteligente/1.0)','accept':'text/html,application/xhtml+xml'}});
    const body=await response.text();
    const scripts=[...body.matchAll(/<script[^>]*src=['"]([^'"]+)/ig)].map(x=>x[1]).slice(0,30);
    const links=[...body.matchAll(/<link[^>]*href=['"]([^'"]+)/ig)].map(x=>x[1]).slice(0,30);
    return res.status(200).json({status:response.status,url:response.url,length:body.length,head:body.slice(0,2400),scripts,links,contentType:response.headers.get('content-type'),xframe:response.headers.get('x-frame-options'),csp:response.headers.get('content-security-policy')});
  }catch(e){return res.status(200).json({error:String(e),stack:''})}
}