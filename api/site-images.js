"use strict";

const MAX_IMAGE_BYTES=3*1024*1024;
const MIME_TYPES={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
const DEFAULT_SUPABASE_URL="https://nlhbedssakkafrvvbqyt.supabase.co";
const BUCKET="ti-site-images";
const OVERRIDES_TABLE="site_image_overrides";

class HttpError extends Error{
  constructor(status,message){super(message);this.status=status;}
}

function settingsFromEnv(){
  return{
    url:(process.env.TI_SUPABASE_URL||DEFAULT_SUPABASE_URL).replace(/\/+$/,""),
    anonKey:process.env.SUPABASE_ANON_KEY||"",
    serviceKey:process.env.SUPABASE_SERVICE_ROLE_KEY||"",
    admins:(process.env.TI_IMAGE_ADMIN_EMAILS||"").split(",").map(value=>value.trim().toLowerCase()).filter(Boolean),
    bucket:BUCKET
  };
}

function json(res,status,body){
  res.setHeader("Cache-Control","no-store");
  return res.status(status).json(body);
}

function parseBody(req){
  if(req.body&&typeof req.body==="object"&&!Buffer.isBuffer(req.body))return req.body;
  try{return JSON.parse(Buffer.isBuffer(req.body)?req.body.toString("utf8"):String(req.body||"{}"));}
  catch{throw new HttpError(400,"La solicitud no tiene un formato válido.");}
}

function requireServiceConfig(settings){
  if(!settings.serviceKey)throw new HttpError(503,"El almacenamiento de fotos no está configurado en el servidor.");
}

function serviceHeaders(settings,extra={}){
  return{apikey:settings.serviceKey,Authorization:"Bearer "+settings.serviceKey,...extra};
}

async function responseJson(response){
  try{return await response.json();}
  catch{return null;}
}

async function authenticateAdmin(settings,token){
  if(!settings.anonKey)throw new HttpError(503,"El acceso privado de fotos no está configurado en el servidor.");
  if(!settings.admins.length)throw new HttpError(503,"No hay administradores autorizados para publicar fotos.");
  if(typeof token!=="string"||!token)throw new HttpError(401,"Inicia sesión para publicar fotos.");
  const response=await fetch(settings.url+"/auth/v1/user",{
    headers:{apikey:settings.anonKey,Authorization:"Bearer "+token},
    signal:AbortSignal.timeout(12000)
  });
  if(!response.ok)throw new HttpError(401,"La sesión expiró o no es válida. Inicia sesión de nuevo.");
  const user=await responseJson(response);
  const email=typeof user?.email==="string"?user.email.trim().toLowerCase():"";
  if(!email||!settings.admins.includes(email))throw new HttpError(403,"Esta cuenta no está autorizada para publicar fotos.");
  return user;
}

async function login(settings,body){
  if(!settings.anonKey)throw new HttpError(503,"El acceso privado de fotos no está configurado en el servidor.");
  const email=typeof body.email==="string"?body.email.trim():"";
  const password=typeof body.password==="string"?body.password:"";
  if(email.length>254||password.length<1||password.length>1024)throw new HttpError(400,"Revisa el correo y la contraseña.");
  const response=await fetch(settings.url+"/auth/v1/token?grant_type=password",{
    method:"POST",
    headers:{apikey:settings.anonKey,"Content-Type":"application/json"},
    body:JSON.stringify({email,password}),
    signal:AbortSignal.timeout(12000)
  });
  const result=await responseJson(response);
  if(!response.ok||typeof result?.access_token!=="string")throw new HttpError(401,"No fue posible iniciar sesión. Verifica las credenciales de administrador.");
  const user=await authenticateAdmin(settings,result.access_token);
  return{accessToken:result.access_token,expiresIn:result.expires_in,user:{email:user.email}};
}

function validImageBytes(buffer,mime){
  if(mime==="image/jpeg")return buffer.length>=3&&buffer[0]===0xff&&buffer[1]===0xd8&&buffer[2]===0xff;
  if(mime==="image/png")return buffer.length>=8&&buffer.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]));
  return mime==="image/webp"&&buffer.length>=12&&buffer.toString("ascii",0,4)==="RIFF"&&buffer.toString("ascii",8,12)==="WEBP";
}

function decodeImage(dataUrl,mime){
  if(!Object.hasOwn(MIME_TYPES,mime)||typeof dataUrl!=="string")throw new HttpError(400,"Usa una imagen JPG, PNG o WebP.");
  const match=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if(!match||match[1]!==mime||match[2].length>Math.ceil(MAX_IMAGE_BYTES*4/3)+4)throw new HttpError(400,"El archivo de imagen no es válido o supera 3 MB.");
  const bytes=Buffer.from(match[2],"base64");
  if(!bytes.length||bytes.length>MAX_IMAGE_BYTES||!validImageBytes(bytes,mime))throw new HttpError(400,"El contenido no coincide con una imagen JPG, PNG o WebP válida de hasta 3 MB.");
  return bytes;
}

async function getOverrides(settings){
  requireServiceConfig(settings);
  const response=await fetch(settings.url+"/rest/v1/"+OVERRIDES_TABLE+"?select=id,storage_path,updated_at",{
    headers:serviceHeaders(settings,{Accept:"application/json"}),
    signal:AbortSignal.timeout(12000)
  });
  if(!response.ok){
    const detail=await responseJson(response);
    if(response.status===404&&["42P01","PGRST205"].includes(detail?.code)){
      return{configured:false,error:"Ejecuta supabase/site-image-publishing.sql para crear el catálogo de fotos.",images:{}};
    }
    console.error("[site-images] No se pudieron consultar las fotos publicadas:",response.status);
    throw new HttpError(503,"No se pudo consultar el catálogo de fotos. Verifica la configuración de Supabase.");
  }
  const rows=await responseJson(response);
  if(!Array.isArray(rows))throw new HttpError(502,"Supabase devolvió un catálogo de fotos inválido.");
  const images={};
  for(const row of rows){
    if(!/^img-[a-f0-9]{16}$/.test(row.id)||!/^images\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(row.storage_path))continue;
    images[row.id]={
      url:settings.url+"/storage/v1/object/public/"+settings.bucket+"/"+row.storage_path,
      updatedAt:row.updated_at
    };
  }
  return images;
}

async function uploadImage(settings,body,token){
  requireServiceConfig(settings);
  if(!settings.anonKey)throw new HttpError(503,"El acceso privado de fotos no está configurado en el servidor.");
  if(!/^img-[a-f0-9]{16}$/.test(body.id||""))throw new HttpError(400,"La identificación de la foto no es válida.");
  const mime=body.mime;
  const bytes=decodeImage(body.dataUrl,mime);
  await authenticateAdmin(settings,token);

  const extension=MIME_TYPES[mime];
  const objectPath="images/"+crypto.randomUUID()+"."+extension;
  const storageUrl=settings.url+"/storage/v1/object/"+settings.bucket+"/"+objectPath;
  const uploaded=await fetch(storageUrl,{
    method:"POST",
    headers:serviceHeaders(settings,{
      "Content-Type":mime,
      "Cache-Control":"public, max-age=31536000, immutable",
      "x-upsert":"false"
    }),
    body:bytes,
    signal:AbortSignal.timeout(20000)
  });
  if(!uploaded.ok){
    console.error("[site-images] Supabase Storage rechazó una imagen:",uploaded.status);
    throw new HttpError(502,"No se pudo guardar la imagen en el almacenamiento. Verifica el bucket.");
  }

  const savedAt=new Date().toISOString();
  const tableUrl=settings.url+"/rest/v1/"+OVERRIDES_TABLE+"?on_conflict=id";
  const saved=await fetch(tableUrl,{
    method:"POST",
    headers:serviceHeaders(settings,{
      "Content-Type":"application/json",
      Prefer:"resolution=merge-duplicates,return=minimal"
    }),
    body:JSON.stringify({id:body.id,storage_path:objectPath,updated_at:savedAt}),
    signal:AbortSignal.timeout(12000)
  });
  if(!saved.ok){
    console.error("[site-images] No se pudo registrar la foto publicada:",saved.status);
    const cleanup=await fetch(settings.url+"/storage/v1/object/"+settings.bucket,{
      method:"DELETE",
      headers:serviceHeaders(settings,{"Content-Type":"application/json"}),
      body:JSON.stringify({prefixes:[objectPath]}),
      signal:AbortSignal.timeout(12000)
    });
    if(!cleanup.ok)console.error("[site-images] No se pudo retirar el archivo sin publicar:",cleanup.status);
    throw new HttpError(503,"La imagen se cargó, pero no se pudo registrar su publicación. El catálogo anterior se conserva.");
  }
  return{
    id:body.id,
    image:{url:settings.url+"/storage/v1/object/public/"+settings.bucket+"/"+objectPath,updatedAt:savedAt}
  };
}

export default async function handler(req,res){
  const settings=settingsFromEnv();
  if(req.method==="GET"){
    if(!settings.serviceKey)return json(res,200,{configured:false,error:"El almacenamiento de fotos no está configurado en el servidor.",images:{}});
    try{
      const result=await getOverrides(settings);
      return json(res,200,result.configured===false?result:{images:result});
    }
    catch(error){
      const status=error instanceof HttpError?error.status:502;
      if(!(error instanceof HttpError))console.error("[site-images] Error consultando las fotos publicadas:",error.message);
      return json(res,status,{error:error instanceof HttpError?error.message:"No fue posible consultar las fotos publicadas."});
    }
  }
  if(req.method!=="POST"){
    res.setHeader("Allow","GET, POST");
    return json(res,405,{error:"Método no permitido."});
  }
  let body;
  try{body=parseBody(req);}
  catch(error){return json(res,error.status||400,{error:error.message});}
  try{
    if(body.action==="login")return json(res,200,await login(settings,body));
    if(body.action==="publish"){
      const authorization=req.headers?.authorization||req.headers?.Authorization||"";
      const token=/^Bearer\s+(.+)$/i.exec(authorization)?.[1];
      return json(res,200,await uploadImage(settings,body,token));
    }
    return json(res,400,{error:"Acción no válida."});
  }catch(error){
    const status=error instanceof HttpError?error.status:502;
    if(!(error instanceof HttpError))console.error("[site-images] Error de publicación:",error.message);
    return json(res,status,{error:error instanceof HttpError?error.message:"No fue posible publicar la imagen. Inténtalo nuevamente."});
  }
}

export const config={api:{bodyParser:{sizeLimit:"4.5mb"}}};
