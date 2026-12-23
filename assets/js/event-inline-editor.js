// Canonical event content editing, shared with the publishing desk API.
// No editor controls or draft records are loaded for unauthenticated visitors.
(() => {
 const schema=globalThis.LCEventBlocks;
 const id=new URLSearchParams(location.search).get('id');
 if(!schema||!id)return;
 const host=document.getElementById('app');
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const btn=(text,fn,label)=>{const b=el('button',text);b.type='button';if(label)b.setAttribute('aria-label',label);b.onclick=fn;return b};
 let draft,original,revision,model,api,upload,dirty=false,saving=false,generation=0,modal,dragId,active=false;
 const setDirty=()=>{dirty=true;updateStatus()};
 const error=message=>{const s=host.querySelector('.lc-event-status');if(s)s.textContent=message;else window.alert(message)};
 function updateStatus(){
  const s=host.querySelector('.lc-event-status'),save=host.querySelector('.lc-event-save');
  if(s)s.textContent=dirty?'Unsaved changes':'All changes saved';
  if(save)save.disabled=!dirty||saving;
 }
 const list=()=>draft.eventBlocks;
 function move(id,target,before=true){
  const a=list(),from=a.findIndex(b=>b.id===id);
  if(from<0||id===target)return;
  const [block]=a.splice(from,1);
  const at=a.findIndex(b=>b.id===target);
  a.splice(at<0?a.length:at+(before?0:1),0,block);
  setDirty();draw();
 }
 function visibleCards(){return [...host.querySelectorAll('.event-columns > [data-event-block]')]}
 function step(id,delta){
  const cards=visibleCards(),i=cards.findIndex(c=>c.dataset.eventBlock===id),target=cards[i+delta];
  if(target)move(id,target.dataset.eventBlock,delta<0);
 }
 function insert(block,after){
  const a=list(),i=a.findIndex(b=>b.id===after);
  if(after===null)a.unshift(block);else if(i>=0)a.splice(i+1,0,block);else a.push(block);
 }
 function showModal(title){
  modal?.close();modal?.remove();
  const d=el('dialog',undefined,'lc-inline-dialog');modal=d;
  const head=el('div',undefined,'lc-inline-dialog-head');head.append(el('h2',title),btn('×',()=>d.close(),'Close'));
  d.append(head);document.body.append(d);
  d.addEventListener('close',()=>{d.remove();if(modal===d)modal=null});
  d.showModal();return d;
 }
 function control(form,label,value,{multi=false,type='text',options}={}){
  const wrap=el('label',label),input=el(options?'select':multi?'textarea':'input');
  if(options){for(const [v,t] of options){const o=el('option',t);o.value=v;input.append(o)}}
  else if(!multi)input.type=type;
  if(type==='checkbox')input.checked=!!value;else input.value=value??'';
  wrap.append(input);form.append(wrap);return input;
 }
 function uploadControl(form,input,dialog){
  const f=control(form,'Upload image',null,{type:'file'});f.accept='image/*';
  f.onchange=async()=>{if(!f.files[0])return;const apply=dialog.querySelector('.lc-inline-apply');apply.disabled=true;
   try{input.value=await upload(f.files[0]);dialog.querySelector('.lc-inline-error').textContent='Image ready.'}
   catch(e){dialog.querySelector('.lc-inline-error').textContent=e.message}
   finally{apply.disabled=false;f.value=''}
  };
 }
 function formFor(title,applyFn){
  const d=showModal(title),form=el('form');d.append(form);
  const actions=el('div',undefined,'lc-inline-actions'),message=el('p','','lc-inline-error');message.setAttribute('role','status');
  const apply=btn('Apply changes',()=>{});apply.type='submit';apply.className='lc-inline-apply';
  actions.append(btn('Cancel',()=>d.close()),apply);
  form.addEventListener('submit',e=>{e.preventDefault();try{applyFn();d.close();setDirty();draw()}catch(err){message.textContent=err.message}});
  return {d,form,finish:()=>form.append(message,actions)};
 }
 function galleryFields(form,initial,dialog){
  const records=[];
  const rows=el('div',undefined,'lc-inline-rows');form.append(rows);
  function add(item={}){
   const row=el('div',undefined,'lc-inline-row');rows.append(row);
   const title=control(row,'Caption',item.caption||''),url=control(row,'Image URL',typeof item==='string'?item:item.image||item.url||'');
   const rec={title,url};records.push(rec);uploadControl(row,url,dialog);
   row.append(btn('Remove image',()=>{records.splice(records.indexOf(rec),1);row.remove()}));
  }
  for(const item of initial||[])add(item);
  form.append(btn('+ Add image',()=>add()));
  return ()=>records.map(r=>({image:r.url.value.trim(),caption:r.title.value.trim()})).filter(r=>r.image);
 }
 const linkedLabels={description:'Description',status:'Source / announcement',link:'Official event URL',programme:'Programme · time | activity per line',lineup:'Speakers · name | detail per line',admission:'Tickets · tier | price per line',entryNotes:'Rules and notes',directions:'Directions',mapUrl:'Map link',documents:'Documents · title | URL per line',editions:'Previous editions · title | URL per line',results:'Results',sponsorship:'Sponsorship',contact:'Contact details'};
 function editBlock(block,newBlock=false,after=null){
  const copy=structuredClone(block),patch={},readers={};
  const {d,form,finish}=formFor(newBlock?'Add '+(schema.types[block.type]||block.title):'Edit '+(block.title||'section'),()=>{
   copy.title=heading.value.trim();copy.width=width.value;copy.hidden=hidden.checked;
   if(copy.type==='field'){
    for(const [key,read] of Object.entries(readers))patch[key]=read();
   }else{
    copy.text=textInput?.value||'';copy.url=urlInput?.value||'';
    copy.items=items.map(r=>({label:r.label.value.trim(),value:r.value.value.trim()})).filter(r=>r.label||r.value);
   }
   const next=list().filter(b=>b.id!==copy.id);
   schema.validate([...next,copy],(_status,message)=>{throw Error(message)});
   if(copy.type==='field'&&patch.gallery?.some(x=>!schema.isImage(x.image)))throw Error('Use a valid image URL.');
   for(const k of ['mapUrl','link'])if(patch[k]&&!schema.isWeb(patch[k]))throw Error('Use a valid web URL.');
   for(const k of ['documents','editions'])if(patch[k]&&!patch[k].split(/\r?\n/).filter(x=>x.trim()).every(x=>schema.isWeb(x.split('|').slice(1).join('|').trim())))throw Error('Enter one title | web URL per line.');
   if(newBlock){if(list().some(b=>b.id===copy.id)){const i=list().findIndex(b=>b.id===copy.id);list().splice(i,1)}insert(copy,after)}
   else Object.assign(list().find(b=>b.id===copy.id),copy);
   Object.assign(draft,patch);
  });
  const heading=control(form,'Section heading',copy.title),width=control(form,'Width',copy.width,{options:[['half','Half width'],['full','Full width']]}),hidden=control(form,'Hide section',copy.hidden,{type:'checkbox'});
  let textInput,urlInput,items=[];
  if(copy.type==='field'){
   const keys=[copy.source,...(copy.source==='description'?['status','link']:copy.source==='directions'?['mapUrl']:[])];
   for(const key of keys){
    if(key==='gallery'){readers[key]=galleryFields(form,draft.gallery,d);continue}
    const f=control(form,linkedLabels[key]||key,draft[key],{multi:!['link','mapUrl','status'].includes(key)});readers[key]=()=>f.value.trim();
   }
  }else if(!['heading','divider'].includes(copy.type)){
   textInput=control(form,'Text (optional; **bold** supported)',copy.text,{multi:true});
   if(schema.urls.includes(copy.type)){
    urlInput=control(form,copy.type==='image'?'Image URL':copy.type==='venue'?'Map URL':'Web URL',copy.url);
    if(copy.type==='image')uploadControl(form,urlInput,d);
   }
   if(schema.rows.includes(copy.type)||['documents','gallery'].includes(copy.type)){
    const rows=el('div',undefined,'lc-inline-rows');form.append(rows);
    function addRow(item={}){
     const row=el('div',undefined,'lc-inline-row');rows.append(row);
     const label=control(row,copy.type==='gallery'?'Caption':copy.type==='faq'?'Question':'Label',item.label);
     const value=control(row,copy.type==='gallery'?'Image URL':copy.type==='documents'?'Document URL':copy.type==='faq'?'Answer':'Details',item.value,{multi:!['gallery','documents'].includes(copy.type)});
     const rec={label,value};items.push(rec);
     if(copy.type==='gallery')uploadControl(row,value,d);
     row.append(btn('Remove row',()=>{items=items.filter(x=>x!==rec);row.remove()}));
    }
    for(const item of copy.items||[])addRow(item);
    form.append(btn('+ Add row',()=>addRow()));
   }
  }
  finish();
 }
 function editHeader(){
  const values={};
  const {d,form,finish}=formFor('Edit event header',()=>{
   const patch=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,v.type==='checkbox'?v.checked:v.value.trim()]));
   if(!patch.title)throw Error('Event title is required.');
   for(const key of ['mapUrl','registrationUrl'])if(patch[key]&&!schema.isWeb(patch[key]))throw Error('Use valid web links.');
   if(patch.image&&!schema.isImage(patch.image))throw Error('Use a valid image URL.');
   if(patch.endDate&&(!patch.date||patch.endDate<patch.date))throw Error('End date must be on or after the start date.');
   if(patch.secondaryCategory&&patch.category===patch.secondaryCategory)throw Error('Choose different categories.');
   Object.assign(draft,patch);
  });
  for(const [key,label] of Object.entries({title:'Event title',type:'Subtitle / event type',organizer:'Organiser',image:'Main image URL',date:'Start date (optional)',endDate:'End date',dateNote:'Custom date display text',dateLabel:'Date heading',time:'Time',venueLabel:'Venue heading',location:'Venue',mapUrl:'Map link',audienceLabel:'Audience heading',eligibility:'Eligibility',registrationLabel:'Registration button text',registrationUrl:'Registration URL'})){
   const f=control(form,label,draft[key],{type:['date','endDate'].includes(key)?'date':'text',multi:key==='eligibility'});values[key]=f;
   if(key==='image')uploadControl(form,f,d);
  }
  for(const key of ['category','secondaryCategory']){
   values[key]=control(form,key==='category'?'Category':'Second category',draft[key],{options:[...(key==='secondaryCategory'?[['','None']]:[]),...model.content.categories.map(c=>[c.id,c.title])]});
  }
  for(const [key,field] of Object.entries(model.audienceFields||{})){
   values[key]=control(form,field.label||key,draft[key],field.options?{options:[['','Unspecified'],...field.options.map(v=>[v,v])]}:{});
  }
  for(const [key,label] of Object.entries({hideHeroImages:'Hide header images',hideEventDate:'Hide date',hideEventVenue:'Hide venue',hideEventAudience:'Hide audience',hideRegistration:'Hide registration'}))values[key]=control(form,label,draft[key],{type:'checkbox'});
  finish();
 }
 function picker(after){
  const d=showModal('Add a content block'),grid=el('div',undefined,'lc-inline-picker');
  for(const [type,title] of Object.entries(schema.types)){
   grid.append(btn('+ '+title,()=>editBlock({id:crypto.randomUUID(),type,title,width:['gallery','divider','heading'].includes(type)?'full':'half',hidden:false,text:'',url:'',items:[]},true,after)));
  }
  d.append(grid);
  const shown=new Set(visibleCards().map(c=>c.dataset.eventBlock));
  const unused=list().filter(b=>b.type==='field'&&!shown.has(b.id));
  if(unused.length){
   d.append(el('h3','Existing event sections'));const old=el('div',undefined,'lc-inline-picker');
   for(const block of unused)old.append(btn('+ '+block.title,()=>editBlock({...block,hidden:false},true,after)));
   d.append(old);
  }
 }
 async function save(){
  if(saving||!dirty)return;
  saving=true;updateStatus();
  try{
   const record={...draft,eventBlocks:schema.validate(list(),(_status,message)=>{throw Error(message)})};
   const result=await api('save',{group:'events',id,revision,record});
   revision=result.revision;dirty=false;location.reload();
  }catch(e){saving=false;updateStatus();error(e.message+' Your unsaved changes are still on this page.')}
 }
 function draw(){
  if(!active||!draft)return;
  const scroll=window.scrollY;
  window.LCRenderEvent(draft);
  const hero=host.querySelector('.profile-hero'),grid=host.querySelector('.event-columns');
  if(!hero||!grid)return;
  const colour=model.content.categories.find(c=>c.id===draft.category);
  if(colour){document.body.dataset.theme=colour.id;document.body.style.setProperty('--sm-accent',colour.color)}
  hero.classList.add('lc-inline-managed');
  const hbar=el('div',undefined,'lc-inline-controls lc-inline-header-tools');hbar.append(btn('Edit header',editHeader),btn('Edit header images',()=>{const gallery=list().find(b=>b.type==='field'&&b.source==='gallery');if(gallery)editBlock(gallery)}),btn('+ Add block',()=>picker(null)));hero.prepend(hbar);
  const top=el('div',undefined,'lc-inline-controls lc-inline-top');
  const status=el('span','','lc-event-status');status.setAttribute('role','status');
  const commit=btn('Save event',save);commit.className='lc-event-save';
  top.append(el('strong','Event page editor'),status,btn('Discard changes',()=>{if(dirty&&!confirm('Discard unsaved event changes?'))return;draft=structuredClone(original);dirty=false;draw()}),commit);
  hero.before(top);
  grid.hidden=false;
  const cards=visibleCards();
  for(const [i,card] of cards.entries()){
   const block=list().find(b=>b.id===card.dataset.eventBlock);
   if(!block)continue;
   card.classList.add('lc-inline-managed');
   const bar=el('div',undefined,'lc-inline-controls lc-inline-card-tools');
   const grip=btn('⠿',()=>{},'Drag to reorder');grip.draggable=true;grip.title='Drag to reorder';
   grip.ondragstart=e=>{dragId=block.id;e.dataTransfer.setData('text/plain',block.id);e.dataTransfer.effectAllowed='move'};
   grip.ondragend=()=>{dragId=null};
   card.ondragover=e=>{if(dragId&&dragId!==block.id){e.preventDefault();e.dataTransfer.dropEffect='move'}};
   card.ondrop=e=>{if(!dragId||dragId===block.id)return;e.preventDefault();const from=dragId;dragId=null;move(from,block.id,e.clientY<card.getBoundingClientRect().top+card.offsetHeight/2)};
   const up=btn('↑',()=>step(block.id,-1),'Move card up'),down=btn('↓',()=>step(block.id,1),'Move card down');
   up.disabled=i===0;down.disabled=i===cards.length-1;
   const resize=btn(block.width==='full'?'½':'↔',()=>{block.width=block.width==='full'?'half':'full';setDirty();draw()},'Toggle half or full width');
   resize.title=block.width==='full'?'Make half width':'Make full width';
   const hide=btn('Hide',()=>{block.hidden=true;setDirty();draw()});
   bar.append(grip,btn('Edit',()=>editBlock(block)),up,down,resize,hide);
   if(block.type!=='field')bar.append(btn('Duplicate',()=>{insert({...structuredClone(block),id:crypto.randomUUID()},block.id);setDirty();draw()}),btn('Remove',()=>{if(!confirm('Remove this custom card?'))return;list().splice(list().indexOf(block),1);setDirty();draw()}));
   card.prepend(bar);
   const plus=btn('+',()=>picker(block.id),'Add block after '+(block.title||'card'));plus.className='lc-inline-plus lc-inline-controls';card.append(plus);
   // Drag the width handle to snap to either of the responsive column widths.
   const handle=btn('↔',()=>{},'Drag to resize card width');handle.className='lc-inline-width-handle lc-inline-controls';
   handle.onpointerdown=e=>{
    if(e.button!==0)return;e.preventDefault();const x=e.clientX,initial=card.getBoundingClientRect().width,total=grid.getBoundingClientRect().width;
    handle.setPointerCapture(e.pointerId);
    const end=ev=>{handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',cancel);const width=initial+ev.clientX-x;block.width=width>total*.72?'full':'half';setDirty();draw()};
    const cancel=()=>{handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',cancel)};
    handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',cancel);
   };
   card.append(handle);
  }
  const bottom=el('div',undefined,'lc-inline-controls lc-inline-bottom');
  bottom.append(btn('+ Add content block',()=>picker(cards.at(-1)?.dataset.eventBlock||null)));
  const absent=list().filter(b=>b.type!=='field'&&!cards.some(c=>c.dataset.eventBlock===b.id));
  for(const b of absent)bottom.append(btn((b.hidden?'Show ':'Edit empty ')+(b.title||'block'),()=>editBlock({...b,hidden:false})));
  grid.after(bottom);updateStatus();
  window.scrollTo({top:scroll,behavior:'instant'});
 }
 async function start(config){
  if(active)return;active=true;api=config.api;upload=config.upload;
  const epoch=++generation;
  try{
   model=await api('desk');if(!active||epoch!==generation)return;
   const record=model.content.events.find(e=>e.id===id);if(!record)throw Error('Event record not found.');
   original=structuredClone(record);original.eventBlocks=structuredClone(schema.blocks(record));draft=structuredClone(original);revision=model.revision;dirty=false;draw();
  }catch(e){active=false;config.error(e.message)}
 }
 function stop(){
  if(dirty&&!confirm('Leave event editing and discard unsaved changes?'))return false;
  active=false;generation++;dirty=false;modal?.close();modal=null;
  if(original){window.LCRenderEvent(window.SHRI.events.find(e=>e.id===id));const c=model.content.categories.find(c=>c.id===original.category);if(c){document.body.dataset.theme=c.id;document.body.style.setProperty('--sm-accent',c.color)}}
  draft=null;return true;
 }
 function edit(target){if(!draft)return;const block=list().find(b=>b.id===target);block?editBlock(block):editHeader()}
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 window.LCInlineEvent={start,stop,edit,isActive:()=>active,isDirty:()=>dirty};
})();
