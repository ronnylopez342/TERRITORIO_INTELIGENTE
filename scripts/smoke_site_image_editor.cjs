'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');

const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp4':'video/mp4'};
const server=http.createServer((request,response)=>{
 let pathname;
 try{pathname=decodeURIComponent(new URL(request.url,'http://localhost').pathname);}
 catch{return response.writeHead(400).end();}
 const file=path.resolve(root,pathname.replace(/^\/+/,'')||'index.html');
 if(file!==path.join(root,'index.html')&&!file.startsWith(root+path.sep))return response.writeHead(403).end();
 fs.stat(file,(error,stat)=>{
  if(error||!stat.isFile())return response.writeHead(404).end();
  response.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
 });
});

async function clickOnScreen(page,locator,detaches=false){
 const box=await locator.boundingBox();
 assert.ok(box,'The editor control must have a clickable screen position.');
 assert.equal(await locator.isEnabled(),true,'The editor button must be enabled.');
 const hit=await page.evaluate(({x,y})=>{
  const element=document.elementFromPoint(x,y);
  return{tag:element?.tagName,action:element?.dataset?.action,id:element?.id,classes:element?.className};
 },{x:box.x+box.width/2,y:box.y+box.height/2});
 assert.equal(hit.action,await locator.getAttribute('data-action'),'The editor button must receive pointer events.');
 await locator.evaluate(element=>element.addEventListener('click',()=>{element.dataset.testClicked='true';},{once:true}));
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await page.waitForTimeout(50);
 await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
 await page.waitForTimeout(50);
 if(!detaches)assert.equal(await locator.getAttribute('data-test-clicked'),'true','The editor button must respond to a physical click.');
}

async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 let published={};
 let publicationRequests=0;
 try{
  const page=await browser.newPage({viewport:{width:1440,height:950}});
  await page.route('**/api/site-images',async route=>{
   const request=route.request();
   if(request.method()==='GET')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({images:published})});
   const body=request.postDataJSON();
   if(body.action==='login')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({accessToken:'mock-admin-token',expiresIn:3600,user:{email:'admin@example.org'}})});
   if(body.action==='publish'){
    publicationRequests++;
    assert.equal(request.headers().authorization,'Bearer mock-admin-token');
    assert.match(body.id,/^img-[a-f0-9]{16}$/);
    assert.equal(body.mime,'image/webp');
    assert.match(body.dataUrl,/^data:image\/webp;base64,/);
    const image={url:'https://nlhbedssakkafrvvbqyt.supabase.co/storage/v1/object/public/ti-site-images/images/published.webp',updatedAt:'2026-12-19T12:00:00.000Z'};
    published[body.id]=image;
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:body.id,image})});
   }
   return route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:'Acción no válida.'})});
  });
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const base='http://127.0.0.1:'+server.address().port+'/';
  await page.goto(base+'?editorFotos=1#data?seccion=data-subachoque',{waitUntil:'domcontentloaded'});
  await page.locator('#tiImageLoginDialog').waitFor({state:'visible',timeout:30000});
  await page.locator('#tiImageLoginDialog input[name="email"]').fill('admin@example.org');
  await page.locator('#tiImageLoginDialog input[name="password"]').fill('secret');
  await page.locator('#tiImageLoginDialog [data-action="login"]').click();
  await page.waitForFunction(()=>document.querySelectorAll('#tiImageEditorTools .ti-image-edit-tools').length>0,{timeout:30000});

  await page.waitForFunction(()=>{const panel=document.querySelector('#data-subachoque');return panel&&!panel.hidden;},{timeout:20000});
  await page.waitForTimeout(800);
  const photoKey=await page.evaluate(()=>{
   const controls=[...document.querySelectorAll('#tiImageEditorTools .ti-image-edit-tools[data-photo-kind="background"]')];
   return controls.find(control=>{
    const target=document.querySelector('[data-ti-photo-target="'+control.dataset.photoKey+'"]');
    const rect=target?.getBoundingClientRect();
     return rect&&rect.width>=48&&rect.height>=40&&rect.bottom>0&&rect.right>0&&rect.top<innerHeight&&rect.left<innerWidth&&!target.closest('[hidden]');
   })?.dataset.photoKey||"";
  });
  assert.ok(photoKey,'The active Data section must expose an editable photo background.');
  const photo=page.locator('#tiImageEditorTools .ti-image-edit-tools[data-photo-key="'+photoKey+'"]:visible').first();
  await photo.waitFor({state:'visible',timeout:15000});
  await clickOnScreen(page,photo.locator('[data-action="change"]'));
  await photo.locator('input[type="file"]').setInputFiles(path.join(root,'assets/img/editorial/cn-pubs-reference-banner.webp'));
  await page.waitForFunction(key=>[...document.querySelectorAll('#tiImageEditorTools .ti-image-edit-tools')].some(control=>control.dataset.photoKey===key&&!control.querySelector('[data-action="publish"]').disabled),photoKey,{timeout:15000});
  const previewVisible=await page.evaluate(()=>[...document.querySelectorAll('body *')].some(element=>{
   const normal=getComputedStyle(element).backgroundImage;
   const before=getComputedStyle(element,'::before').backgroundImage;
   const after=getComputedStyle(element,'::after').backgroundImage;
   return(normal+before+after).includes('blob:');
  }));
  assert.equal(previewVisible,true,'The selected photo must be previewed before publication.');
  const pendingPhoto=page.locator('#tiImageEditorTools .ti-image-edit-tools[data-photo-key="'+photoKey+'"]:visible').first();
  await clickOnScreen(page,pendingPhoto.locator('[data-action="publish"]'),true);
  await page.waitForFunction(()=>document.querySelectorAll('#tiImageEditorTools .ti-image-edit-tools').length===0,{timeout:15000});
  await page.waitForFunction(()=>new URL(location.href).searchParams.get('editorFotos')===null,{timeout:5000});
  assert.equal(publicationRequests,1);

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>[...document.querySelectorAll('body *')].some(element=>{
   const values=getComputedStyle(element).backgroundImage+getComputedStyle(element,'::before').backgroundImage+getComputedStyle(element,'::after').backgroundImage;
   return values.includes('/images/published.webp');
  }),{timeout:30000});
  assert.equal(await page.locator('#tiImageEditorTools .ti-image-edit-tools').count(),0,'Published photos must leave no editing buttons for visitors.');
  assert.deepEqual(errors,[]);
  console.log('SITE IMAGE EDITOR: PASS — private login, background preview, explicit publish and clean public rendering.');
 }finally{
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
