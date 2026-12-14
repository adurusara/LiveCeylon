import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const secret='test-only-password-not-for-deployment';
const seed=JSON.parse(fs.readFileSync('data/initial-published.json','utf8'));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'liveceylon-test-'));
const listener=net.createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
const base=`http://127.0.0.1:${port}`;
let child,cookie='',revision,batch,recordId,upload;
async function start(){child=spawn(process.execPath,['server.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:String(port),DATA_DIR:temp,ADMIN_PASSWORD:secret,SECURE_COOKIE:'0',NODE_ENV:'test'},stdio:['ignore','pipe','pipe']});let log='';child.stderr.on('data',b=>log+=b);for(let i=0;i<100;i++){if(child.exitCode!==null)throw Error(log);try{if((await fetch(base+'/health')).ok)return}catch{}await new Promise(r=>setTimeout(r,50))}throw Error('Server did not start: '+log)}
async function stop(){if(child&&child.exitCode===null){child.kill();await once(child,'exit')}}
async function req(route,expected=200,body,auth=false){const headers={};if(auth)headers.cookie=cookie;if(body!==undefined){headers['Content-Type']='application/json';headers.origin=base}const r=await fetch(base+route,{headers,method:body===undefined?'GET':'POST',body:body===undefined?undefined:JSON.stringify(body)});assert.equal(r.status,expected,`${route}: ${r.status} != ${expected}`);return r}
async function json(...args){return (await req(...args)).json()}
test('Launch and publishing integration',async t=>{try{
 await start();
 await t.test('all public/admin pages and logo load; private files stay private',async()=>{
  const pages=fs.readdirSync('pages').filter(p=>p.endsWith('.html'));
  for(const page of pages)await req('/pages/'+page,page==='event-detail.html'?404:200);
  for(const route of ['/','/index.html','/memory.html','/event.html','/admin','/admin/','/admin/index.html','/admin/memories.html','/assets/images/liveceylon-logo.webp','/assets/images/liveceylon-logo-dark-surface.webp','/health'])await req(route);
  for(const route of ['/server.mjs','/storage/published.json','/data/initial-published.json','/.env','/pages/not-real.html','/pages/event-detail.html?id=not-real'])await req(route,404);
  for(const route of ['/api/desk','/api/session','/api/memory-admin'])await req(route,401);
  const layout=await json('/layout.json');assert.deepEqual(layout,seed.layout);
  const publicSource=await (await req('/assets/js/data.js')).text();const publicContent=JSON.parse(publicSource.slice('window.SHRI='.length,publicSource.indexOf(';\n\n/* Generated artwork')));
  for(const group of ['news','orgs','sponsors','talent','aspire','competitions'])assert.deepEqual(publicContent[group],[],group);
  assert.deepEqual(publicContent.events.map(e=>e.id),['explore-26']);
  assert.equal(publicContent.events[0].category,'science');
  assert.equal(publicContent.events[0].date,'');
  await req('/pages/event-detail.html?id=explore-26');
  for(const item of publicContent.events[0].gallery) await req(item.image);
  assert.equal(publicContent.categories.length,6);
  for(const id of ['visakha-kala-ulela-2026','skills-expo-2026','nsf-school-research-symposium-2026','sri-lanka-astronomy-olympiad-2026','aetherix-2026'])await req('/pages/event-detail.html?id='+id,404);
 });
 await t.test('login, draft visibility, publication, stale revision and upload',async()=>{
  await req('/api/login',401,{password:'wrong'});const r=await req('/api/login',200,{password:secret});cookie=r.headers.get('set-cookie').split(';')[0];assert.match(r.headers.get('set-cookie'),/HttpOnly.*SameSite=Strict/);
  const desk=await json('/api/desk',200,undefined,true);revision=desk.revision;assert.deepEqual(desk.content.events.map(e=>e.id),['explore-26']);for(const group of ['news','orgs','sponsors','talent','aspire','competitions'])assert.deepEqual(desk.content[group],[],group);
  const record={title:'Launch test event',type:'Workshop',date:'2030-01-01',time:'10:00',organizer:'Test organizer',location:'Test venue',status:'Confirmed',description:'Test-only event',category:'science',draft:true};
  let saved=await json('/api/save',200,{group:'events',revision,record},true);revision=saved.revision;recordId=saved.id;
  await req('/pages/event-detail.html?id='+recordId,404);
  await req('/api/save',409,{group:'events',revision:revision-1,id:recordId,record},true);
  saved=await json('/api/save',200,{group:'events',revision,id:recordId,record:{...record,draft:false}},true);revision=saved.revision;
  await req('/pages/event-detail.html?id='+recordId);
  const publicData=await (await req('/assets/js/data.js')).text();assert.ok(publicData.includes(recordId));
  // A tiny JPEG fixture; server checks format markers and size, not image decoding.
  const bytes=Buffer.from([255,216,255,224,0,255,217]);upload=(await json('/api/upload',201,{image:bytes.toString('base64')},true)).url;assert.deepEqual(Buffer.from(await (await req(upload)).arrayBuffer()),bytes);
  await req('/api/upload',400,{image:'invalid'},true);
 });
 await t.test('memory batch, pending note, approval and anonymous access',async()=>{
  let m=await json('/api/memory-admin',200,undefined,true);
  batch=await json('/api/memory-batch-save',200,{revision:m.revision,batch:{eventId:recordId,title:'Test memory',image:upload,caption:'Test',published:true}},true);
  const route='/api/public/memory?code='+batch.code;assert.equal((await json(route)).comments.length,0);
  await req('/api/public/memory-comment',201,{code:batch.code,name:'Test visitor',message:'Test note',consent:true});assert.equal((await json(route)).comments.length,0);
  m=await json('/api/memory-admin',200,undefined,true);await req('/api/memory-comment-review',200,{revision:m.revision,id:m.comments[0].id,status:'approved',featured:true},true);assert.equal((await json(route)).comments.length,1);
  assert.equal((await json('/api/public/memory-batches?eventId='+recordId)).batches.length,1);
 });
 await t.test('restart preserves layout, uploads, publications and moderated notes',async()=>{
  await stop();await start();await req('/pages/event-detail.html?id='+recordId);await req(upload);assert.equal((await json('/api/public/memory?code='+batch.code)).comments.length,1);assert.deepEqual(await json('/layout.json'),seed.layout);await req('/api/session',401,undefined,true);
 });
 await t.test('logout revokes the session',async()=>{const r=await req('/api/login',200,{password:secret});cookie=r.headers.get('set-cookie').split(';')[0];await req('/api/logout',200,{},true);await req('/api/session',401,undefined,true)});
 }finally{await stop();fs.rmSync(temp,{recursive:true,force:true})}});
