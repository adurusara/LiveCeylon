'use strict';
const $=s=>document.querySelector(s);
const groups={calendarSettings:'Calendar appearance',footers:'Footers and social links',categories:'Category sites',events:'Events and calendar',news:'News and Articles',orgs:'Organizations',competitions:'Opportunities',talent:'Talent profiles',aspire:'Aspire gallery',sponsors:'Sponsorship briefs',pages:'Page text'};
const labels={...{endDate:'End date (multi-day events)',eligibility:'Who can attend',documents:'Documents · title | HTTPS link per line',editions:'Previous editions · title | HTTPS link per line',sponsorship:'Sponsorship information',results:'Results and outcomes',registrationUrl:'Registration URL',contact:'Organizer contact details',lineup:'Performers and speakers · one per line',programme:'Programme · time | activity per line',admission:'Admission · tier | price per line',entryNotes:'Entry and accessibility notes · one per line',directions:'Directions to the venue',mapUrl:'Venue map URL'},secondaryCategory:'Second category (optional)',weekStart:'First day of the week',color:'Accent colour',glyph:'Category symbol',image:'Image URL or upload',cat:'Category',desc:'Description',kicker:'Category introduction',position:'Hero image vertical focus (%)',shortIntro:'Short introduction',who:'Eligibility',rulesUrl:'Rules link',officialUrl:'Official link',event:'Related event',gallery:'Gallery · one image URL | caption per line',packages:'Packages · one name | amount | description per line',benefits:'Benefits · one per line',featured:'Feature on category homepage',sample:'Label as sample content'};
let model,group='categories',selected=null;
const fixed=()=>['pages','categories','footers','calendarSettings'].includes(group);
function element(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el}
function option(value,text){const el=element('option',text);el.value=value;return el}
function notice(t){$('#notice').textContent=t}
async function api(url,payload){
 const response=await fetch('/api/'+url,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{cache:'no-store'});
 const result=await response.json();if(!response.ok){if(response.status===401){$('#desk').hidden=true;$('#login').hidden=false}throw Error(result.error)}return result;
}
async function importLinkedImages(record,previous={}){
 const external=value=>typeof value==='string'&&/^https?:\/\//i.test(value);
 const imported=new Map();
 async function resolve(value){if(!imported.has(value))imported.set(value,(await api('import-image',{url:value})).url);return imported.get(value)}
 if(external(record.image)&&record.image!==previous.image)record.image=await resolve(record.image);
 if(Array.isArray(record.gallery)){for(const item of record.gallery){if(external(item.image)&&!(previous.gallery||[]).some(old=>old.image===item.image))item.image=await resolve(item.image)}}
 return record;
}
function listen(el,event,fn){el.addEventListener(event,async e=>{try{await fn(e)}catch(err){notice(err.message)}})}
function list(){
 const nav=$('#list');nav.replaceChildren();
 const q=$('#query').value.toLowerCase();
 for(const row of model.content[group]){
  if(!(row.name||row.title).toLowerCase().includes(q))continue;
  const b=element('button',(row.draft?'Draft · ':'')+(row.name||row.title));b.type='button';b.setAttribute('aria-current',row.id===selected);b.onclick=()=>edit(row);nav.append(b);
 }
 if(!nav.children.length)nav.textContent='No matching records.';
}
async function imageFile(file){
 const image=await createImageBitmap(file);
 const ratio=Math.min(1,1800/Math.max(image.width,image.height)),canvas=element('canvas');
 canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close();
 return (await api('upload',{image:canvas.toDataURL('image/jpeg',.85).split(',')[1]})).url;
}
function editorField(key,val,row){
 const field=group==='events' && model.audienceFields?.[key];
 const wrap=element('label',field?.label||labels[key]||(/^text\d+$/.test(key)?'Page text · '+key.slice(4):key[0].toUpperCase()+key.slice(1)));
 let f;
 if(field?.options){
  f=element('select');f.append(option('','Unspecified'));
  field.options.forEach(v=>f.append(option(v,v)));f.value=val||'';
 }else if(key==='weekStart'){
  f=element('select');['Sunday','Monday'].forEach(day=>f.append(option(day,day)));f.value=val;
 }else if(key==='secondaryCategory'||key==='cat'||(key==='category'&&group==='events')||key==='event'){
  f=element('select');if(key==='event'||key==='secondaryCategory')f.append(option('','None'));
  const rows=key==='event'?model.content.events:model.content.categories;rows.forEach(r=>f.append(option(r.id,r.title)));if(val)f.value=val;
 }else if(['featured','sample','draft','verified'].includes(key)){
  f=element('input');f.type='checkbox';f.checked=!!val;
 }else{
  const multi=['eligibility', 'documents', 'editions', 'sponsorship', 'results', 'lineup', 'programme','admission','entryNotes','directions','benefits','packages','gallery','details','summary','desc','description','intro','bio','audience'].includes(key)||key.startsWith('text');
  f=element(multi?'textarea':'input');
  if(!multi)f.type=key==='color'?'color':['date','endDate'].includes(key)&&group!=='sponsors'?'date':['position','partners','events'].includes(key)?'number':'text';
  f.value=Array.isArray(val)?val.map(v=>Array.isArray(v)?v.join(' | '):typeof v==='object'?v.image+' | '+(v.caption||''):v).join('\n'):val??'';
 }
 f.name=key;wrap.append(f);
 if(key==='image'){
  const preview=element('img');preview.alt='Current image';const refresh=()=>{preview.hidden=!f.value;if(f.value)preview.src=f.value};refresh();f.onchange=refresh;wrap.append(preview);
  const file=element('input');file.type='file';file.accept='image/*';file.setAttribute('aria-label','Upload image');
  listen(file,'change',async()=>{if(!file.files[0])return;const submit=$('#save');submit.disabled=true;try{f.value=await imageFile(file.files[0]);refresh();notice('Image ready. Save the record to apply it.')}finally{submit.disabled=false}});wrap.append(file);
 }
 return wrap;
}
function edit(row={}){
 selected=row.id||null;list();const form=$('#editor');form.replaceChildren(element('h2',selected?(row.name||row.title):'New record'));
 const keys=group==='pages'?Object.keys(row).filter(k=>!['id','title'].includes(k)):model.fields[group];
 keys.forEach(k=>form.append(editorField(k,row[k],row)));
 if(!fixed()){const field=editorField('draft',row.draft??!selected,row);field.firstChild.textContent='Keep as draft (hidden from visitors)';form.append(field)}
 const actions=element('div');actions.className='actions';const save=element('button','Save changes');save.id='save';actions.append(save);
 if(selected&&!fixed()){
  const del=element('button','Delete record');del.type='button';del.className='danger';
  listen(del,'click',async()=>{if(!confirm('Permanently delete this record?'))return;await api('delete',{group,id:selected,revision:model.revision});await load();notice('Record deleted.')});actions.append(del);
 }
 form.append(actions);
}
async function load(id){
 model=await api('desk');$('#login').hidden=true;$('#desk').hidden=false;$('#group').value=group;$('#create').hidden=fixed()&&group!=='categories';
 edit(model.content[group].find(r=>r.id===id)||model.content[group][0]||{});
}
Object.entries(groups).forEach(([k,v])=>$('#group').append(option(k,v)));
listen($('#login'),'submit',async e=>{e.preventDefault();await api('login',{password:e.target.password.value});e.target.reset();await load();notice('')});
listen($('#logout'),'click',async()=>{await api('logout',{});location.reload()});
$('#group').onchange=()=>{group=$('#group').value;$('#query').value='';$('#create').hidden=fixed()&&group!=='categories';edit(model.content[group][0]||{});notice('')};
document.querySelectorAll('[data-shortcut]').forEach(button=>button.onclick=()=>{
 group=button.dataset.shortcut;$('#group').value=group;$('#group').onchange();
 if(button.dataset.new)edit(group==='categories'?{color:'#36adc2',glyph:'✦',position:50}:{});
 $('#editor').scrollIntoView({block:'start',behavior:'smooth'});
});
$('#query').oninput=list;$('#create').onclick=()=>edit(group==='categories'?{color:'#36adc2',glyph:'✦',position:50}:{});
listen($('#editor'),'submit',async e=>{
 e.preventDefault();const record={};
 for(const f of e.target.elements){if(!f.name)continue;let value=f.type==='checkbox'?f.checked:f.value;
  if(['gallery','packages','benefits'].includes(f.name))value=value.split('\n').map(v=>v.trim()).filter(Boolean).map(v=>{const parts=v.split('|').map(x=>x.trim());return f.name==='gallery'?{image:parts[0],caption:parts.slice(1).join(' | ')}:f.name==='packages'?parts:v});
  record[f.name]=value;
 }
 const submit=$('#save');submit.disabled=true;try{notice('Checking images and saving…');await importLinkedImages(record,model.content[group].find(r=>r.id===selected)||{});const result=await api('save',{group,id:selected,revision:model.revision,record});await load(result.id);notice(record.draft?'Draft saved.':'Changes published.')}finally{submit.disabled=false}
});
load().catch(err=>{if(err.message!=='Sign in to the publishing desk.')notice(err.message)});
