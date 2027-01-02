export default async function handler(req,res){
 const base='https://archivodigital.cundinamarca.gov.co/andocumpliendo/';
 const response=await fetch(base+'municipio/Subachoque',{signal:AbortSignal.timeout(12000)});
 const html=await response.text();
 const scripts=[...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)].map(m=>m[1]);
 const styles=[...html.matchAll(/<link\b[^>]*\bhref=["']([^"']+\.css[^"']*)["']/g)].map(m=>m[1]);
 const assets=[...new Set([...html.matchAll(/(?:main|polyfills|runtime|styles|chunk)-[A-Za-z0-9_-]+\.(?:js|css)/g)].map(m=>m[0]))];
 res.setHeader('Cache-Control','no-store');res.status(200).json({status:response.status,scripts,styles,assets,tail:html.slice(-4200)});
}
