import {audienceFields, validateAudience} from './lib/audience.mjs';
import {addExplore} from './lib/explore-26.mjs';
import {importRemoteImage} from './lib/image-import.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,randomBytes,createHash,timingSafeEqual} from 'node:crypto';

const root=path.dirname(fileURLToPath(import.meta.url));
const store=path.resolve(process.env.DATA_DIR||path.join(root,'storage'));
fs.mkdirSync(path.join(store,'media'),{recursive:true});
const filename=path.join(store,'published.json');
const initialFile=path.join(root,'data','initial-published.json');
// A new persistent volume starts from the shipped content and layout. Never overwrite live data.
if(!fs.existsSync(filename)&&fs.existsSync(initialFile))fs.copyFileSync(initialFile,filename,fs.constants.COPYFILE_EXCL);
const memoryFilename=path.join(store,'memories.json');
let memoryState=fs.existsSync(memoryFilename)?JSON.parse(fs.readFileSync(memoryFilename,'utf8')):{revision:0,batches:[],comments:[]};
const commentAttempts=new Map();
function persistMemories(next){fs.writeFileSync(memoryFilename+'.tmp',JSON.stringify(next,null,2));fs.renameSync(memoryFilename+'.tmp',memoryFilename);memoryState=next;}
function memoryCode(){let code;do{code='lm-'+randomBytes(8).toString('hex').toUpperCase()}while(memoryState.batches.some(b=>b.code===code));return code;}
function safeMemoryText(value,max){return typeof value==='string'&&value.trim().length>0&&value.trim().length<=max&&!/[<>\u0000-\u001f]/.test(value.trim());}
const source=fs.readFileSync(path.join(root,'assets/js/data.js'),'utf8');
const split=source.indexOf(';\n\n/* Generated artwork');
const seed=JSON.parse(source.slice('window.SHRI='.length,split));
let state=fs.existsSync(filename)?JSON.parse(fs.readFileSync(filename,'utf8')):{revision:0,content:seed};
function normalizeState(state){
 addExplore(state);
 state.content.calendarSettings??=structuredClone(seed.calendarSettings);
 state.content.footers??=structuredClone(seed.footers);
 if(state.content.categories.length!==6){
  const home=state.content.pages.find(p=>p.id==='index'),catalog=state.content.pages.find(p=>p.id==='categories');
  if(home?.text8==='Everything worth doing, across six categories.')home.text8='Everything worth doing, across our categories.';
  if(catalog?.text1==='Six ways to explore what’s happening.')catalog.text1='Explore what’s happening across our categories.';
 }
 state.layout??={rev:0,pages:{}};state.eventOrder??={};
 const pages=state.content.pages,about=pages.find(x=>x.id==='about'),services=pages.find(x=>x.id==='services'),op=pages.find(x=>x.id==='competitions');
 if(about&&services){for(const [k,v] of Object.entries(services))if(k.startsWith('text'))about['service'+k[0].toUpperCase()+k.slice(1)]??=v;state.content.pages=pages.filter(x=>x!==services);}
 if(op)op.title='opportunities.html';
 return state;
}
normalizeState(state);
if(process.env.NODE_ENV==='production'&&(!process.env.ADMIN_PASSWORD||process.env.ADMIN_PASSWORD.length<16))throw new Error('Set ADMIN_PASSWORD to at least 16 characters for production.');
const password=process.env.ADMIN_PASSWORD||randomBytes(18).toString('base64url');
if(!process.env.ADMIN_PASSWORD)console.log('Administrator password for this run:',password);
const sessions=new Map(),failures=new Map();
const groups=Object.keys(seed);
const fixed=new Set(['categories','pages','footers','calendarSettings']);
const optional={footers:['image'],categories:['image','position'],events:['endDate',...Object.keys(audienceFields),'eligibility','documents','editions','sponsorship','results','registrationUrl','contact','lineup','programme','admission','entryNotes','directions','mapUrl','secondaryCategory','featured','gallery'],news:['featured','image'],orgs:['image','verified','phone','location','link'],competitions:['rulesUrl','officialUrl'],talent:['phone','instagram','facebook','image'],aspire:['phone','instagram','facebook']};
const recordFields={
 "events": [
  "title",
  "type",
  "date",
  "time",
  "organizer",
  "location",
  "status",
  "link",
  "description",
  "image",
  "category"
 ],
 "news": [
  "cat",
  "date",
  "title",
  "summary",
  "details",
  "event"
 ],
 "orgs": [
  "cat",
  "name",
  "type",
  "desc",
  "events",
  "reach",
  "partners"
 ],
 "sponsors": [
  "title",
  "organizer",
  "category",
  "date",
  "location",
  "participants",
  "schools",
  "reach",
  "funding",
  "secured",
  "slots",
  "summary",
  "audience",
  "packages",
  "benefits",
  "contact",
  "image"
 ],
 "talent": [
  "name",
  "category",
  "skill",
  "location",
  "availability",
  "price",
  "bio",
  "link"
 ],
 "aspire": [
  "title",
  "category",
  "creator",
  "description",
  "image",
  "link"
 ],
 "competitions": [
  "cat",
  "title",
  "description",
  "image",
  "category",
  "shortIntro",
  "intro",
  "who",
  "age",
  "deadline"
 ]
};
const fields=Object.fromEntries(groups.map(k=>[k,[...new Set([...(recordFields[k] || seed[k].flatMap(Object.keys)),...(optional[k]||[])])].filter(f=>f!=='id')]));
fields.events.splice(fields.events.indexOf('secondaryCategory'),1);
fields.events.splice(fields.events.indexOf('category')+1,0,'secondaryCategory');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg'};
function fail(status,message){throw Object.assign(new Error(message),{status})}
function clean(group,input,existing){
 const record={id:existing?.id||randomUUID()};
 const valid=group==='pages'?Object.keys(existing):fields[group];
 for(const key of valid){
  if(key==='id')continue;
  let val=input[key]??existing?.[key]??'';
  if(['sample','featured','verified'].includes(key)){record[key]=val===true;continue}
  if(['partners','events','position'].includes(key)){val=Number(val);if(!Number.isFinite(val)||val<0||(key==='position'&&val>100))fail(400,'Invalid number: '+key)}
  else if(['gallery','benefits','packages'].includes(key)){
   val=val||[];if(!Array.isArray(val)||val.length>100)fail(400,'Invalid list: '+key);
   const plain=v=>typeof v==='string'&&v.length<5000&&!/[<>]/.test(v);
   const ok=val.every(v=>key==='gallery'?v&&validImage(v.image)&&plain(v.caption||''):key==='packages'?Array.isArray(v)&&v.length===3&&v.every(plain):plain(v));
   if(!ok)fail(400,'Invalid entries: '+key);
  }else{
   if(typeof val!=='string'||val.length>40000||/[<>]/.test(val))fail(400,'Invalid text: '+key);
   val=val.trim();
   if(val&&key==='image'&&!validImage(val))fail(400,'Choose an image or enter an HTTPS image URL.');
   if(val&&['link','registrationUrl','mapUrl','rulesUrl','officialUrl','instagram','facebook','youtube','linkedin'].includes(key)&&!/^https?:\/\/[^\s"'<>]+$/i.test(val))fail(400,'Invalid web address.');
   if(['documents','editions'].includes(key) && val && !val.split(/\r?\n/).filter(line=>line.trim()).every(line=>/^[^|]+\|\s*https?:\/\/[^\s|]+\s*$/i.test(line)))fail(400,'Use one title | web address per line for '+key+'.');
   if(key==='weekStart'&&!['Sunday','Monday'].includes(val))fail(400,'Choose a week start.');
   if(key==='color'&&!/^#[0-9a-f]{6}$/i.test(val))fail(400,'Choose a valid colour.');
  }
  record[key]=val;
 }
 if(group==='events')validateAudience(record,fail);
 if(!(record.name||record.title))fail(400,'A title or name is required.');
 if(group==='categories'){
  if(record.title.length>90)fail(400,'Category name is too long.');
  if(state.content.categories.some(c=>c.id!==existing?.id&&c.title.trim().toLowerCase()===record.title.toLowerCase()))fail(400,'A category with this name already exists.');
 }
 if((group==='news'||(group==='events'&&(record.date||record.endDate||existing?.date!=='')))&&!/^\d{4}-\d\d-\d\d$/.test(record.date))fail(400,'Please enter a date.');
 if(['events','news','orgs','competitions'].includes(group)&&!state.content.categories.some(c=>c.id===(group==='events'?record.category:record.cat)))fail(400,'Choose a category.');
 if(group==='events' && record.endDate && (!/^\d{4}-\d{2}-\d{2}$/.test(record.endDate) || record.endDate<record.date))fail(400,'End date must be on or after the start date.');
 if(group==='events'&&record.secondaryCategory){
  if(record.secondaryCategory===record.category)fail(400,'Choose two different categories.');
  if(!state.content.categories.some(c=>c.id===record.secondaryCategory))fail(400,'Choose an existing second category.');
 }
 if(!fixed.has(group))record.draft=input.draft===true;
 return record;
}
function validImage(v){return typeof v==='string'&&/^(https?:\/\/[^\s'"<>]+|\/assets\/images\/[\w-]+\.(?:jpg|webp)|\/media\/[a-f0-9-]+\.jpg)$/i.test(v)}
function persist(next){fs.writeFileSync(filename+'.tmp',JSON.stringify(next));fs.renameSync(filename+'.tmp',filename);state=next}
function commit(content){persist({...state,revision:state.revision+1,content})}
/* Presentation overrides made on the live site: size, order, hidden blocks, text and a few safe style values. */
const styleProps=new Set(['background','color','padding','borderRadius','textAlign','objectPosition','--fx-speed','opacity']);
const plainKey=v=>typeof v==='string'&&v.length>0&&v.length<=220&&!/[<>]/.test(v)&&!['__proto__','constructor','prototype'].includes(v);
function validLayout(page,slice){
 if(!/^[\w-]+\.html(?:\?(?:tab|id)=[\w-]{1,120})?$/.test(page))fail(400,'Invalid page.');
 if(!slice||typeof slice!=='object')fail(400,'Invalid layout.');
 const items=slice.items||{},order=slice.order||{};
 if(Object.keys(items).length>400||Object.keys(order).length>120)fail(400,'Layout is too large.');
 const out={items:{},order:{}};
 for(const [k,it] of Object.entries(items)){
  if(!plainKey(k)||!it||typeof it!=='object')fail(400,'Invalid layout entry.');
  const o={};
  if(it.w!==undefined){const w=Number(it.w);if(!(w>=10&&w<=100))fail(400,'Invalid width.');o.w=Math.round(w*10)/10}
  if(it.h!==undefined){const h=Number(it.h);if(!(h>=0&&h<=2400))fail(400,'Invalid height.');o.h=Math.round(h)}
  if(it.hide===true)o.hide=true;
  if(it.logo!==undefined){if(!['original','light','dark','plate'].includes(it.logo))fail(400,'Invalid logo contrast.');o.logo=it.logo;}
  if(it.src!==undefined){if(typeof it.src!=='string'||!/^\/media\/[a-f0-9-]+\.jpg$/.test(it.src))fail(400,'Invalid image.');o.src=it.src}
  if(it.t!==undefined){if(typeof it.t!=='string'||it.t.length>2000||/[<>]/.test(it.t))fail(400,'Invalid text.');o.t=it.t}
  if(it.s&&typeof it.s==='object'){o.s={};for(const [p,v] of Object.entries(it.s)){if(!styleProps.has(p)||typeof v!=='string'||!/^[#\w .%,()\-]{0,60}$/.test(v)||/url|expr|import|var\(|@/i.test(v))fail(400,'Invalid style: '+p);if(p==='opacity'&&(!/^\d(?:\.\d+)?$/.test(v)||Number(v)<.4||Number(v)>1))fail(400,'Invalid opacity.');o.s[p]=v}}
  if(Object.keys(o).length)out.items[k]=o;
 }
 for(const [k,list] of Object.entries(order)){
  if(!plainKey(k)||!Array.isArray(list)||list.length>200||!list.every(plainKey))fail(400,'Invalid order.');
  out.order[k]=list;
 }
 return out;
}
function data(){return Object.fromEntries(groups.map(k=>[k,state.content[k].filter(row=>!row.sample && !row.draft)]))}
const digest=x=>createHash('sha256').update(x).digest();
http.createServer(async(req,res)=>{
 const send=(status,val,type='application/json')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(type==='application/json'?JSON.stringify(val):val)};
 try{
  const url=new URL(req.url,'http://localhost'),route=url.pathname,token=/shri_admin=([a-zA-Z0-9_-]+)/.exec(req.headers.cookie||'')?.[1];
  const auth=(sessions.get(token)||0)>Date.now();
  if(route==='/health'&&req.method==='GET')return send(200,{ok:true});
  if(route==='/assets/js/data.js'&&['GET','HEAD'].includes(req.method)){
   const published=data();
   const visibleIds=new Set(published.events.map(event=>event.id));
   const order=Object.fromEntries(Object.entries(state.eventOrder).map(([key,ids])=>[key,ids.filter(id=>visibleIds.has(id))]));
   return send(200,'window.SHRI='+JSON.stringify(published)+source.slice(split)+'\nwindow.SHRI_EVENT_ORDER='+JSON.stringify(order)+';','text/javascript');
  }
  if(route==='/layout.json'&&req.method==='GET'){
   const layout={rev:state.layout.rev,pages:state.layout.pages};
   if(url.searchParams.has('editor'))layout.signedIn=auth;
   return send(200,layout);
  }
  if(route==='/api/public/memory'&&req.method==='GET'){
   const code=String(url.searchParams.get('code')||'').toUpperCase();
   const batch=memoryState.batches.find(b=>b.code.toUpperCase()===code&&b.published);
   if(!batch)fail(404,'This memory page is unavailable. Check the QR code or contact the event team.');
   const event=state.content.events.find(e=>e.id===batch.eventId&&!e.draft);
   const comments=memoryState.comments.filter(c=>c.batchId===batch.id&&c.status==='approved').sort((a,b)=>(a.position??0)-(b.position??0)||a.createdAt.localeCompare(b.createdAt)).map(({id,name,message,createdAt,featured})=>({id,name,message,createdAt,featured:!!featured}));
   return send(200,{batch:{id:batch.id,code:batch.code,title:batch.title,image:batch.image,caption:batch.caption},event:event?{title:event.title,date:event.date,location:event.location,category:event.category}:null,comments});
  }
  if(route==='/api/public/memory-batches'&&req.method==='GET'){
   const eventId=String(url.searchParams.get('eventId')||'');
   const batches=memoryState.batches.filter(b=>b.eventId===eventId&&b.published).map(b=>({id:b.id,code:b.code,title:b.title,image:b.image,comments:memoryState.comments.filter(c=>c.batchId===b.id&&c.status==='approved').sort((a,b)=>(a.position??0)-(b.position??0)||a.createdAt.localeCompare(b.createdAt)).map(({id,name,message,createdAt,featured})=>({id,name,message,createdAt,featured:!!featured}))}));
   return send(200,{batches});
  }
  if(route==='/api/public/memory-comment'&&req.method==='POST'){
   if(!req.headers['content-type']?.startsWith('application/json')||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))fail(403,'Request denied.');
   let body='';for await(const chunk of req){body+=chunk;if(body.length>12000)fail(413,'Your note is too long.')}const input=JSON.parse(body);
   if(input.website)fail(400,'Unable to submit this note.');
   const batch=memoryState.batches.find(b=>b.code.toUpperCase()===String(input.code||'').toUpperCase()&&b.published);if(!batch)fail(404,'This memory page is unavailable.');
   if(!safeMemoryText(input.name,45)||!safeMemoryText(input.message,420))fail(400,'Enter your name and a memory note (up to 420 characters).');
   if(input.consent!==true)fail(400,'Please agree that your note may be displayed after review.');
   const ip=req.socket.remoteAddress||'unknown',now=Date.now(),recent=(commentAttempts.get(ip)||[]).filter(t=>now-t<10*60*1000);if(recent.length>=20)fail(429,'Too many notes from this connection. Please try again later.');recent.push(now);commentAttempts.set(ip,recent);
   const comments=[...memoryState.comments,{id:randomUUID(),batchId:batch.id,name:input.name.trim(),message:input.message.trim(),createdAt:new Date().toISOString(),status:'pending',featured:false,position:memoryState.comments.filter(c=>c.batchId===batch.id).length}];
   persistMemories({...memoryState,revision:memoryState.revision+1,comments});return send(201,{ok:true,message:'Your note has been sent for review.'});
  }
  if(route.startsWith('/api/')){
   if(route!=='/api/login'&&!auth)fail(401,'Sign in to the publishing desk.');
   if(req.method==='GET'&&route==='/api/desk')return send(200,{revision:state.revision,content:state.content,eventOrder:state.eventOrder,audienceFields,fields:{...fields,orgs:fields.orgs.filter(key=>key!=='reach')}});
   if(req.method==='GET'&&route==='/api/memory-admin')return send(200,{revision:memoryState.revision,batches:memoryState.batches,comments:memoryState.comments,events:state.content.events.filter(e=>!e.draft).map(e=>({id:e.id,title:e.title,date:e.date,location:e.location}))});
   if(req.method==='GET'&&route==='/api/session')return send(200,{ok:true,revision:state.revision,layoutRev:state.layout.rev});
   if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))fail(403,'Request denied.');
   let body='';for await(const chunk of req){body+=chunk;if(body.length>4e6)fail(413,'Image or record too large.')}
   const input=JSON.parse(body);
   if(route==='/api/login'){
    const ip=req.socket.remoteAddress,f=failures.get(ip);
    if(f?.until>Date.now()&&f.n>=8)fail(429,'Try again in ten minutes.');
    if(!timingSafeEqual(digest(String(input.password)),digest(password))){failures.set(ip,{until:Date.now()+600000,n:(f?.until>Date.now()?f.n:0)+1});fail(401,'Incorrect password.')}
    failures.delete(ip);const id=randomBytes(32).toString('base64url');sessions.set(id,Date.now()+8*3600000);
    res.setHeader('Set-Cookie','shri_admin='+id+'; Path=/; HttpOnly; SameSite=Strict'+(process.env.SECURE_COOKIE==='1'?'; Secure':''));return send(200,{ok:true});
   }
   if(route==='/api/logout'){sessions.delete(token);res.setHeader('Set-Cookie','shri_admin=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict'+(process.env.SECURE_COOKIE==='1'?'; Secure':''));return send(200,{ok:true})}
   if(route==='/api/import-image'){
    const imported=await importRemoteImage(input.url);
    const name=randomUUID()+'.jpg',url='/media/'+name;
    fs.writeFileSync(path.join(store,'media',name),imported.bytes,{flag:'wx'});
    persist({...state,mediaAssets:[...(state.mediaAssets||[]),{id:name,url,sourceUrl:imported.sourceURL,sourceFormat:imported.sourceFormat,originalBytes:imported.originalBytes,bytes:imported.bytes.length,width:imported.width,height:imported.height,createdAt:new Date().toISOString()}]});
    return send(201,{url,width:imported.width,height:imported.height});
   }
   if(route==='/api/upload'){
    const bytes=Buffer.from(String(input.image),'base64');if(bytes.length<5||bytes.length>2500000||bytes.readUInt16BE(0)!==0xffd8||bytes.readUInt16BE(bytes.length-2)!==0xffd9)fail(400,'Please select a JPEG image.');
    const name=randomUUID()+'.jpg';fs.writeFileSync(path.join(store,'media',name),bytes);return send(201,{url:'/media/'+name});
   }
   if(route==='/api/memory-batch-save'){
    if(input.revision!==memoryState.revision)fail(409,'Memory Studio changed in another session. Reload before saving.');
    const b=input.batch||{},existing=memoryState.batches.find(x=>x.id===b.id),event=state.content.events.find(e=>e.id===b.eventId&&!e.draft);
    if(b.id&&!existing)fail(404,'Memory batch not found.');
    if(!event)fail(400,'Choose a published event.');
    if(!safeMemoryText(b.title,90))fail(400,'Enter a batch title (up to 90 characters).');
    if(!validImage(b.image))fail(400,'Upload the print image or enter a valid image URL.');
    if(b.caption!==undefined&&typeof b.caption!=='string'&&b.caption!=='')fail(400,'Invalid print caption.');
    if(String(b.caption||'').length>180)fail(400,'Print caption is too long.');
    const record={id:existing?.id||randomUUID(),code:existing?.code||memoryCode(),eventId:event.id,title:b.title.trim(),image:b.image,caption:String(b.caption||'').trim(),published:b.published===true,createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
    const batches=memoryState.batches.slice(),index=batches.findIndex(x=>x.id===record.id);if(index<0)batches.push(record);else batches[index]=record;
    persistMemories({...memoryState,revision:memoryState.revision+1,batches});return send(200,{revision:memoryState.revision,id:record.id,code:record.code});
   }
   if(route==='/api/memory-batch-delete'){
    if(input.revision!==memoryState.revision)fail(409,'Memory Studio changed in another session. Reload before deleting.');
    const batches=memoryState.batches.filter(b=>b.id!==input.id);if(batches.length===memoryState.batches.length)fail(404,'Memory batch not found.');
    const comments=memoryState.comments.filter(c=>c.batchId!==input.id);persistMemories({...memoryState,revision:memoryState.revision+1,batches,comments});return send(200,{revision:memoryState.revision});
   }
   if(route==='/api/memory-comment-review'){
    if(input.revision!==memoryState.revision)fail(409,'Memory Studio changed. Reload before moderating comments.');
    const index=memoryState.comments.findIndex(c=>c.id===input.id);if(index<0)fail(404,'Comment not found.');
    const comments=memoryState.comments.slice(),status=input.status;if(!['pending','approved','hidden'].includes(status))fail(400,'Invalid comment status.');
    comments[index]={...comments[index],status,featured:input.featured===true};persistMemories({...memoryState,revision:memoryState.revision+1,comments});return send(200,{revision:memoryState.revision});
   }
   if(route==='/api/memory-comment-delete'){
    if(input.revision!==memoryState.revision)fail(409,'Memory Studio changed. Reload before deleting comments.');
    const comments=memoryState.comments.filter(c=>c.id!==input.id);if(comments.length===memoryState.comments.length)fail(404,'Comment not found.');
    persistMemories({...memoryState,revision:memoryState.revision+1,comments});return send(200,{revision:memoryState.revision});
   }
   if(route==='/api/memory-comment-order'){
    if(input.revision!==memoryState.revision)fail(409,'Memory Studio changed. Reload before arranging comments.');
    if(!Array.isArray(input.orderedIds)||input.orderedIds.length>500)fail(400,'Invalid comment order.');
    const ids=new Set(input.orderedIds),comments=memoryState.comments.slice();if(ids.size!==input.orderedIds.length)fail(400,'Duplicate comment in order.');
    const batchComments=comments.filter(c=>c.batchId===input.batchId);if(input.orderedIds.some(id=>!batchComments.some(c=>c.id===id)))fail(400,'A comment does not belong to this batch.');
    input.orderedIds.forEach((id,position)=>{const c=comments.find(x=>x.id===id);c.position=position});
    batchComments.filter(c=>!ids.has(c.id)).forEach((c,i)=>{const target=comments.find(x=>x.id===c.id);target.position=input.orderedIds.length+i});
    persistMemories({...memoryState,revision:memoryState.revision+1,comments});return send(200,{revision:memoryState.revision});
   }
   if(route==='/api/event-order'){
    if(input.revision!==state.revision)fail(409,'Another edit was saved. Reload before ordering.');
    const category=input.category;
    if(category!=='all'&&!state.content.categories.some(c=>c.id===category))fail(400,'Choose a category.');
    const rows=state.content.events.filter(e=>category==='all'||[e.category,e.secondaryCategory].includes(category));
    const ids=input.ids;
    if(!Array.isArray(ids)||ids.length!==rows.length||new Set(ids).size!==ids.length||ids.some(id=>!rows.some(e=>e.id===id)))fail(400,'The order must contain each event exactly once.');
    persist({...state,revision:state.revision+1,eventOrder:{...state.eventOrder,[category]:ids}});return send(200,{revision:state.revision});
   }
   if(route==='/api/layout'){
    if(input.rev!==state.layout.rev)fail(409,'Another layout change was saved. Reload the page before editing again.');
    const slice=validLayout(String(input.page),input.layout),pages={...state.layout.pages};
    if(Object.keys(slice.items).length||Object.keys(slice.order).length)pages[input.page]=slice;else delete pages[input.page];
    persist({...state,layout:{rev:state.layout.rev+1,pages}});return send(200,{rev:state.layout.rev});
   }
   if(route!=='/api/save'&&route!=='/api/delete')fail(404,'Unknown operation.');
   if(input.revision!==state.revision)fail(409,'Another edit was saved. Reload the desk before saving again.');
   const group=input.group;if(!groups.includes(group))fail(400,'Unknown section.');
   const rows=state.content[group].slice(),i=rows.findIndex(r=>r.id===input.id);
   if(input.id&&i<0)fail(404,'Record missing.');
   if(route==='/api/delete'){if(fixed.has(group)||i<0)fail(400,'This record is required.');rows.splice(i,1)}
   else{if(fixed.has(group)&&group!=='categories'&&i<0)fail(400,'Choose an existing page.');const row=clean(group,input.record,rows[i]);if(i<0)rows.push(row);else rows[i]=row}
   const content={...state.content,[group]:rows};
   if(group==='categories'&&i<0){
    const category=rows.at(-1);
    content.footers=[...content.footers,{id:category.id,title:category.title,description:category.desc,facebook:'',instagram:'',youtube:'',linkedin:''}];
   }
   commit(content);return send(200,{revision:state.revision,id:input.id||rows.at(-1)?.id});
  }
  if(['/pages/services.html','/pages/competitions.html'].includes(route)&&['GET','HEAD'].includes(req.method)){res.writeHead(301,{Location:route.includes('services')?'/pages/about.html#services':'/pages/opportunities.html'+url.search});return res.end()}
  if(req.method!=='GET'&&req.method!=='HEAD')fail(405,'Method unavailable.');
  let file;
  if(route==='/admin'||route==='/admin/'||route==='/admin/index.html'){file=path.join(root,'admin/index.html');res.setHeader('X-Robots-Tag','noindex, nofollow')}
  else if(/^\/media\/[a-f0-9-]+\.jpg$/.test(route))file=path.join(store,route.slice(1));
  else if(route==='/'||/^\/(index|event|memory)\.html$|^\/pages\/[\w-]+\.html$|^\/assets\/(css|js|images)\/[\w.-]+$|^\/admin\/(desk|memories)\.(js|css|html)$/.test(route))file=path.join(root,route==='/'?'index.html':route.slice(1));
  else fail(404,'Page missing.');
  if(route.startsWith('/admin/'))res.setHeader('X-Robots-Tag','noindex, nofollow');
  if(!fs.existsSync(file)&&route.startsWith('/pages/')){
   const category=state.content.categories.find(c=>route==='/pages/'+c.id+'.html');
   if(category){
    const template=fs.readFileSync(path.join(root,'pages/science.html'),'utf8');
    return send(200,template.replace('data-edition="science"','data-edition="'+category.id+'"').replace('href="science.html"','href="'+category.id+'.html"').replaceAll('Science',()=>category.title.replaceAll('&','&amp;')),'text/html');
   }
  }
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())fail(404,'Page missing.');
  const missingEvent=route==='/pages/event-detail.html' && !data().events.some(e=>e.id===url.searchParams.get('id'));
  res.writeHead(missingEvent?404:200,{'Content-Type':mime[path.extname(file)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
 }catch(err){send(err.status||400,{error:err.status?err.message:'Unable to complete the request.'})}
}).listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('LiveCeylon is running on port '+(process.env.PORT||3000)));
