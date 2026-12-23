import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {handleCloud} from '../lib/cloud-core.mjs';
import {initial} from '../lib/seed.mjs';
import '../assets/js/event-blocks.js';
const schema=globalThis.LCEventBlocks;
const block=(id,type,data={})=>({id,type,title:id,width:'half',hidden:false,text:'',url:'',items:[],...data});
const validate=blocks=>schema.validate(blocks,(status,message)=>{throw Object.assign(Error(message),{status})});
test('schema accepts all block types and rejects unsafe input',()=>{
 for(const type of Object.keys(schema.types))assert.equal(validate([block('custom-'+type,type)])[0].type,type);
 for(const invalid of [
  [block('x','unknown')],[block('x','text',{text:'<script>alert(1)</script>'})],
  [block('x','button',{url:'javascript:alert(1)'})],[block('x','image',{url:'data:text/html,test'})],
  [block('x','documents',{items:[{label:'File',value:'javascript:alert(1)'}]})],
  [block('x','gallery',{items:[{label:'Image',value:'//bad.example/image'}]})],
  [block('x','text'),block('x','text')],[block('x','text',{width:'999%'})],
  [block('x','field',{source:'__proto__'})],Array.from({length:81},(_,i)=>block('b'+i,'text'))
 ])assert.throws(()=>validate(invalid),{status:400});
});
test('legacy sections retained, order and hidden flags preserved',()=>{
 const legacy=schema.defaults({id:'explore-26'});
 assert.equal(legacy.find(b=>b.id==='programme').title,'Completed lectures');
 assert.equal(schema.defaults({description:'About',programme:'Programme',lineup:'Panel',gallery:[{}]}).find(b=>b.id==='lineup').width,'full');
 const saved=[block('extra','text',{text:'Hello'}),{...legacy[0],hidden:true}];
 const merged=schema.blocks({eventBlocks:saved});
 assert.equal(merged[0].id,'extra');assert.equal(merged[1].hidden,true);
 assert.equal(merged.filter(b=>b.type==='field').length,legacy.length);
});
test('cloud authentication, optional dates, round trip, validation and published records',async()=>{
 let storage,etag=0,cookie='';
 const adapter={load:async()=>storage&&{value:structuredClone(storage),etag},
  save:async(value,prior)=>{if(storage&&prior!==etag)return false;storage=structuredClone(value);etag++;return true},
  eventPage:async()=>'<html></html>'};
 const password='fixture-password-not-production';
 async function api(path,body,auth=true){
  const headers={...(auth&&cookie?{cookie}:{}),...(body!==undefined?{'content-type':'application/json'}:{})};
  return handleCloud(new Request('https://example.test'+path,{headers,method:body===undefined?'GET':'POST',...(body!==undefined?{body:JSON.stringify(body)}:{})}),adapter,{password,ip:'test'});
 }
 assert.equal((await api('/api/save',{group:'events',record:{}},false)).status,401);
 const login=await api('/api/login',{password});assert.equal(login.status,200);
 cookie=login.headers.get('set-cookie').split(';')[0];
 let desk=await (await api('/api/desk')).json();
 const existing=desk.content.events.find(e=>e.id==='explore-26');assert.ok(existing);
 const blocks=[block('custom-1','faq',{items:[{label:'Q?',value:'A'}]}),block('custom-2','documents',{items:[{label:'PDF',value:'https://example.test/file.pdf'}]}),{...schema.defaults(existing)[0],hidden:true}];
 let response=await api('/api/save',{group:'events',id:existing.id,revision:desk.revision,record:{...existing,eventBlocks:blocks}});
 assert.equal(response.status,200,await response.clone().text());
 desk=await (await api('/api/desk')).json();
 const changed=desk.content.events.find(e=>e.id===existing.id);
 assert.deepEqual(changed.gallery,existing.gallery);assert.equal(changed.description,existing.description);assert.deepEqual(changed.eventBlocks,validate(blocks));
 response=await api('/api/save',{group:'events',revision:desk.revision,record:{title:'Undated fixture',category:'arts',date:'',dateNote:'To be announced',eventBlocks:blocks,draft:true}});
 assert.equal(response.status,200,await response.clone().text());const {id}=await response.json();
 desk=await (await api('/api/desk')).json();
 assert.ok(desk.content.events.some(e=>e.id===id&&e.date===''));
 assert.ok(!(await (await api('/assets/js/data.js',undefined,false)).text()).includes('Undated fixture'));
 response=await api('/api/save',{group:'events',id,revision:desk.revision,record:{title:'Bad',eventBlocks:[block('unsafe','button',{url:'javascript:alert(1)'})]}});
 assert.equal(response.status,400);
 response=await api('/api/save',{group:'events',id,revision:desk.revision,record:{draft:false}});
 assert.equal(response.status,200,await response.clone().text());
 assert.ok((await (await api('/assets/js/data.js',undefined,false)).text()).includes('Undated fixture'));
 assert.equal((await api('/api/save',{group:'events',id,revision:desk.revision,record:{title:'Stale'}})).status,409);
});
class El {
 constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.dataset={};this.style={setProperty(){}};this.classList={add:c=>this.className=((this.className||'')+' '+c).trim(),toggle(){}}}
 append(...els){for(const el of els){this.children.push(el);el.parent=this}}
 replaceChildren(...els){this.children=[];this.append(...els)}
 setAttribute(k,v){this[k]=v} get childElementCount(){return this.children.length} get firstChild(){return this.children[0]}
 all(){return [this,...this.children.flatMap(e=>e.all())]}
 querySelector(tag){return this.all().find(e=>e.tag===tag)} remove(){this.parent.children=this.parent.children.filter(e=>e!==this)}
 showModal(){this.open=true} close(){this.open=false} contains(e){return this.all().includes(e)}
}
function render(event){
 const host=new El('main'),body=new El('body');body.append(host);
 const document={body,getElementById:()=>host,querySelector:()=>({}),createElement:t=>new El(t),createTextNode:t=>new El('#text',t)};
 const site={...initial.content,events:[event],eventCategories:e=>initial.content.categories.filter(c=>c.id===e.category),art:()=>'/fallback'};
 const ctx=vm.createContext({window:{SHRI:site},document,location:{search:'?id='+event.id},URLSearchParams,URL,matchMedia:()=>({matches:true}),setTimeout,clearTimeout,eventAudienceLabels:()=>[]});
 for(const name of ['event-blocks','poster-stage','event-guide'])vm.runInContext(fs.readFileSync(new URL('../assets/js/'+name+'.js',import.meta.url),'utf8'),ctx);
 return {host,body};
}
test('render all six themes with no media/date, optional blocks, order and full image viewing',()=>{
 for(const cat of initial.content.categories){
  const event={id:'one',title:'Example',category:cat.id,date:'',image:'',gallery:[],eventBlocks:[
   block('a','announcement',{text:'**Notice**'}),block('b','table',{items:[{label:'Key',value:'Value'}]}),
   block('c','text',{text:'Hidden',hidden:true}),block('d','image',{url:'https://example.test/pic.jpg'}),
   block('e','gallery',{items:[{label:'1',value:'https://example.test/one.jpg'},{label:'2',value:'https://example.test/two.jpg'}]})
  ]};
  const {host,body}=render(event),els=host.all();
  assert.ok(els.find(e=>e.className?.includes('no-event-media')));
  assert.ok(!els.some(e=>e.textContent==='Date to be announced'));
  assert.deepEqual(els.filter(e=>e.dataset.eventBlock).map(e=>e.dataset.eventBlock),['a','b','d','e']);
  els.find(e=>e.className==='event-image-button').onclick();assert.ok(body.all().find(e=>e.tag==='dialog').open);
  const stage=els.find(e=>e.className?.includes('photo-loop'));
  stage.all().find(e=>e['aria-label']==='Previous poster').onclick();
  assert.equal(stage.all().find(e=>e.dataset.slot===0).firstChild.src,'https://example.test/two.jpg');
 }
});
