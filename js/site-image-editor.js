(function(){
"use strict";
const endpoint="/api/site-images";
const storageOrigin="https://nlhbedssakkafrvvbqyt.supabase.co";
const maxBytes=3*1024*1024;
const requested=new URLSearchParams(location.search).get("editorFotos")==="1";
const state={images:{},manifestError:"",token:"",enabled:false,pending:null,targets:new Map(),controls:new Map(),toastTimer:0};
const recordsByElement=new WeakMap();
const targetLayer=document.createElement("div");
targetLayer.id="tiImageEditorTools";
targetLayer.hidden=true;
targetLayer.setAttribute("aria-label","Controles de edición de fotos");
document.body.appendChild(targetLayer);

const toolbar=document.createElement("div");
toolbar.id="tiImageEditorToolbar";
toolbar.hidden=true;
toolbar.innerHTML='<span>Edición privada de fotografías</span><button type="button" data-action="exit">Cerrar edición</button>';
document.body.appendChild(toolbar);

const message=document.createElement("div");
message.id="tiImageEditorMessage";
message.hidden=true;
message.setAttribute("role","status");
message.setAttribute("aria-live","polite");
document.body.appendChild(message);

const loginDialog=document.createElement("dialog");
loginDialog.id="tiImageLoginDialog";
loginDialog.setAttribute("aria-labelledby","tiImageLoginTitle");
loginDialog.innerHTML='<form class="ti-image-login-card" data-image-login-form><h2 id="tiImageLoginTitle">Administrar fotografías</h2><p>Inicia sesión con una cuenta autorizada para cambiar y publicar imágenes del sitio.</p><label>Correo electrónico<input name="email" type="email" autocomplete="username" maxlength="254" required/></label><label>Contraseña<input name="password" type="password" autocomplete="current-password" maxlength="1024" required/></label><p id="tiImageLoginStatus" role="status" aria-live="polite"></p><div class="ti-image-login-actions"><button type="button" data-action="cancel">Cancelar</button><button type="submit" data-action="login">Iniciar sesión</button></div></form>';
document.body.appendChild(loginDialog);

function showMessage(text,kind="info"){
  message.textContent=text;
  message.dataset.kind=kind;
  message.hidden=false;
  clearTimeout(state.toastTimer);
  state.toastTimer=setTimeout(()=>{message.hidden=true;},kind==="error"?9000:5000);
}

function safeUrl(value){
  try{
    const url=new URL(value,location.href);
    return url.protocol==="https:"&&url.pathname.includes("/storage/v1/object/public/ti-site-images/images/")?url.href:"";
  }catch{return"";}
}

async function loadPublishedImages(){
  const response=await fetch(endpoint,{headers:{Accept:"application/json"},cache:"no-store"});
  const result=await response.json().catch(()=>null);
  if(!response.ok)throw new Error(result?.error||"No se pudo consultar la lista de fotografías publicadas.");
  if(!result||!result.images||typeof result.images!=="object"||Array.isArray(result.images))throw new Error("El catálogo de fotografías publicadas no es válido.");
  if(result.configured===false){
    state.images={};
    state.manifestError=result.error||"El almacenamiento de fotos no está configurado.";
    return;
  }
  const next={};
  for(const [id,item] of Object.entries(result.images)){
    const url=safeUrl(item?.url);
    if(/^img-[a-f0-9]{16}$/.test(id)&&url)next[id]={url,updatedAt:item.updatedAt||""};
  }
  state.images=next;
  state.manifestError="";
}

function hash(value){
  let result=14695981039346656037n;
  for(let i=0;i<value.length;i++){
    result^=BigInt(value.charCodeAt(i));
    result=BigInt.asUintN(64,result*1099511628211n);
  }
  return"img-"+result.toString(16).padStart(16,"0");
}

function canonicalUrl(value){
  try{const url=new URL(value,location.href);return url.origin+url.pathname;}
  catch{return String(value).split("#",1)[0].split("?",1)[0];}
}

function classText(element){
  return typeof element.className==="string"?element.className:(element.getAttribute("class")||"");
}

function scopeAndPath(element){
  const scope=element.closest("[data-view], [data-module-panel], [data-panel-group], .app-view, main")||document.body;
  const scopeName=scope.dataset.view||scope.dataset.modulePanel||scope.dataset.panelGroup||scope.id||"site";
  const parts=[];
  let current=element;
  while(current&&current!==scope&&current.parentElement){
    const parent=current.parentElement;
    const classes=classText(current).trim().split(/\s+/).filter(Boolean).sort().join(".");
    const siblings=[...parent.children].filter(item=>item.tagName===current.tagName&&classText(item).trim().split(/\s+/).filter(Boolean).sort().join(".")===classes);
    const index=Math.max(0,siblings.indexOf(current));
    parts.unshift(current.tagName.toLowerCase()+"."+classes+":"+index+(current.id?"#"+current.id:""));
    current=parent;
  }
  return scopeName+"/"+parts.join("/");
}

function photoUrl(value,label){
  let url;
  try{url=new URL(value,location.href);}
  catch{return false;}
  if(!/^https?:$/.test(url.protocol))return false;
  const path=url.pathname.toLowerCase();
  const context=String(label||"").toLowerCase();
  if(/atlas-original|(?:chart|grafica|grafico|mapa|map|logo|icon|icono|diagrama|diagram|qr-code)/i.test(path+" "+context))return false;
  if(/\.(?:svg|gif|avif|ico)$/i.test(path))return false;
  if(/\.(?:jpe?g|png|webp)$/i.test(path))return true;
  return /(?:foto|photo|portrait|hero|cover|portada|cabecera|imagen|image)/i.test(path+" "+context);
}

function imageUrls(value){
  const urls=[];
  const pattern=/url\(\s*(?:"([^"]+)"|'([^']+)'|([^)]*?))\s*\)/gi;
  let match;
  while((match=pattern.exec(value))!==null)urls.push({value:match[1]||match[2]||match[3],index:match.index});
  return urls;
}

function imageLabel(element){
  return[element.getAttribute("alt"),element.getAttribute("aria-label"),element.getAttribute("title"),classText(element),element.id].filter(Boolean).join(" ");
}

function keyFor(element,pseudo,source,index){
  const label=pseudo==="img"?imageLabel(element):classText(element)+" "+(element.id||"");
  return hash([scopeAndPath(element),pseudo,index,canonicalUrl(source),label].join("\u0000"));
}

function getElementRecords(element){
  let data=recordsByElement.get(element);
  if(!data){data={image:null,poster:null,background:null,before:null,after:null};recordsByElement.set(element,data);}
  return data;
}

function targetRecord(element,key,kind,details){
  return{element,key,kind,...details};
}

function addTarget(targets,record){
  if(!targets.has(record.key))targets.set(record.key,[]);
  targets.get(record.key).push(record);
}

function createImageRecord(element){
  const data=getElementRecords(element);
  if(data.image)return data.image;
  const source=element.currentSrc||element.getAttribute("src")||"";
  const label=imageLabel(element);
  if(!source||!photoUrl(source,label))return null;
  const key=keyFor(element,"img",source,0);
  const pictureSources=element.parentElement?.tagName==="PICTURE"?[...element.parentElement.querySelectorAll("source")]:[];
  const record=targetRecord(element,key,"img",{source,pictureSources});
  data.image=record;
  return record;
}

function createPosterRecord(element){
  const data=getElementRecords(element);
  if(data.poster)return data.poster;
  const source=element.poster||element.getAttribute("poster")||"";
  if(!source||!photoUrl(source,imageLabel(element)+" video poster"))return null;
  data.poster=targetRecord(element,keyFor(element,"poster",source,0),"poster",{source});
  return data.poster;
}

function createBackgroundGroup(element,pseudo){
  const data=getElementRecords(element);
  const slot=pseudo==="::before"?"before":pseudo==="::after"?"after":"background";
  if(data[slot])return data[slot];
  const style=getComputedStyle(element,pseudo||null);
  const original=style.backgroundImage;
  const urls=imageUrls(original);
  if(!urls.length){data[slot]={element,pseudo,original,layers:[]};return data[slot];}
  const label=imageLabel(element);
  const layers=urls.map((item,index)=>({
    source:item.value,
    key:photoUrl(item.value,label)?keyFor(element,pseudo||"background",item.value,index):""
  }));
  const group={element,pseudo,original,layers};
  data[slot]=group;
  return group;
}

function collectBackgroundElements(){
  const candidates=new Set(document.querySelectorAll("[style]"));
  function collectRules(rules){
    for(const rule of rules){
      if(rule.type===CSSRule.STYLE_RULE&&/background(?:-image)?\s*:/i.test(rule.style.cssText)){
        const simple=rule.selectorText.replace(/::?(?:before|after)\b/gi,"").trim();
        if(!simple)continue;
        try{document.querySelectorAll(simple).forEach(element=>candidates.add(element));}
        catch(error){console.warn("[TI fotos] Se omitió un selector de imagen no compatible:",error.message);}
      }else if(rule.type!==CSSRule.IMPORT_RULE&&rule.cssRules)collectRules(rule.cssRules);
    }
  }
  for(const sheet of document.styleSheets){
    if(sheet.href&&new URL(sheet.href,location.href).origin!==location.origin)continue;
    collectRules(sheet.cssRules);
  }
  candidates.delete(targetLayer);
  return candidates;
}

function scanTargets(){
  if(!document.body)return;
  const next=new Map();
  for(const element of document.images){
    if(element.closest("#tiImageEditorTools, #tiImageLoginDialog"))continue;
    const record=createImageRecord(element);
    if(record)addTarget(next,record);
  }
  for(const element of document.querySelectorAll("video[poster]")){
    const record=createPosterRecord(element);
    if(record)addTarget(next,record);
  }
  for(const element of collectBackgroundElements()){
    if(element.closest("#tiImageEditorTools, #tiImageLoginDialog"))continue;
    const normal=createBackgroundGroup(element,"");
    normal.layers.forEach(layer=>{
      if(!layer.key)return;
      if(!layer.record)layer.record=targetRecord(element,layer.key,"background",{group:normal});
      addTarget(next,layer.record);
    });
    for(const pseudo of ["::before","::after"]){
      const style=getComputedStyle(element,pseudo);
      if(style.content==="none"||style.content==="normal")continue;
      const group=createBackgroundGroup(element,pseudo);
      group.layers.forEach(layer=>{
        if(!layer.key)return;
        if(!layer.record)layer.record=targetRecord(element,layer.key,"background",{group});
        addTarget(next,layer.record);
      });
    }
  }
  state.targets=next;
  if(state.enabled){
    for(const records of next.values())for(const record of records)record.element.setAttribute("data-ti-photo-target",record.key);
  }
  applyPublishedImages();
  renderControls();
}

function replacementFor(key){
  if(state.pending?.key===key)return state.pending.previewUrl;
  return state.images[key]?.url||"";
}

function applyRecord(record,url){
  if(record.kind==="img"||record.kind==="poster"){
    if(!url)return;
    if(record.kind==="poster"){record.element.poster=url;return;}
    if(record.pictureSources.length)record.pictureSources.forEach(source=>{source.srcset=url;});
    record.element.srcset="";
    record.element.src=url;
    return;
  }
  const group=record.group;
  let index=0;
  const value=group.original.replace(/url\(\s*(?:"([^"]+)"|'([^']+)'|([^)]*?))\s*\)/gi,(match,quoted,doubleQuoted,unquoted)=>{
    const source=quoted||doubleQuoted||unquoted;
    const layer=group.layers[index++];
    if(!layer?.key)return match;
    const replacement=replacementFor(layer.key);
    return replacement?"url("+JSON.stringify(replacement)+")":match;
  });
  if(group.pseudo==="::before"){
    group.element.setAttribute("data-ti-photo-before","");
    group.element.style.setProperty("--ti-photo-before",value);
  }else if(group.pseudo==="::after"){
    group.element.setAttribute("data-ti-photo-after","");
    group.element.style.setProperty("--ti-photo-after",value);
  }else group.element.style.setProperty("background-image",value,"important");
}

function applyPublishedImages(){
  const visitedGroups=new Set();
  for(const records of state.targets.values()){
    for(const record of records){
      if(record.kind==="img"){
        const url=replacementFor(record.key);
        if(url)applyRecord(record,url);
      }else if(record.kind==="poster"){
        const url=replacementFor(record.key);
        if(url)applyRecord(record,url);
      }else if(!visitedGroups.has(record.group)){
        visitedGroups.add(record.group);
        const hasReplacement=record.group.layers.some(layer=>layer.key&&replacementFor(layer.key));
        if(hasReplacement)applyRecord(record,"");
      }
    }
  }
}

function makeControl(record){
  const wrapper=document.createElement("div");
  wrapper.className="ti-image-edit-tools";
  wrapper.dataset.photoKey=record.key;
  wrapper.dataset.photoKind=record.kind;
  wrapper.setAttribute("role","group");
  wrapper.setAttribute("aria-label","Cambiar esta fotografía");
  const change=document.createElement("button");
  change.type="button";change.dataset.action="change";change.textContent="Cambiar imagen";
  change.setAttribute("aria-label","Cambiar esta imagen");
  const publish=document.createElement("button");
  publish.type="button";publish.dataset.action="publish";publish.textContent="Publicar";
  publish.disabled=true;
  publish.setAttribute("aria-label","Publicar la imagen revisada");
  const discard=document.createElement("button");
  discard.type="button";discard.dataset.action="discard";discard.textContent="Descartar";
  discard.hidden=true;
  const input=document.createElement("input");
  input.type="file";input.accept="image/jpeg,image/png,image/webp";
  input.setAttribute("aria-label","Seleccionar una fotografía JPG, PNG o WebP");
  input.addEventListener("change",()=>selectImage(record,input));
  change.addEventListener("click",()=>input.click());
  publish.addEventListener("click",()=>publishImage(record));
  discard.addEventListener("click",discardPending);
  wrapper.append(change,publish,discard,input);
  return wrapper;
}

function renderControls(){
  if(!state.enabled){targetLayer.hidden=true;return;}
  targetLayer.hidden=false;
  const wanted=new Set();
  for(const records of state.targets.values()){
    for(const record of records){
      if(!record.element.isConnected)continue;
      wanted.add(record);
      let control=state.controls.get(record);
      if(!control){control=makeControl(record);state.controls.set(record,control);targetLayer.appendChild(control);}
      const hasPending=state.pending?.key===record.key;
      control.querySelector('[data-action="publish"]').disabled=!hasPending;
      control.querySelector('[data-action="discard"]').hidden=!hasPending;
      control.dataset.photoKey=record.key;
    }
  }
  for(const [record,control] of state.controls){
    if(!wanted.has(record)){control.remove();state.controls.delete(record);}
  }
  positionControls();
}

function positionControls(){
  if(!state.enabled)return;
  for(const [record,control] of state.controls){
    const element=record.element;
    if(!element.isConnected){control.hidden=true;continue;}
    const rect=element.getBoundingClientRect();
    const style=getComputedStyle(element);
    let ancestor=element,visible=true;
    while(ancestor&&visible){
      const ancestorStyle=getComputedStyle(ancestor);
      if(ancestor.hidden||ancestor.inert||ancestorStyle.display==="none"||ancestorStyle.visibility==="hidden"||ancestorStyle.opacity==="0")visible=false;
      ancestor=ancestor.parentElement;
    }
    visible=visible&&style.display!=="none"&&style.visibility!=="hidden"&&rect.width>=48&&rect.height>=40&&rect.bottom>0&&rect.right>0&&rect.top<window.innerHeight&&rect.left<window.innerWidth;
    control.hidden=!visible;
    if(visible){
      const maxX=Math.max(8,window.innerWidth-control.offsetWidth-8);
      const maxY=Math.max(8,window.innerHeight-control.offsetHeight-8);
      control.style.left=Math.max(8,Math.min(rect.left+6,maxX))+"px";
      control.style.top=Math.max(8,Math.min(rect.top+6,maxY))+"px";
    }
  }
}

function updatePendingControls(){
  for(const [record,control] of state.controls){
    const pending=state.pending?.key===record.key;
    control.querySelector('[data-action="publish"]').disabled=!pending;
    control.querySelector('[data-action="discard"]').hidden=!pending;
  }
}

async function validateImage(file){
  if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Selecciona una imagen JPG, PNG o WebP.");
  if(file.size>maxBytes)throw new Error("La imagen debe pesar 3 MB o menos.");
  if(typeof createImageBitmap==="function"){
    const bitmap=await createImageBitmap(file);
    const valid=bitmap.width>0&&bitmap.height>0&&bitmap.width<=10000&&bitmap.height<=10000;
    bitmap.close();
    if(!valid)throw new Error("La imagen tiene dimensiones no válidas.");
  }
}

async function selectImage(record,input){
  const file=input.files?.[0];
  input.value="";
  if(!file)return;
  if(state.pending&&state.pending.key!==record.key){
    showMessage("Publica o descarta la vista previa actual antes de cambiar otra foto.","error");
    return;
  }
  let previewUrl="";
  try{
    await validateImage(file);
    previewUrl=URL.createObjectURL(file);
    const preview=new Image();
    preview.src=previewUrl;
    await preview.decode();
    if(state.pending)URL.revokeObjectURL(state.pending.previewUrl);
    state.pending={key:record.key,file,previewUrl};
    applyPublishedImages();
    updatePendingControls();
    showMessage("Vista previa lista. Revísala y pulsa Publicar cuando la apruebes.");
  }catch(error){
    if(previewUrl)URL.revokeObjectURL(previewUrl);
    showMessage(error.message||"No se pudo abrir la imagen seleccionada.","error");
  }
}

function fileAsDataUrl(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(new Error("No se pudo preparar la imagen para publicar."));
    reader.onerror=()=>reject(new Error("No se pudo leer el archivo seleccionado."));
    reader.readAsDataURL(file);
  });
}

async function publishImage(record){
  const pending=state.pending;
  if(!pending||pending.key!==record.key){
    showMessage("No hay una vista previa pendiente para esta foto.","error");
    return;
  }
  if(!state.token){
    showMessage("La sesión de administrador expiró. Inicia sesión de nuevo.","error");
    return;
  }
  const publishButtons=[...targetLayer.querySelectorAll('[data-action="publish"]')];
  publishButtons.forEach(button=>{button.disabled=true;});
  showMessage("Publicando la imagen aprobada…");
  try{
    const dataUrl=await fileAsDataUrl(pending.file);
    const response=await fetch(endpoint,{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+state.token},
      body:JSON.stringify({action:"publish",id:pending.key,mime:pending.file.type,dataUrl})
    });
    const result=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(result?.error||"No se pudo publicar la imagen.");
    const url=safeUrl(result?.image?.url);
    if(result?.id!==pending.key||!url)throw new Error("El servidor devolvió una publicación inválida.");
    state.images[pending.key]={url,updatedAt:result.image.updatedAt||""};
    state.pending=null;
    URL.revokeObjectURL(pending.previewUrl);
    applyPublishedImages();
    deactivate(true);
    showMessage("Foto publicada para todos. Los controles de edición ya están ocultos.","success");
  }catch(error){
    updatePendingControls();
    showMessage(error.message||"No se pudo publicar la imagen. El cambio sigue como vista previa.","error");
  }
}

function discardPending(){
  if(!state.pending)return;
  URL.revokeObjectURL(state.pending.previewUrl);
  state.pending=null;
  applyPublishedImages();
  updatePendingControls();
  showMessage("Vista previa descartada. La foto publicada no cambió.");
}

function closeEditorParameter(){
  const url=new URL(location.href);
  url.searchParams.delete("editorFotos");
  history.replaceState(null,"",url.pathname+(url.search?url.search:"")+url.hash);
}

function deactivate(removeParameter){
  if(state.pending){URL.revokeObjectURL(state.pending.previewUrl);state.pending=null;}
  state.token="";
  state.enabled=false;
  for(const records of state.targets.values())for(const record of records)record.element.removeAttribute("data-ti-photo-target");
  targetLayer.replaceChildren();
  targetLayer.hidden=true;
  toolbar.hidden=true;
  if(loginDialog.open)loginDialog.close();
  if(removeParameter)closeEditorParameter();
}

async function login(event){
  event.preventDefault();
  const form=event.currentTarget;
  const submit=form.querySelector('[data-action="login"]');
  const status=document.getElementById("tiImageLoginStatus");
  const data=new FormData(form);
  submit.disabled=true;
  status.textContent="Verificando acceso…";
  try{
    const response=await fetch(endpoint,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action:"login",email:String(data.get("email")||""),password:String(data.get("password")||"")})
    });
    const result=await response.json().catch(()=>null);
    if(!response.ok||typeof result?.accessToken!=="string")throw new Error(result?.error||"No fue posible iniciar sesión.");
    state.token=result.accessToken;
    try{
      await loadPublishedImages();
      if(state.manifestError)throw new Error(state.manifestError);
    }
    catch(error){state.token="";throw error;}
    state.enabled=true;
    form.reset();
    loginDialog.close();
    toolbar.hidden=false;
    scanTargets();
    showMessage("Sesión autorizada. Las vistas previas solo se publican cuando pulses Publicar.");
  }catch(error){status.textContent=error.message||"No fue posible iniciar sesión.";}
  finally{submit.disabled=false;}
}

function openLogin(){
  const status=document.getElementById("tiImageLoginStatus");
  status.textContent=state.manifestError?"Aviso: "+state.manifestError:"";
  if(!loginDialog.open)loginDialog.showModal();
  loginDialog.querySelector('input[name="email"]').focus();
}

function visiblePhotoRules(){
  const form=loginDialog.querySelector("[data-image-login-form]");
  form.addEventListener("submit",login);
  loginDialog.addEventListener("click",event=>{
    if(event.target===loginDialog||event.target.closest('[data-action="cancel"]'))deactivate(true);
  });
  toolbar.addEventListener("click",event=>{
    if(event.target.closest('[data-action="exit"]')){
      if(state.pending&&!window.confirm("Hay una vista previa sin publicar. ¿Descartarla y salir?"))return;
      deactivate(true);
    }
  });
  const observer=new MutationObserver(records=>{
    const relevant=records.some(record=>{
      const element=record.target.nodeType===Node.ELEMENT_NODE?record.target:record.target.parentElement;
      if(element?.closest("#tiImageEditorTools, #tiImageEditorToolbar, #tiImageLoginDialog, #tiImageEditorMessage"))return false;
      if(record.type==="childList")return true;
      if(record.attributeName==="class")return true;
      if(record.attributeName==="src"||record.attributeName==="srcset")return !recordsByElement.has(record.target);
      if(record.attributeName==="style")return !recordsByElement.has(record.target);
      return false;
    });
    if(relevant)queueScan();
  });
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","hidden","inert","src","srcset","style"]});
  const repositionDuringMotion=event=>{
    const moving=event.target;
    const update=()=>{
      positionControls();
      if(moving.getAnimations().some(animation=>animation.playState==="running"))requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  };
  document.addEventListener("transitionrun",repositionDuringMotion,true);
  document.addEventListener("animationstart",repositionDuringMotion,true);
  document.addEventListener("transitionend",positionControls,true);
  document.addEventListener("animationend",positionControls,true);
  window.addEventListener("scroll",positionControls,{passive:true,capture:true});
  window.addEventListener("resize",positionControls,{passive:true});
}

let scanTimer=0;
function queueScan(){
  clearTimeout(scanTimer);
  scanTimer=setTimeout(scanTargets,180);
}

async function start(){
  visiblePhotoRules();
  try{await loadPublishedImages();}
  catch(error){state.manifestError=error.message;console.error("[TI fotos] "+error.message);}
  scanTargets();
  if(requested)openLogin();
}

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
else start();
})();
