// Shared schema: loaded by the publishing desk, public renderer and both servers.
(() => {
 const legacy = [
  ['overview','About the event','description'],['programme','Programme','programme'],
  ['lineup','Performers & speakers','lineup'],['admission','Tickets & admission','admission'],
  ['entryNotes','Before you go','entryNotes'],['directions','Getting there','directions'],
  ['documents','Documents','documents'],['editions','Previous editions','editions'],
  ['results','Results','results'],['sponsorship','Sponsorship','sponsorship'],
  ['gallery','Event gallery','gallery'],['contact','Contact','contact']
 ];
 const types = {
  heading:'Heading',text:'Rich text / information',image:'Single image',gallery:'Photo gallery',
  date:'Date & time',venue:'Venue & map',documents:'Documents & PDFs',video:'Video link',
  speakers:'Speakers & performers',programme:'Programme',tickets:'Tickets & pricing',
  button:'Custom button',faq:'FAQs',contact:'Contact details',table:'Information table',
  card:'Information card',results:'Results & awards',timeline:'Timeline',sponsors:'Sponsors & partners',
  announcement:'Announcement',rules:'Rules & eligibility',divider:'Divider'
 };
 const rows = ['speakers','programme','tickets','faq','table','results','timeline','sponsors'];
 const urls = ['image','video','button','venue'];
 const isWeb = v => typeof v==='string' && /^https?:\/\/[^\s"'<>\\]+$/i.test(v) && (()=>{try{return !!new URL(v).hostname}catch{return false}})();
 const isImage = v => isWeb(v) || typeof v==='string' && /^\/(?:assets\/images\/[\w-]+\.(?:jpg|webp)|media\/[a-f0-9-]+\.jpg)$/i.test(v);
 function defaults(event) {
  const result=legacy.map(([id,title,source])=>({id,type:'field',source,title:event.id==='explore-26'&&id==='programme'?'Completed lectures':event.id==='explore-26'&&id==='lineup'?'Lecture panel':title,width:['gallery','contact'].includes(id)?'full':'half',hidden:false}));
  // Preserve the balanced original layout for older events without a saved
  // builder layout. An explicitly chosen half width always stays half width.
  let unpaired=null;
  for(const b of result.filter(b=>legacyHas(event,b.source))){
   if(b.width==='full'){if(unpaired)unpaired.width='full';unpaired=null}
   else unpaired=unpaired?null:b;
  }
  if(unpaired)unpaired.width='full';
  return result;
 }
 function blocks(event) {
  if(!Array.isArray(event.eventBlocks))return defaults(event);
  // Missing legacy references are appended so a newly populated existing field
  // cannot disappear. Hide a reference explicitly to suppress it.
  return [...event.eventBlocks,...defaults(event).filter(d=>!event.eventBlocks.some(b=>b.type==='field'&&b.source===d.source))];
 }
 function legacyHas(event,source) {
  if(source==='description')return !!(event.description||event.status||event.link);
  if(source==='directions')return !!(event.directions||event.mapUrl);
  return Array.isArray(event[source])?event[source].length>0:!!event[source];
 }
 function validate(value,fail) {
  const reject=message=>fail(400,message);
  if(!Array.isArray(value)||value.length>80)reject('Event pages support up to 80 blocks.');
  const seen=new Set(),sources=new Set();
  const string=(v,limit)=>typeof v==='string'&&v.length<=limit&&!/[<>\u0000]/.test(v);
  return value.map(b=>{
   if(!b||typeof b!=='object'||Array.isArray(b)||!string(b.id,80)||!/^[a-zA-Z0-9_-]+$/.test(b.id)||seen.has(b.id))reject('Invalid or duplicate event block ID.');
   seen.add(b.id);
   if(!Object.hasOwn(types,b.type)&&b.type!=='field')reject('Unknown event block type.');
   if(!string(b.title,200)||!['half','full'].includes(b.width)||typeof b.hidden!=='boolean')reject('Invalid block settings.');
   const result={id:b.id,type:b.type,title:b.title.trim(),width:b.width,hidden:b.hidden};
   if(b.type==='field'){
    if(!legacy.some(x=>x[2]===b.source&&x[0]===b.id)||sources.has(b.source))reject('Invalid or duplicate linked field.');
    sources.add(b.source);return {...result,source:b.source};
   }
   if(legacy.some(x=>x[0]===b.id))reject('Reserved linked block ID.');
   const text=b.text??'',url=b.url??'',items=b.items??[];
   if(!string(text,40000)||!string(url,2048))reject('Invalid block content.');
   if(url&&!(b.type==='image'?isImage(url):isWeb(url)))reject('Use a valid web or supported image URL.');
   if(!Array.isArray(items)||items.length>100)reject('Invalid block list.');
   const cleaned=items.map(item=>{
    if(!item||typeof item!=='object'||!string(item.label,500)||!string(item.value,5000))reject('Invalid block row.');
    if(item.value&&b.type==='documents'&&!isWeb(item.value))reject('Documents require a valid web address.');
    if(item.value&&b.type==='gallery'&&!isImage(item.value))reject('Gallery requires a valid image URL.');
    return {label:item.label.trim(),value:item.value.trim()};
   });
   return {...result,text:text.trim(),url:url.trim(),items:cleaned};
  });
 }
 globalThis.LCEventBlocks={legacy,types,rows,urls,isWeb,isImage,defaults,blocks,legacyHas,validate};
})();
