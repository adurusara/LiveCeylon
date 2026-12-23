'use strict';
const $=s=>document.querySelector(s);
const groups={calendarSettings:'Calendar appearance',footers:'Footers and social links',categories:'Category sites',events:'Events and calendar',news:'News and Articles',orgs:'Organizations',competitions:'Opportunities',talent:'Talent profiles',aspire:'Aspire gallery',sponsors:'Sponsorship briefs',pages:'Page text'};
const labels={...{endDate:'End date (multi-day events)',eligibility:'Who can attend',documents:'Documents · title | HTTPS link per line',editions:'Previous editions · title | HTTPS link per line',sponsorship:'Sponsorship information',results:'Results and outcomes',registrationUrl:'Registration URL',contact:'Organizer contact details',lineup:'Performers and speakers · one per line',programme:'Programme · time | activity per line',admission:'Admission · tier | price per line',entryNotes:'Entry and accessibility notes · one per line',directions:'Directions to the venue',mapUrl:'Venue map URL'},secondaryCategory:'Second category (optional)',weekStart:'First day of the week',color:'Accent colour',glyph:'Category symbol',image:'Image URL or upload',cat:'Category',desc:'Description',kicker:'Category introduction',position:'Hero image vertical focus (%)',shortIntro:'Short introduction',who:'Eligibility',rulesUrl:'Rules link',officialUrl:'Official link',event:'Related event',gallery:'Gallery · one image URL | caption per line',packages:'Packages · one name | amount | description per line',benefits:'Benefits · one per line',featured:'Feature on category homepage',sample:'Label as sample content'};
const params=new URLSearchParams(location.search);
let model,group=params.has('event')?'events':'categories',selected=null,blockState=null;
Object.assign(labels,{dateNote:'Date display text (optional, e.g. To be announced)',registrationLabel:'Registration button label',dateLabel:'Date heading (default: When)',venueLabel:'Venue heading (default: Where)',audienceLabel:'Audience heading (default: Who)',hideHeroImages:'Hide header images',hideEventDate:'Hide header date',hideEventVenue:'Hide header venue',hideEventAudience:'Hide header audience',hideRegistration:'Hide registration button',date:'Start date (optional for events)'});
const fixed=()=>['pages','categories','footers','calendarSettings'].includes(group);
function element(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el}
function option(value,text){const el=element('option',text);el.value=value;return el}
function notice(t){$('#notice').textContent=t}
async function api(url,payload){
 const response=await fetch('/api/'+url,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{cache:'no-store'});
 const result=await response.json();if(!response.ok){if(response.status===401){$('#desk').hidden=true;$('#login').hidden=false}throw Error(result.error)}return result;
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
 }else if(['featured','sample','draft','verified','hideHeroImages','hideEventDate','hideEventVenue','hideEventAudience','hideRegistration'].includes(key)){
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
function eventBuilder(row,form,keys){
 const schema=globalThis.LCEventBlocks;
 const linked=new Set(schema.legacy.map(x=>x[2]).concat(['status','link','mapUrl']));
 const basic=element('fieldset');basic.className='event-editor-basic';
 basic.append(element('legend','Event details'));
 for(const k of keys)if(k!=='eventBlocks'&&!linked.has(k))basic.append(editorField(k,row[k],row));
 const help=element('small','The date, category and title power search and calendars. Leave unconfirmed details blank or enter date display text. Cover and gallery images are optional.');
 basic.prepend(help);form.append(basic);
 if(row.id&&!row.draft){const view=element('a','View published event ↗');view.href='/pages/event-detail.html?id='+encodeURIComponent(row.id);view.target='_blank';view.rel='noopener';form.append(view)}
 const panel=element('section');panel.className='builder-panel';panel.append(element('h2','Page content'));
 panel.append(element('p','Arrange sections below. Hidden blocks retain their content and are skipped visually; they are not private. Use drafts for confidential content. Empty sections are skipped.'));
 const list=element('div');list.className='builder-list';
 const add=element('div');add.className='builder-add';
 const type=element('select');type.setAttribute('aria-label','Content block type');
 for(const [key,title] of Object.entries(schema.types))type.append(option(key,title));
 const addButton=element('button','Add block');addButton.type='button';
 add.append(type,addButton);panel.append(list,add);form.append(panel);
 const entries=[];let dragging=null;
 const control=(label,value,multi=false)=>{const wrap=element('label',label);const input=element(multi?'textarea':'input');input.value=value??'';wrap.append(input);return {wrap,input}};
 const button=(label,fn)=>{const b=element('button',label);b.type='button';b.onclick=fn;return b};
 function draw(){for(const e of entries)list.append(e.el);entries.forEach((e,i)=>{e.up.disabled=i===0;e.down.disabled=i===entries.length-1})}
 function make(block,expanded=false){
  const el=element('details');el.className='builder-block';el.id='edit-block-'+block.id;el.open=expanded;
  const summary=element('summary',block.title||schema.types[block.type]||'Section');
  summary.draggable=true;
  summary.ondragstart=e=>{dragging=entry;e.dataTransfer.setData('text/plain',block.id);e.dataTransfer.effectAllowed='move'};
  summary.ondragend=()=>{dragging=null};
  el.ondragover=e=>{if(dragging&&dragging!==entry){e.preventDefault();e.dataTransfer.dropEffect='move'}};
  el.ondrop=e=>{if(!dragging||dragging===entry)return;e.preventDefault();const moving=dragging;dragging=null;entries.splice(entries.indexOf(moving),1);const i=entries.indexOf(entry);entries.splice(i+(e.clientY>summary.getBoundingClientRect().bottom?1:0),0,moving);draw()};
  el.append(summary);
  el.append(element('small',block.type==='field'?'Linked event field · '+schema.legacy.find(x=>x[2]===block.source)?.[1]:schema.types[block.type]));
  const actions=element('div');actions.className='builder-actions';
  const entry={el,block};
  const move=delta=>{const i=entries.indexOf(entry),j=i+delta;if(j<0||j>=entries.length)return;[entries[i],entries[j]]=[entries[j],entries[i]];draw();el.open=true};
  entry.up=button('↑ Move up',()=>move(-1));entry.down=button('↓ Move down',()=>move(1));
  actions.append(entry.up,entry.down);
  if(block.type!=='field'){
   actions.append(button('Duplicate',()=>{const clone={...entry.read(),id:crypto.randomUUID()};make(clone,true);draw()}),button('Remove',()=>{if(!confirm('Remove this block from the event?'))return;entries.splice(entries.indexOf(entry),1);el.remove();draw()}));
  }
  el.append(actions);
  const heading=control('Section title',block.title);heading.input.oninput=()=>summary.textContent=heading.input.value||schema.types[block.type]||'Section';
  const width=element('label','Section width');const size=element('select');size.append(option('half','Half width'),option('full','Full width'));size.value=block.width;width.append(size);
  const hidden=element('label','Hide this section');const hide=element('input');hide.type='checkbox';hide.checked=block.hidden;hidden.append(hide);
  el.append(heading.wrap,width,hidden);
  const body=element('div');el.append(body);
  let textInput,urlInput,items=[];
  if(block.type==='field'){
   const fields=[block.source,...(block.source==='description'?['status','link']:block.source==='directions'?['mapUrl']:[])];
   for(const k of fields)body.append(editorField(k,row[k],row));
   if(block.source==='gallery'){
    const f=body.querySelector('[name="gallery"]');const file=element('input');file.type='file';file.accept='image/*';file.setAttribute('aria-label','Upload gallery image');
    listen(file,'change',async()=>{if(!file.files[0])return;const save=$('#save');save.disabled=true;try{const url=await imageFile(file.files[0]);f.value+=(f.value?'\n':'')+url+' | ';notice('Image ready. Add a caption and save.')}finally{save.disabled=false;file.value=''}});
    body.append(file);
   }
  }else if(!['heading','divider'].includes(block.type)){
   const content=control('Content (optional; **bold** supported)',block.text,true);textInput=content.input;body.append(content.wrap);
   if(schema.urls.includes(block.type)){
    const address=control(block.type==='image'?'Image URL':block.type==='venue'?'Map URL':'Web link',block.url);urlInput=address.input;body.append(address.wrap);
    if(block.type==='image'){const file=element('input');file.type='file';file.accept='image/*';file.setAttribute('aria-label','Upload block image');listen(file,'change',async()=>{if(!file.files[0])return;const save=$('#save');save.disabled=true;try{urlInput.value=await imageFile(file.files[0])}finally{save.disabled=false;file.value=''}});body.append(file)}
   }
   if(schema.rows.includes(block.type)||['documents','gallery'].includes(block.type)){
    const rows=element('div');rows.className='builder-rows';body.append(rows);
    function addRow(item={label:'',value:''}){
     const line=element('div');line.className='builder-row';
     const a=control(block.type==='gallery'?'Caption':block.type==='faq'?'Question':'Label / title',item.label);
     const b=control(block.type==='gallery'?'Image URL':block.type==='documents'?'Document URL':block.type==='faq'?'Answer':'Details',item.value,!['gallery','documents'].includes(block.type));
     const rec={label:a.input,value:b.input};items.push(rec);line.append(a.wrap,b.wrap,button('Remove row',()=>{items=items.filter(x=>x!==rec);line.remove()}));
     if(block.type==='gallery'){const file=element('input');file.type='file';file.accept='image/*';file.setAttribute('aria-label','Upload gallery photo');listen(file,'change',async()=>{if(!file.files[0])return;const save=$('#save');save.disabled=true;try{b.input.value=await imageFile(file.files[0])}finally{save.disabled=false;file.value=''}});line.append(file)}
     rows.append(line);
    }
    for(const i of block.items||[])addRow(i);
    body.append(button('＋ Add row',()=>addRow()));
   }
  }
  entry.read=()=>({id:block.id,type:block.type,title:heading.input.value,width:size.value,hidden:hide.checked,
   ...(block.type==='field'?{source:block.source}:{text:textInput?.value||'',url:urlInput?.value||'',items:items.map(i=>({label:i.label.value,value:i.value.value})).filter(i=>i.label||i.value)})});
  entries.push(entry);
  return entry;
 }
 for(const block of schema.blocks(row))make(block,block.type==='field'&&schema.legacyHas(row,block.source)&&block.source==='description');
 addButton.onclick=()=>{const entry=make({id:crypto.randomUUID(),type:type.value,title:schema.types[type.value],width:['gallery','divider','heading'].includes(type.value)?'full':'half',hidden:false},true);draw();entry.el.scrollIntoView({block:'nearest'})};
 draw();blockState=()=>entries.map(e=>e.read());
 if(params.get('block')){const focus=entries.find(e=>e.block.id===params.get('block'));if(focus){focus.el.open=true;setTimeout(()=>focus.el.scrollIntoView({block:'start'}),100)}}
}
function edit(row={}){
 selected=row.id||null;list();const form=$('#editor');form.replaceChildren(element('h2',selected?(row.name||row.title):'New record'));
 const keys=group==='pages'?Object.keys(row).filter(k=>!['id','title'].includes(k)):model.fields[group];
 blockState=null;
 if(group==='events')eventBuilder(row,form,keys);else keys.forEach(k=>form.append(editorField(k,row[k],row)));
 if(!fixed()){const field=editorField('draft',row.draft??!selected,row);field.firstChild.textContent='Keep as draft (hidden from visitors)';form.append(field)}
 const actions=element('div');actions.className='actions';const save=element('button','Save changes');save.id='save';actions.append(save);
 if(selected&&!fixed()){
  const del=element('button','Delete record');del.type='button';del.className='danger';
  listen(del,'click',async()=>{if(!confirm('Permanently delete this record?'))return;await api('delete',{group,id:selected,revision:model.revision});await load();notice('Record deleted.')});actions.append(del);
 }
 form.append(actions);
}
async function load(id){
 model=await api('desk');$('#login').hidden=true;$('#desk').hidden=false;$('#group').value=group;$('#create').hidden=fixed();
 edit(id==='new'&&group==='events'?{}:model.content[group].find(r=>r.id===id)||model.content[group][0]||{});
}
Object.entries(groups).forEach(([k,v])=>$('#group').append(option(k,v)));
listen($('#login'),'submit',async e=>{e.preventDefault();await api('login',{password:e.target.password.value});e.target.reset();await load(params.get('event')||undefined);notice('')});
listen($('#logout'),'click',async()=>{await api('logout',{});location.reload()});
$('#group').onchange=()=>{group=$('#group').value;$('#query').value='';$('#create').hidden=fixed();edit(model.content[group][0]||{});notice('')};
document.querySelectorAll('[data-shortcut]').forEach(button=>button.onclick=()=>{
 group=button.dataset.shortcut;$('#group').value=group;$('#group').onchange();
 if(button.dataset.new)edit(group==='categories'?{color:'#36adc2',glyph:'✦',position:50}:{});
 $('#editor').scrollIntoView({block:'start',behavior:'smooth'});
});
$('#query').oninput=list;$('#create').onclick=()=>edit();
listen($('#editor'),'submit',async e=>{
 e.preventDefault();const record={};
 for(const f of e.target.elements){if(!f.name)continue;let value=f.type==='checkbox'?f.checked:f.value;
  if(['gallery','packages','benefits'].includes(f.name))value=value.split('\n').map(v=>v.trim()).filter(Boolean).map(v=>{const parts=v.split('|').map(x=>x.trim());return f.name==='gallery'?{image:parts[0],caption:parts.slice(1).join(' | ')}:f.name==='packages'?parts:v});
  record[f.name]=value;
 }
 if(group==='events'&&blockState)record.eventBlocks=globalThis.LCEventBlocks.validate(blockState(),(_status,message)=>{throw Error(message)});
 const result=await api('save',{group,id:selected,revision:model.revision,record});await load(result.id);notice(record.draft?'Draft saved.':'Changes published.');
});
load(params.get('event')||undefined).catch(err=>{if(err.message!=='Sign in to the publishing desk.')notice(err.message)});
