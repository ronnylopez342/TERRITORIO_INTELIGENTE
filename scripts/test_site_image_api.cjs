'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const sourcePath=path.resolve(__dirname,'../api/site-images.js');
let source=fs.readFileSync(sourcePath,'utf8')
 .replace('export default async function handler','async function handler')
 .replace('export const config=','const config=');
source+='\n globalThis.__handler=handler; globalThis.__config=config;';
const state={email:'admin@example.org',calls:[],tableMissing:false};
const env={
 TI_SUPABASE_URL:'https://test-project.supabase.co',
 SUPABASE_ANON_KEY:'anon-test',
 SUPABASE_SERVICE_ROLE_KEY:'server-only-test',
 TI_IMAGE_ADMIN_EMAILS:'admin@example.org'
};
function response(status,body){
 return{ok:status>=200&&status<300,status,json:async()=>body,text:async()=>JSON.stringify(body)};
}
async function fakeFetch(url,options={}){
 const parsed=new URL(url);
 state.calls.push({url:parsed.href,method:options.method||'GET',headers:options.headers||{},body:options.body});
 if(parsed.pathname.endsWith('/auth/v1/token'))return response(200,{access_token:'user-access-test',expires_in:3600});
 if(parsed.pathname.endsWith('/auth/v1/user'))return response(200,{email:state.email});
 if(parsed.pathname.includes('/storage/v1/object/ti-site-images/images/'))return response(200,{});
 if(parsed.pathname.endsWith('/rest/v1/site_image_overrides')&&options.method==='POST')return response(201,[]);
 if(parsed.pathname.endsWith('/rest/v1/site_image_overrides')&&state.tableMissing)return response(404,{code:'PGRST205'});
 if(parsed.pathname.endsWith('/rest/v1/site_image_overrides'))return response(200,[{
  id:'img-0123456789abcdef',
  storage_path:'images/00000000-0000-4000-8000-000000000001.jpg',
  updated_at:'2026-12-19T12:00:00.000Z'
 }]);
 throw new Error('Unexpected mocked request: '+parsed.href);
}
const context={
 Buffer,
 AbortSignal,
 Date,
 Object,
 String,
 Error,
 URL,
 process:{env},
 crypto:{randomUUID:()=> '00000000-0000-4000-8000-000000000002'},
 fetch:fakeFetch,
 console:{error(){}}
};
vm.runInNewContext(source,context,{filename:sourcePath});
const handler=context.__handler;
function run(method,body,headers={}){
 const res={
  headers:{},
  statusCode:200,
  setHeader(name,value){this.headers[name]=value;},
  status(value){this.statusCode=value;return this;},
  json(value){this.body=value;return this;},
  end(value){this.body=value;return this;}
 };
 return Promise.resolve(handler({method,body,headers},res)).then(()=>res);
}

async function main(){
 const listed=await run('GET');
 assert.equal(listed.statusCode,200);
 assert.equal(listed.body.images['img-0123456789abcdef'].url,'https://test-project.supabase.co/storage/v1/object/public/ti-site-images/images/00000000-0000-4000-8000-000000000001.jpg');
 assert.equal(listed.headers['Cache-Control'],'no-store');

 const serviceKey=env.SUPABASE_SERVICE_ROLE_KEY;
 env.SUPABASE_SERVICE_ROLE_KEY='';
 const notConfigured=await run('GET');
 assert.equal(notConfigured.statusCode,200,'An unconfigured image editor must not break public pages.');
 assert.equal(notConfigured.body.configured,false);
 assert.equal(Object.keys(notConfigured.body.images).length,0);
 env.SUPABASE_SERVICE_ROLE_KEY=serviceKey;
 state.tableMissing=true;
 const missingTable=await run('GET');
 assert.equal(missingTable.statusCode,200);
 assert.equal(missingTable.body.configured,false);
 assert.match(missingTable.body.error,/site-image-publishing\.sql/);
 state.tableMissing=false;

 const login=await run('POST',{action:'login',email:'admin@example.org',password:'correct'});
 assert.equal(login.statusCode,200);
 assert.equal(login.body.accessToken,'user-access-test');
 assert.equal(JSON.stringify(login.body).includes('server-only-test'),false);

 const png=Buffer.from('89504e470d0a1a0a00000000','hex');
 const denied=await run('POST',{action:'publish',id:'img-0123456789abcdef',mime:'image/png',dataUrl:'data:image/png;base64,'+png.toString('base64')});
 assert.equal(denied.statusCode,401,'Publishing must require an authenticated bearer token.');

 state.email='visitor@example.org';
 const unauthorized=await run('POST',{action:'publish',id:'img-0123456789abcdef',mime:'image/png',dataUrl:'data:image/png;base64,'+png.toString('base64')},{authorization:'Bearer user-access-test'});
 assert.equal(unauthorized.statusCode,403,'An authenticated non-admin must not publish.');

 state.email='admin@example.org';
 const invalid=await run('POST',{action:'publish',id:'img-0123456789abcdef',mime:'image/png',dataUrl:'data:image/png;base64,AAAA'},{authorization:'Bearer user-access-test'});
 assert.equal(invalid.statusCode,400,'A non-image payload must be rejected before upload.');

 const published=await run('POST',{action:'publish',id:'img-0123456789abcdef',mime:'image/png',dataUrl:'data:image/png;base64,'+png.toString('base64')},{authorization:'Bearer user-access-test'});
 assert.equal(published.statusCode,200);
 assert.equal(published.body.image.url,'https://test-project.supabase.co/storage/v1/object/public/ti-site-images/images/00000000-0000-4000-8000-000000000002.png');
 const upload=state.calls.find(call=>call.url.includes('/storage/v1/object/ti-site-images/images/'));
 assert.equal(upload.headers.apikey,'server-only-test','The service key must remain server-side.');
 const save=state.calls.find(call=>call.url.includes('/rest/v1/site_image_overrides')&&call.method==='POST');
 assert.ok(save);
 assert.equal(JSON.parse(save.body).id,'img-0123456789abcdef');
 assert.equal(JSON.stringify(published.body).includes('server-only-test'),false);
 console.log('SITE IMAGE API: PASS — public read, authenticated admin allowlist, image validation and server-side publication.');
}

main().catch(error=>{console.error(error);process.exitCode=1;});
