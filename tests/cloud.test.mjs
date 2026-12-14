import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleCloud} from '../lib/cloud-core.mjs';
import eventPage from '../lib/event-page.mjs';
import fs from 'node:fs';
const password='test-cloud-password-only';
function storage(){let value=null,etag=0;const media=new Map();return {async load(){return value?{value:structuredClone(value),etag:String(etag)}:null},async save(v,expected){if((value?String(etag):undefined)!==expected)return false;value=structuredClone(v);etag++;return true},async putMedia(n,b){media.set(n,Uint8Array.from(b))},async getMedia(n){return media.get(n)||null},async eventPage(){return eventPage}}}
const makeEvent=(title,category='science')=>({title,type:'Workshop',date:'2030-01-01',time:'10:00',organizer:'Test organizer',location:'Test venue',status:'Confirmed',description:'Test-only event',category,draft:false});
test('Serverless API, durable order, layout, permissions, and media',async()=>{
 const adapter=storage();let cookie='';const call=async(route,expected=200,body,auth=false)=>{const h={};if(auth)h.cookie=cookie;if(body!==undefined){h['content-type']='application/json';h.origin='https://live.example'}const r=await handleCloud(new Request('https://live.example'+route,{headers:h,method:body===undefined?'GET':'POST',body:body===undefined?undefined:JSON.stringify(body)}),adapter,{password,ip:'test'});assert.equal(r.status,expected,route+' '+await r.clone().text());return r};
 const json=async(...args)=>(await call(...args)).json();
 await call('/api/desk',401);await call('/api/layout',401,{rev:0,page:'science.html',layout:{}});await call('/api/login',401,{password:'wrong'});
 cookie=(await call('/api/login',200,{password})).headers.get('set-cookie').split(';')[0];
 const desk=await json('/api/desk',200,undefined,true);assert.equal(desk.content.categories.length,6);assert.ok(desk.content.pages.find(p=>p.id==='about').serviceText1);assert.ok(!desk.content.pages.find(p=>p.id==='services'));
 let rev=desk.revision;const a=await json('/api/save',200,{group:'events',revision:rev,record:makeEvent('A')},true);rev=a.revision;const b=await json('/api/save',200,{group:'events',revision:rev,record:makeEvent('B')},true);rev=b.revision;
 await call('/api/event-order',400,{revision:rev,category:'science',ids:[b.id,b.id,'explore-26']},true);await call('/api/event-order',200,{revision:rev,category:'science',ids:[b.id,a.id,'explore-26']},true);await call('/api/event-order',409,{revision:rev,category:'science',ids:[a.id,b.id]},true);
 const publicData=await (await call('/assets/js/data.js')).text();assert.ok(publicData.includes('window.SHRI_EVENT_ORDER='+JSON.stringify({science:[b.id,a.id,'explore-26']})));await call('/pages/event-detail.html?id='+a.id);await call('/pages/event-detail.html?id=missing',404);
 const layout=await json('/layout.json');const slice={items:{'logo':{logo:'plate',s:{opacity:'0.8'}},'event':{w:70,h:180,t:'Renamed'}},order:{'grid':[b.id,a.id]}};
 await call('/api/layout',200,{rev:layout.rev,page:'science.html?tab=events',layout:slice},true);assert.deepEqual((await json('/layout.json')).pages['science.html?tab=events'],slice);await call('/api/layout',409,{rev:layout.rev,page:'science.html?tab=events',layout:slice},true);
 const jpeg=Buffer.from([255,216,255,224,0,255,217]);const upload=await json('/api/upload',201,{image:jpeg.toString('base64')},true);assert.deepEqual(Buffer.from(await (await call(upload.url)).arrayBuffer()),jpeg);
 const m=await json('/api/memory-admin',200,undefined,true);const batch=await json('/api/memory-batch-save',200,{revision:m.revision,batch:{eventId:a.id,title:'Cloud memory',image:upload.url,published:true}},true);await call('/api/public/memory-comment',201,{code:batch.code,name:'Visitor',message:'A memory',consent:true});assert.equal((await json('/api/public/memory?code='+batch.code)).comments.length,0);
 const updated=await json('/api/memory-admin',200,undefined,true);await call('/api/memory-comment-review',200,{revision:updated.revision,id:updated.comments[0].id,status:'approved'},true);assert.equal((await json('/api/public/memory?code='+batch.code)).comments.length,1);
 await call('/api/logout',200,{},true);await call('/api/session',401,undefined,true);
});
test('Concurrent initial writes cannot both succeed',async()=>{const a=storage();const login=()=>handleCloud(new Request('https://live.example/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password})}),a,{password});const results=await Promise.all([login(),login()]);assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);assert.equal(results.find(r=>r.status===409).headers.get('set-cookie'),null)});

test('EXPLORE can be edited, dated and removed without being re-added',async()=>{
 const adapter=storage();
 let cookie='';
 async function request(route,body){
  const res=await handleCloud(new Request('https://live.example/api/'+route,{
   headers:{cookie,origin:'https://live.example','content-type':'application/json'},
   method:body?'POST':'GET',body:JSON.stringify(body)
  }),adapter,{password,ip:'127.0.0.1'});
  assert.equal(res.status,200);
  if(route==='login')cookie=res.headers.get('set-cookie').split(';')[0];
  return res.json();
 }
 await request('login',{password});
 const desk=await request('desk');
 const event=desk.content.events.find(e=>e.id==='explore-26');
 assert.equal(event.gallery.length,3);
 const base={group:'events',id:event.id};
 const edit=await request('save',{...base,revision:desk.revision,record:{...event,time:'TBA'}});
 const dated=await request('save',{...base,revision:edit.revision,record:{date:'2027-01-01'}});
 assert.equal((await request('desk')).content.events[0].date,'2027-01-01');
 await request('delete',{...base,revision:dated.revision});
 assert.deepEqual((await request('desk')).content.events,[]);
});

test('new category, footer and two-category membership use the same publishing state',async()=>{
 const adapter=storage();let cookie='';
 async function call(route,body,status=200,auth=true){
  const res=await handleCloud(new Request('https://live.example'+route,{method:body?'POST':'GET',headers:{cookie:auth?cookie:'','content-type':'application/json',origin:'https://live.example'},body:body?JSON.stringify(body):undefined}),adapter,{password,ip:'category-test'});
  assert.equal(res.status,status,route+' '+await res.clone().text());return res;
 }
 cookie=(await call('/api/login',{password})).headers.get('set-cookie').split(';')[0];
 let desk=await (await call('/api/desk')).json();
 const category={title:'Environment',color:'#228866',glyph:'E',position:50,kicker:'Explore nature',desc:'Environmental events'};
 let result=await (await call('/api/save',{group:'categories',revision:desk.revision,record:category})).json();
 const categoryId=result.id;
 desk=await (await call('/api/desk')).json();
 assert.ok(desk.content.categories.some(c=>c.id===categoryId));
 assert.ok(desk.content.footers.some(c=>c.id===categoryId));
 await call('/api/save',{group:'categories',revision:desk.revision,record:category},400);
 await call('/api/delete',{group:'categories',revision:desk.revision,id:categoryId},400);
 const event={...makeEvent('Cross-category research'),secondaryCategory:categoryId};
 result=await (await call('/api/save',{group:'events',revision:desk.revision,record:event})).json();
 const eventId=result.id;
 let pub=await (await call('/assets/js/data.js',undefined,200,false)).text();
 assert.ok(pub.includes(eventId));assert.ok(pub.includes(categoryId));
 desk=await (await call('/api/desk')).json();
 assert.equal(desk.content.events.filter(e=>e.id===eventId).length,1);
 assert.equal(desk.content.events.find(e=>e.id===eventId).secondaryCategory,categoryId);
 await call('/api/event-order',{category:categoryId,ids:[eventId],revision:desk.revision});
 desk=await (await call('/api/desk')).json();
 await call('/api/save',{group:'events',id:eventId,revision:desk.revision,record:{...event,secondaryCategory:'science'}},400);
 await call('/api/save',{group:'events',id:eventId,revision:desk.revision,record:{...event,secondaryCategory:'missing'}},400);
 await call('/api/save',{group:'events',id:eventId,revision:desk.revision,record:{...event,secondaryCategory:''}});
 desk=await (await call('/api/desk')).json();
 assert.equal(desk.content.events.find(e=>e.id===eventId).secondaryCategory,'');
});
