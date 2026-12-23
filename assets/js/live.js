/* LiveCeylon — on-site editor. Visitors only get saved layout applied; signed-in administrators also get
   hover tools (edit, rename, move, adjust, resize, hide) on every block of every site. */
(()=>{'use strict';
const qs=new URLSearchParams(location.search);
const PAGEFILE=location.pathname.split('/').pop()||'index.html';
const detail=['event.html','event-detail.html','news-item.html'].includes(PAGEFILE);
const scope=detail&&qs.get('id')?'id='+qs.get('id'):qs.get('tab')&&qs.get('tab')!=='overview'?'tab='+qs.get('tab'):'';
const PAGE=PAGEFILE+(scope?'?'+scope:'');
const CARDS='.story-tile,.sm-tile,.sm-news-card,.catalog-event-card,.competition-catalog-card,.org-card,.edition-story,.edition-event,.edition-feature,.edition-lead-story,.billboard-tile,.talent-card,.aspire-card,.sponsor-event-card';
const TEXTS='main h1,main h2,main h3,main h4,main p,main strong,main small,main time,header a,header button,header img,footer a,footer img,.edition-name,.brand-name,.site-signature span,[data-copy]';
const BLOCKS=CARDS+','+TEXTS+',header,footer,main,main section,main article,main aside,main nav,main img,main .panel,main .detail,main div[data-layout-key],main .catalog-grid,main .event-poster,main .story-shelf header,main [class*="-card"],main [class*="-grid"],main [class*="-hero"],main .hero,main .gallery,.edition-art,.edition-intro,.edition-nav,.edition-feed,.edition-programme,.fx-marquee,.ticker-label,.press-front,.press-title,.press-reading,.press-rail,.press-more,.stat,.hero-stats,.sm-sec-head,.discover-intro,.footer,.footer-directory,.footer-about,.site-signature,.topbar,.sm-catstrip,.mainnav,.edition-header,.story-shelf,.story-track,.catalog-grid,.org-grid,.service-card,.about-services,.about-feature,.about-note,.sm-catstrip a,.edition-section-title,.sm-filter-row,.sm-empty';
const STYLE=['background','color','padding','borderRadius','textAlign','objectPosition','--fx-speed','opacity'];
const originalText=new WeakMap(),originalImage=new WeakMap();
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
let ready=false;
const eventPage=PAGEFILE==='event-detail.html'&&!!qs.get('id');
const canonical=n=>eventPage&&(n?.id==='app'||n?.closest?.('#app .profile-hero,#app .profile-nav,#app .event-columns,#app .lc-inline-controls'));
const inRoot=n=>n&&n.closest&&(n.closest('#live-root,.lc-inline-dialog,.lc-inline-controls')||(eventPage&&document.body.classList.contains('live-editing')&&n.closest('#app')));
let L={rev:0,pages:{}},slice={items:{},order:{}},admin=false,editing=false,model=null,busy=false,cur=null;

/* ---------- stable keys ---------- */
const keys=new WeakMap(),recs=new WeakMap();
const sig=e=>{const c=[...e.classList].find(x=>!/^(fx-|live-|in$|on$|active$|pointer-lit$)/.test(x));return e.tagName.toLowerCase()+(e.id?'#'+e.id:c?'.'+c:'')};
function pathKey(e){const parts=[];let n=e,d=0;while(n&&n!==document.body&&d<7){const g=sig(n),sibs=n.parentElement?[...n.parentElement.children].filter(x=>sig(x)===g):[n];parts.unshift(g+(sibs.length>1?':'+sibs.indexOf(n):''));n=n.parentElement;d++}
 let k=parts.join('|');if(k.length>200){let h=5381;for(const ch of k)h=((h<<5)+h+ch.charCodeAt(0))>>>0;k=k.slice(-150)+'~'+h}return k}
function recOf(el){if(recs.has(el))return recs.get(el);let r=null;const S=window.SHRI||{};
 if(el.matches('footer.full-footer,.footer-directory,.footer-about'))r={group:'footers',id:document.body.dataset.theme||'network'};
 if(el.matches('.edition-hero,.edition-intro,.edition-name,.edition-hero h1,.site-signature span')&&document.body.dataset.edition)r={group:'categories',id:document.body.dataset.edition};
 if(detail&&el.matches('main,.sm-article,.hero'))r={group:PAGEFILE==='news-item.html'?'news':'events',id:qs.get('id')};
 if(el.matches(CARDS)){
  const ev=(el.dataset.eventId||el.dataset.ev||el.querySelector('[data-ev]')?.dataset.ev);if(ev&&S.events?.some(x=>x.id===ev))r={group:'events',id:ev};
  const competition=el.querySelector('[data-competition]')?.dataset.competition;
  if(competition)r={group:'competitions',id:competition};
  if(!r){const a=el.matches('a[href]')?el:el.querySelector('a[href]');
   if(a){const u=new URL(a.getAttribute('href'),location.href),id=u.searchParams.get('id');
    if(id&&/news-item/.test(u.pathname))r={group:'news',id};else if(id&&/event-detail/.test(u.pathname))r={group:'events',id};
    else{const m=u.pathname.match(/\/(science|technology|media|arts|community|entertainment)\.html$/);if(m&&el.matches('.sm-tile'))r={group:'categories',id:m[1]}}}}
  if(!r){const t=el.querySelector('h1,h2,h3,strong,.org-name')?.textContent.trim();
   if(t)for(const g of ['orgs','competitions','talent','aspire','sponsors','events','news','categories']){const x=(S[g]||[]).find(x=>(x.name||x.title)===t);if(x){r={group:g,id:x.id};break}}}}
 recs.set(el,r);return r}
function keyOf(el){if(keys.has(el))return keys.get(el);let k;const r=recOf(el);
 if(el.dataset.page)k='nav:'+el.dataset.page;else if(el.dataset.layoutKey)k='block:'+el.dataset.layoutKey;else if(r&&el.matches(CARDS))k='r:'+r.group+':'+r.id+(el.closest('[data-layout-key]')?':'+el.closest('[data-layout-key]').dataset.layoutKey:'');
 else if(el.closest(CARDS)&&recOf(el.closest(CARDS))){const parent=el.closest(CARDS);k=keyOf(parent)+'/'+pathKey(el).split('|').slice(-2).join('|')}else if(el.dataset.copy)k='c:'+el.dataset.copy;else k=pathKey(el);keys.set(el,k);return k}

/* ---------- apply saved layout (everyone) ---------- */
function gridColumns(parent){const s=getComputedStyle(parent);if(s.gridAutoFlow.includes('column'))return 1;return Math.max(1,s.gridTemplateColumns.split(' ').filter(Boolean).length)}
function applyItem(el,it){it=it||{};const had=el.dataset.liveSet==='1';if(!had&&!Object.keys(it).length)return;
 el.dataset.liveSet=Object.keys(it).length?'1':'';
 el.classList.toggle('live-hidden',!!it.hide);
 if(it.w!==undefined){el.style.width=it.w+'%';el.style.maxWidth='100%';el.style.justifySelf='start';el.style.flexBasis=it.w+'%';if(el.parentElement&&getComputedStyle(el.parentElement).display.includes('grid')&&!getComputedStyle(el.parentElement).gridAutoFlow.includes('column')&&el.matches(CARDS)){el.style.gridColumn='span '+Math.max(1,Math.min(gridColumns(el.parentElement),Math.ceil(it.w*gridColumns(el.parentElement)/100)));el.style.width='100%'}}else if(had){el.style.width=el.style.maxWidth=el.style.justifySelf=el.style.gridColumn=el.style.flexBasis=''}
 if(it.h!==undefined)el.style[el.matches('img')?'height':'minHeight']=it.h+'px';else if(had)el.style[el.matches('img')?'height':'minHeight']='';
 if(el.matches('.lc-logo')){if(it.logo)el.dataset.logoMode=it.logo;else delete el.dataset.logoMode;}
 const s=it.s||{};
 for(const p of STYLE){const t=p==='objectPosition'?(el.querySelector('img')||el):el;
  if(p==='--fx-speed'){s[p]?el.style.setProperty(p,s[p]):el.style.removeProperty(p)}else if(s[p])t.style[p]=s[p];else if(had)t.style[p]=''}
 if(el.matches('img')){if(it.src){if(!originalImage.has(el))originalImage.set(el,el.getAttribute('src'));el.src=it.src}else if(originalImage.has(el)){el.src=originalImage.get(el);originalImage.delete(el)}}
 if(it.t!==undefined&&!originalText.has(el))originalText.set(el,el.textContent);
 if(it.t===undefined&&originalText.has(el)){el.textContent=originalText.get(el);originalText.delete(el)}
 if(it.t!==undefined&&(!el.children.length||el.querySelector('.fx-w'))&&el.textContent!==it.t)el.textContent=it.t}
function applyOrders(){const orders=slice.order;if(!Object.keys(orders).length)return;
 const cands=$$('body,main,main *,header,header *,footer,footer *').filter(e=>e.children.length>1&&!inRoot(e)&&!canonical(e)&&!(eventPage&&e.id==='app'));cands.forEach(e=>{keyOf(e);[...e.children].forEach(keyOf)});
 for(const e of cands){const list=orders[keys.get(e)];if(!list)continue;
  const map=new Map([...e.children].map(c=>[keys.get(c),c])),matched=list.map(k=>map.get(k)).filter(Boolean);
  if(matched.length<2)continue;const now=[...e.children].filter(c=>matched.includes(c));if(now.every((c,i)=>c===matched[i]))continue;
  const mark=document.createComment('');e.insertBefore(mark,now[0]);matched.forEach(c=>e.insertBefore(c,mark));mark.remove()}}
let pending=false;
function refresh(){pending=false;if(!ready)return;
 $$(BLOCKS+','+TEXTS).forEach(el=>{if(inRoot(el)||canonical(el)||el.dataset.liveSeen)return;el.dataset.liveSeen='1';applyItem(el,slice.items[keyOf(el)])});
 applyOrders();blocksCache=null}
new MutationObserver(ms=>{if(ms.every(m=>inRoot(m.target)))return;if(!pending){pending=true;requestAnimationFrame(refresh)}}).observe(document.documentElement,{childList:true,subtree:true});

/* ---------- api ---------- */
async function api(url,payload){const r=await fetch('/api/'+url,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{cache:'no-store'});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Request failed.');return j}
const ensureModel=async()=>model||(model=await api('desk'));
let timer,queue=Promise.resolve();
function saveSlice(now){
 clearTimeout(timer);status('Saving…');
 const run=()=>{const snapshot=JSON.parse(JSON.stringify(slice));queue=queue.then(async()=>{
  try{const r=await api('layout',{rev:L.rev,page:PAGE,layout:snapshot});L.rev=r.rev;L.pages[PAGE]=snapshot;status('Saved');return true}
  catch(err){status('Save failed');toast(err.message,true);return false}
 });return queue};
 if(now)return run();timer=setTimeout(run,180);
}
function pushUndo(){const u=JSON.parse(sessionStorage.getItem('shriLiveUndo:'+PAGE)||'[]');u.push(JSON.stringify(slice));sessionStorage.setItem('shriLiveUndo:'+PAGE,JSON.stringify(u.slice(-20)))}
function setItem(el,mut){const k=keyOf(el),it={...(slice.items[k]||{})};mut(it);if(it.s&&!Object.keys(it.s).length)delete it.s;
 if(Object.keys(it).length)slice.items[k]=it;else delete slice.items[k];el.dataset.liveSet='1';applyItem(el,slice.items[k]);saveSlice()}
async function saveRecord(group,id,patch){await ensureModel();const row=model.content[group].find(r=>r.id===id);if(!row)throw Error('Record not found.');
 try{const res=await api('save',{group,id,revision:model.revision,record:{...row,...patch}});model.revision=res.revision;Object.assign(row,patch);
  const pub=(window.SHRI?.[group]||[]).find(r=>r.id===id);if(pub)Object.assign(pub,patch)}
 catch(e){if(/Reload|Another edit/.test(e.message))model=null;throw e}}

/* ---------- inline text ---------- */
function editText(el,done){if(el.isContentEditable)return;busy=true;const before=el.textContent;
 el.contentEditable='plaintext-only';if(el.contentEditable!=='plaintext-only')el.contentEditable='true';el.classList.add('live-texting');el.focus();
 const rg=document.createRange();rg.selectNodeContents(el);const sel=getSelection();sel.removeAllRanges();sel.addRange(rg);
 let over=false;const finish=async save=>{if(over)return;over=true;el.removeEventListener('keydown',key);el.removeEventListener('blur',blur);const txt=el.textContent.replace(/[<>]/g,'').trim();
  el.removeAttribute('contenteditable');el.classList.remove('live-texting');busy=false;
  if(save&&txt&&txt!==before){el.textContent=txt;try{await done(txt)}catch(e){el.textContent=before;toast(e.message,true)}}else el.textContent=before};
 const key=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();finish(true)}else if(e.key==='Escape'){e.preventDefault();finish(false)}},blur=()=>finish(true);
 el.addEventListener('keydown',key);el.addEventListener('blur',blur)}
async function commitText(el,text){
 const copy=el.closest('[data-copy]');
 if(copy){await ensureModel();const pr=model.content.pages.find(p=>p.title===PAGEFILE);if(pr&&copy.dataset.copy in pr){await saveRecord('pages',pr.id,{[copy.dataset.copy]:text});status('Saved');return}}
 const card=el.closest(CARDS),r=recOf(el)||(card&&recOf(card))||(detail&&el.closest('main')&&recOf(el.closest('main')));
 if(r){await ensureModel();const row=model.content[r.group]?.find(x=>x.id===r.id),f=row&&('name' in row&&!('title' in row)?'name':'title' in row?'title':'name');
  if(row&&row[f]===before(el)){await saveRecord(r.group,r.id,{[f]:text});status('Saved');return}}
 if(!originalText.has(el))originalText.set(el,before(el));pushUndo();setItem(el,it=>{it.t=text})}
const orig=new WeakMap();const before=el=>orig.get(el);
function renameTarget(b){if(b.matches('img'))return null;if(!b.children.length&&b.textContent.trim()||b.matches('h1,h2,h3,h4')&&b.querySelector('.fx-w'))return b;return [...b.querySelectorAll('h1,h2,h3,.org-name,strong,[data-copy],p,span,a,button')].find(t=>t.textContent.trim()&&(!t.children.length||t.querySelector('.fx-w')))}
function rename(b){if(PAGEFILE==='event-detail.html'&&b.closest('main')){eventEditor(qs.get('id'),b.closest('[data-event-block]')?.dataset.eventBlock);return}const t=renameTarget(b);if(!t)return toast('Nothing to rename here.',true);orig.set(t,t.textContent.trim());editText(t,txt=>commitText(t,txt))}

/* ---------- record drawer ---------- */
const guideLabels={endDate:'End date (multi-day events)',eligibility:'Who can attend',documents:'Documents · title | HTTPS link per line',editions:'Previous editions · title | HTTPS link per line',sponsorship:'Sponsorship information',results:'Results and outcomes',registrationUrl:'Registration URL',contact:'Organizer contact details',lineup:'Performers and speakers · one per line',programme:'Programme · time | activity per line',admission:'Admission · tier | price per line',entryNotes:'Entry and accessibility notes · one per line',directions:'Directions to the venue',mapUrl:'Venue map URL'};
const LONG=new Set(['eligibility', 'documents', 'editions', 'sponsorship', 'results', 'lineup', 'programme','admission','entryNotes','directions','details','summary','desc','description','intro','bio','audience','who','shortIntro']),LISTS=new Set(['gallery','benefits','packages']);
function mk(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
async function imageFile(file){const img=await createImageBitmap(file),ratio=Math.min(1,1800/Math.max(img.width,img.height)),cv=document.createElement('canvas');
 cv.width=Math.max(1,Math.round(img.width*ratio));cv.height=Math.max(1,Math.round(img.height*ratio));const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(img,0,0,cv.width,cv.height);img.close();
 return (await api('upload',{image:cv.toDataURL('image/jpeg',.85).split(',')[1]})).url}
function eventEditor(id,block){if(eventPage&&id===qs.get('id')&&window.LCInlineEvent?.isActive()){window.LCInlineEvent.edit(block);return}location.assign('/admin/?event='+encodeURIComponent(id||'new')+(block?'&block='+encodeURIComponent(block):''))}
async function openRecord(r){if(r.group==='events'){eventEditor(r.id);return}await ensureModel();const fresh=!r.id;
 const row=fresh?(r.group==='categories'?{color:'#36adc2',position:50,glyph:'✦'}:{category:document.body.dataset.edition||model.content.categories[0].id,draft:true}):model.content[r.group].find(x=>x.id===r.id);if(!row)return toast('This record is not in the publishing desk.',true);
 const d=$('#live-drawer');d.replaceChildren();d.hidden=false;
 const head=mk('div','live-dhead'),close=mk('button','live-x','×');close.type='button';close.setAttribute('aria-label','Close');close.onclick=()=>d.hidden=true;head.append(mk('strong','',row.name||row.title||('Add '+r.group.replace('competitions','opportunity'))),close);d.append(head);
 const form=mk('form','live-form');
 for(const k of model.fields[r.group]){const lab=mk('label','',guideLabels[k]?guideLabels[k]:k==='secondaryCategory'?'Second category (optional)':k==='cat'?'Category':k==='kicker'?'Category introduction':k==='position'?'Hero image vertical focus (%)':k[0].toUpperCase()+k.slice(1));let f;
  const field=r.group==='events' && model.audienceFields?.[k];
  if(field)lab.textContent=field.label;
  if(field?.options){
   f=mk('select');f.append(new Option('Unspecified',''));
   field.options.forEach(v=>f.append(new Option(v,v)));f.value=row[k]||'';
  }else if(k==='weekStart'){f=mk('select');['Sunday','Monday'].forEach(day=>f.append(new Option(day,day)));f.value=row[k]}
  else if(k==='secondaryCategory'||k==='cat'||(k==='category'&&r.group==='events')||k==='event'){f=mk('select');if(k==='event'||k==='secondaryCategory')f.append(new Option('None',''));(k==='event'?model.content.events:model.content.categories).forEach(x=>f.append(new Option(x.title,x.id)));if(row[k])f.value=row[k]}
  else if(['featured','sample','verified'].includes(k)){f=mk('input');f.type='checkbox';f.checked=!!row[k];lab.classList.add('live-check')}
  else if(LISTS.has(k)){lab.textContent=k==='gallery'?'Gallery · image URL | caption per line':k==='packages'?'Packages · name | amount | description per line':'Benefits · one per line';f=mk('textarea');f.value=(row[k]||[]).map(v=>Array.isArray(v)?v.join(' | '):typeof v==='object'?v.image+' | '+(v.caption||''):v).join('\n')}
  else{f=mk(LONG.has(k)?'textarea':'input');if(f.tagName==='INPUT')f.type=k==='color'?'color':['date','endDate'].includes(k)&&r.group!=='sponsors'?'date':['position','partners','events'].includes(k)?'number':'text';f.value=row[k]??''}
  f.name=k;lab.append(f);
  if(k==='image'){const up=mk('input');up.type='file';up.accept='image/*';up.onchange=async()=>{if(!up.files[0])return;try{f.value=await imageFile(up.files[0]);toast('Image ready. Save to apply.')}catch(e){toast(e.message,true)}};lab.append(up)}
  form.append(lab)}
 if(!['categories','footers','calendarSettings'].includes(r.group)){const l=mk('label','live-check','Keep as draft (hidden from visitors)'),c=mk('input');c.type='checkbox';c.name='draft';c.checked=!!row.draft;l.prepend(c);form.append(l)}

 const act=mk('div','live-actions'),save=mk('button','live-primary','Save changes');save.type='submit';act.append(save);
 if(!fresh&&!['categories','footers','calendarSettings'].includes(r.group)){const del=mk('button','live-danger','Delete');del.type='button';del.onclick=async()=>{if(!confirm('Permanently delete this record?'))return;try{await api('delete',{group:r.group,id:r.id,revision:model.revision});location.reload()}catch(e){toast(e.message,true)}};act.append(del)}
 form.append(act);
 form.onsubmit=async e=>{e.preventDefault();const patch={};for(const f of form.elements){if(!f.name)continue;patch[f.name]=LISTS.has(f.name)?f.value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const parts=l.split('|').map(v=>v.trim());return f.name==='gallery'?{image:parts[0],caption:parts.slice(1).join(' | ')}:f.name==='packages'?parts:l}):f.type==='checkbox'?f.checked:f.value}
  try{if(fresh){
    const result=await api('save',{group:r.group,revision:model.revision,record:patch});
    if(r.group==='categories'){location.assign('/pages/'+result.id+'.html');return}
   }else await saveRecord(r.group,r.id,patch);location.reload()}catch(err){toast(err.message,true)}};
 d.append(form)}

/* ---------- move / resize / adjust ---------- */
function startMove(el,e){const parent=el.parentElement;if(!parent)return;[...parent.children].forEach(keyOf);
 const sibs=[...parent.children].filter(c=>c!==el&&!inRoot(c)&&c.offsetWidth>0&&c.offsetHeight>0);if(!sibs.length)return toast('Nothing to swap with here.',true);
 busy=true;const r0=el.getBoundingClientRect(),sx=e.clientX,sy=e.clientY,mark=mk('div','live-drop');$('#live-root').append(mark);el.classList.add('live-moving');let tgt=null,after=false;
 const move=ev=>{el.style.translate=(ev.clientX-sx)+'px '+(ev.clientY-sy)+'px';let best=null,bd=1e9;
  for(const s of sibs){const r=s.getBoundingClientRect(),d=Math.hypot(ev.clientX-(r.left+r.width/2),ev.clientY-(r.top+r.height/2));if(d<bd){bd=d;best=s}}
  tgt=best;const r=best.getBoundingClientRect(),horiz=Math.abs(r.top-r0.top)<r0.height*.5;after=horiz?ev.clientX>r.left+r.width/2:ev.clientY>r.top+r.height/2;
  Object.assign(mark.style,horiz?{left:(after?r.right+3:r.left-5)+'px',top:r.top+'px',width:'3px',height:r.height+'px'}:{left:r.left+'px',top:(after?r.bottom+3:r.top-5)+'px',width:r.width+'px',height:'3px'})};
 const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);el.style.translate='';el.classList.remove('live-moving');mark.remove();busy=false;
  if(tgt){pushUndo();parent.insertBefore(el,after?tgt.nextSibling:tgt);saveOrder(parent)}};
 addEventListener('pointermove',move);addEventListener('pointerup',up)}
function nudge(el,dir){const p=el.parentElement,sib=dir<0?el.previousElementSibling:el.nextElementSibling;if(!sib)return;[...p.children].forEach(keyOf);pushUndo();p.insertBefore(el,dir<0?sib:sib.nextSibling);saveOrder(p);place()}
function saveOrder(parent){slice.order[keyOf(parent)]=[...parent.children].filter(c=>!inRoot(c)).map(keyOf);saveSlice();place()}
function startResize(el,e){const par=el.parentElement,r=el.getBoundingClientRect(),pw=par?par.clientWidth:0;if(!pw)return;busy=true;pushUndo();const sx=e.clientX,sy=e.clientY,chip=mk('div','live-chip');$('#live-root').append(chip);let w,h;
 const move=ev=>{let nw=r.width+ev.clientX-sx,nh=r.height+ev.clientY-sy;if(ev.shiftKey)nh=nw*r.height/r.width;w=Math.max(10,Math.min(100,Math.round(nw/pw*100)));h=Math.min(2400,Math.max(0,Math.round(nh/4)*4));
  el.style.width=w+'%';el.style.maxWidth='100%';el.style.justifySelf='start';if(el.matches(CARDS)&&getComputedStyle(par).display.includes('grid')&&!getComputedStyle(par).gridAutoFlow.includes('column')){el.style.gridColumn='span '+Math.max(1,Math.min(gridColumns(par),Math.ceil(w*gridColumns(par)/100)));el.style.width='100%';}el.style[el.matches('img')?'height':'minHeight']=h+'px';chip.textContent=w+'% × '+h+'px';chip.style.left=ev.clientX+14+'px';chip.style.top=ev.clientY+14+'px';place()};
 const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);chip.remove();busy=false;if(w!==undefined)setItem(el,it=>{it.w=w;it.h=h})};
 addEventListener('pointermove',move);addEventListener('pointerup',up)}
function openAdjust(el){pushUndo();const p=$('#live-pop');p.replaceChildren();p.hidden=false;const it=()=>slice.items[keyOf(el)]||{},st=()=>it().s||{};
 const row=(label,node)=>{const l=mk('label','',label);l.append(node);p.append(l);return node};
 const set=(prop,val)=>setItem(el,i=>{i.s={...(i.s||{})};if(val===null)delete i.s[prop];else i.s[prop]=val});
 const color=(label,prop)=>{const c=mk('input');c.type='color';c.value=/^#[0-9a-f]{6}$/i.test(st()[prop]||'')?st()[prop]:'#ffffff';c.oninput=()=>set(prop,c.value);const w=mk('span','live-inline');const x=mk('button','','Clear');x.type='button';x.onclick=()=>set(prop,null);w.append(c,x);row(label,w)};
 const range=(label,prop,min,max,def,fmt)=>{const g=mk('input');g.type='range';g.min=min;g.max=max;const cur=prop==='opacity'?Number(st()[prop]??1)*100:(parseFloat((st()[prop]||'').split(' ').pop())||def);g.value=cur;g.oninput=()=>set(prop,fmt(g.value));row(label,g)};
 p.append(mk('strong','live-ptitle','Adjust'));
 color('Background','background');color('Text colour','color');
 range('Padding','padding',0,80,0,v=>v+'px');range('Corner radius','borderRadius',0,60,0,v=>v+'px');
 const al=mk('span','live-inline');['left','center','right'].forEach(a=>{const b=mk('button','',a);b.type='button';b.onclick=()=>set('textAlign',a);al.append(b)});row('Alignment',al);
 if(el.matches('img')||el.querySelector('img'))range('Photo focus','objectPosition',0,100,50,v=>'50% '+v+'%');
 const size=(label,key,min,max)=>{const input=mk('input');input.type='number';input.min=min;input.max=max;input.placeholder='Automatic';input.value=it()[key]??'';input.onchange=()=>{if(input.value==='')setItem(el,i=>{delete i[key]});else if(input.reportValidity())setItem(el,i=>{i[key]=Number(input.value)})};row(label,input)};
 size('Width (%)','w',10,100);size('Minimum height (px)','h',0,2400);
 if(el.matches('.lc-logo')){const mode=mk('select');for(const [v,label] of [['','Automatic by surface'],['original','Original colour'],['light','White'],['dark','Black'],['plate','Original on white backing']]){const o=mk('option','',label);o.value=v;mode.append(o)}mode.value=it().logo||'';mode.onchange=()=>setItem(el,i=>{if(mode.value)i.logo=mode.value;else delete i.logo});row('Logo contrast',mode);range('Logo opacity (%)','opacity',40,100,100,v=>String(Number(v)/100));}
 if(el.matches('img')){const up=mk('input');up.type='file';up.accept='image/*';up.onchange=async()=>{try{if(up.files[0]){const src=await imageFile(up.files[0]);setItem(el,i=>{i.src=src})}}catch(err){toast(err.message,true)}};row('Replace picture',up)}
 if(el.matches('.fx-marquee'))range('Banner time (s)','--fx-speed',15,120,52,v=>v+'s');
 const act=mk('div','live-actions'),rs=mk('button','','Reset block'),hd=mk('button','',it().hide?'Show block':'Hide block');rs.type=hd.type='button';
 rs.onclick=()=>{setItem(el,i=>{for(const k of Object.keys(i))delete i[k]});delete slice.items[keyOf(el)];$('#live-pop').hidden=true;saveSlice();toast('Block reset. Reload to see the original.')};
 hd.onclick=()=>{setItem(el,i=>{if(i.hide)delete i.hide;else i.hide=true});$('#live-pop').hidden=true};act.append(rs,hd);p.append(act);
 const r=el.getBoundingClientRect();p.style.left=Math.max(8,Math.min(innerWidth-270,r.right-250))+'px';p.style.top=Math.max(8,Math.min(innerHeight-p.offsetHeight-8,r.top+34))+'px'}

/* ---------- hover toolbar ---------- */
const ICON={edit:'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',rename:'M4 7V4h16v3M9 20h6M12 4v16',move:'M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20',resize:'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',adjust:'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',hide:'M17.9 17.9A10.9 10.9 0 0 1 12 20C5 20 1 12 1 12a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9.9 9.9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22',show:'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'};
const icon=n=>'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+ICON[n]+'"/></svg>';
let blocksCache=null;const blocks=()=>blocksCache||(blocksCache=$$(BLOCKS).filter(e=>!inRoot(e)&&!canonical(e)&&e.offsetWidth>24&&e.offsetHeight>16&&getComputedStyle(e).visibility!=='hidden'));
function labelOf(b){const r=recOf(b);if(r){const row=(window.SHRI?.[r.group]||[]).find(x=>x.id===r.id);return {categories:'Category',footers:'Footer',events:'Event',news:'News',orgs:'Organization',competitions:'Competition',talent:'Talent',aspire:'Aspire',sponsors:'Sponsor'}[r.group]+(row?' · '+String(row.name||row.title).slice(0,26):'')}
 return (sig(b).split(/[.#]/).pop()||'Block').replace(/[-_]/g,' ').slice(0,28)}
function place(){const bar=$('#live-bar'),grip=$('#live-grip');if(!bar||!grip)return;if(!cur||!cur.isConnected){bar.hidden=grip.hidden=true;cur=null;return}
 bar.hidden=false;const r=cur.getBoundingClientRect(),w=bar.offsetWidth||200;
 bar.style.left=Math.max(4,Math.min(innerWidth-w-4,r.right-w))+'px';bar.style.top=(r.top>38?r.top-34:r.top+4)+'px';
 grip.hidden=false;grip.style.left=r.right-18+'px';grip.style.top=r.bottom-18+'px'}
function select(b){if(cur===b)return place();cur?.classList.remove('live-target');cur=b;if(!b){place();return}
 b.classList.add('live-target');const bar=$('#live-bar'),hidden=!!slice.items[keyOf(b)]?.hide,multi=b.parentElement&&b.parentElement.children.length>1;bar.replaceChildren();
 bar.append(mk('span','live-lbl',labelOf(b)));
 const add=(act,title,ic)=>{const x=mk('button','');x.type='button';x.dataset.act=act;x.title=title;x.setAttribute('aria-label',title);x.innerHTML=icon(ic||act);bar.append(x)};
 if(b.parentElement?.closest(BLOCKS))add('parent','Select containing block','show');add('edit','Edit content');add('rename','Rename');if(multi)add('move','Move (drag, or use arrow keys)');add('adjust','Adjust colours, spacing and focus');add('hide',hidden?'Show block':'Hide block',hidden?'show':'hide');
 place()}
let mx=0,my=0,raf=0;
function probe(){raf=0;if(busy||!editing||!$('#live-pop').hidden)return;
 if(cur){const r=cur.getBoundingClientRect(),m=26;if(mx>=r.left-m&&mx<=r.right+m&&my>=r.top-40&&my<=r.bottom+m)return}
 let best=null,area=1e12;for(const b of blocks()){const r=b.getBoundingClientRect(),m=16;if(mx>=r.left-m&&mx<=r.right+m&&my>=r.top-m&&my<=r.bottom+m){const a=r.width*r.height;if(a<area){area=a;best=b}}}
 if(best)select(best);else if(cur)select(null)}
document.addEventListener('pointermove',e=>{if(!editing)return;if(inRoot(e.target)){if(eventPage&&e.target.closest?.('#app')&&cur)select(null);return}mx=e.clientX;my=e.clientY;if(!raf)raf=requestAnimationFrame(probe)},{passive:true});
addEventListener('scroll',()=>{if(editing&&cur)place()},{passive:true});addEventListener('resize',()=>{blocksCache=null;place()});

async function openContentMenu(){await ensureModel();const d=$('#live-drawer');d.hidden=false;d.replaceChildren();const h=mk('h2','','Add content');const close=mk('button','','Close');close.onclick=()=>d.hidden=true;d.append(h,close);for(const [group,label] of [['events','Event'],['news','News or article'],['competitions','Opportunity'],['orgs','Organization'],['sponsors','Sponsorship'],['talent','Talent'],['aspire','Creative showcase']]){const b=mk('button','live-primary','Add '+label);b.onclick=()=>openRecord({group}).catch(e=>toast(e.message,true));d.append(b)}}
async function openEventOrder(){model=await api('desk');const d=$('#live-drawer');d.hidden=false;d.replaceChildren();const h=mk('h2','','Order events');const help=mk('p','','Drag rows or use ↑ / ↓. This order applies before pagination on event lists and programmes. Calendar dates remain chronological.');const select=mk('select');for(const c of [{id:'all',title:'All categories'},...model.content.categories]){const o=mk('option','',c.title);o.value=c.id;select.append(o)}select.value=document.body.dataset.edition||'all';const list=mk('div','live-event-order');const save=mk('button','live-primary','Save event order');const close=mk('button','','Close');close.onclick=()=>d.hidden=true;d.append(h,help,select,list,save,close);let ids=[];let moving=null;
const draw=()=>{list.replaceChildren();for(const id of ids){const e=model.content.events.find(x=>x.id===id);const row=mk('div','live-order-row');row.draggable=true;const name=mk('span','',e.title+(e.draft?' (draft)':''));row.append(name);for(const [symbol,delta] of [['↑',-1],['↓',1]]){const b=mk('button','',symbol);b.type='button';b.setAttribute('aria-label',delta<0?'Move up':'Move down');b.onclick=()=>{const i=ids.indexOf(id),j=i+delta;if(j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];draw()};row.append(b)}row.ondragstart=ev=>{moving=id;ev.dataTransfer.setData('text/plain',id);ev.dataTransfer.effectAllowed='move'};row.ondragover=ev=>ev.preventDefault();row.ondrop=ev=>{ev.preventDefault();if(!moving||moving===id)return;const from=ids.indexOf(moving);if(from<0)return;ids.splice(from,1);const to=ids.indexOf(id);ids.splice(to+(ev.clientY>row.getBoundingClientRect().top+row.offsetHeight/2?1:0),0,moving);moving=null;draw()};list.append(row)}};
const load=()=>{const c=select.value,rows=model.content.events.filter(e=>c==='all'||[e.category,e.secondaryCategory].includes(c));const prior=model.eventOrder?.[c]||[];const sorted=shriUpcomingFirst(rows,c).map(e=>e.id);ids=[...prior.filter(id=>sorted.includes(id)),...sorted.filter(id=>!prior.includes(id))];draw()};select.onchange=load;load();save.onclick=async()=>{save.disabled=true;try{await api('event-order',{revision:model.revision,category:select.value,ids});location.reload()}catch(e){save.disabled=false;toast(e.message,true)}};
}
/* ---------- ui shell ---------- */
function status(t){const s=$('#live-status');if(s)s.textContent=t}
function toast(t,bad){const x=mk('div','live-toast'+(bad?' bad':''),t);$('#live-root').append(x);setTimeout(()=>x.remove(),4200)}
const $=s=>document.querySelector(s);
function setEditing(on){if(!on&&eventPage&&window.LCInlineEvent?.isActive()&&!window.LCInlineEvent.stop())return;editing=on;blocksCache=null;sessionStorage.setItem('shriLiveEdit',on?'1':'0');document.body.classList.toggle('live-editing',on);$('#live-toggle').setAttribute('aria-pressed',on);
 $('#live-toggle span').textContent=on?'Editing':'Edit site';if(!on){select(null);$('#live-pop').hidden=true;$('#live-drawer').hidden=true}else {status(eventPage?'Edit event cards or use + to add content':'Hover near any block');if(eventPage)window.LCInlineEvent?.start({api,upload:imageFile,error:e=>toast(e,true)})}}
function buildUI(){const root=mk('div');root.id='live-root';
 root.innerHTML='<div id="live-dock" role="toolbar" aria-label="Site editor"><button id="live-toggle" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+ICON.edit+'"/></svg><span>Edit site</span></button><button id="live-undo" type="button">Undo</button><button id="live-reset" type="button">Reset page</button><button id="live-add-event" type="button">Add event</button><button id="live-order-events" type="button">Order events</button><button id="live-add-content" type="button">Add content</button><button id="live-calendar" type="button">Calendar settings</button><a href="/admin" target="_blank" rel="noopener">Desk</a><button id="live-out" type="button">Sign out</button><em id="live-status" role="status"></em></div><div id="live-bar" hidden></div><button id="live-grip" hidden type="button" title="Drag to resize (Shift keeps proportions, double-click resets)" aria-label="Resize"></button><div id="live-pop" hidden></div><aside id="live-drawer" hidden></aside>';
 document.body.append(root);
 if(PAGEFILE==='event-detail.html'&&qs.get('id')){
  const edit=mk('button','live-primary','Edit event content');
  edit.type='button';edit.onclick=()=>{if(!editing)setEditing(true);else if(window.LCInlineEvent?.isActive())window.LCInlineEvent.edit();else window.LCInlineEvent?.start({api,upload:imageFile,error:e=>toast(e,true)})};
  $('#live-dock').insertBefore(edit,$('#live-add-event'));
 }
 $('#live-grip').innerHTML=icon('resize');
 $('#live-toggle').onclick=()=>setEditing(!editing);
 for(const [selector,record] of [['#live-add-event',{group:'events'}],['#live-calendar',{group:'calendarSettings',id:'calendar'}]]){
  $(selector).onclick=()=>openRecord(record).catch(e=>toast(e.message,true));
 }
 $('#live-order-events').onclick=()=>openEventOrder().catch(e=>toast(e.message,true));
 $('#live-add-content').onclick=()=>openContentMenu().catch(e=>toast(e.message,true));
 $('#live-out').onclick=async()=>{if(eventPage&&window.LCInlineEvent?.isDirty()&&!window.LCInlineEvent.stop())return;await api('logout',{});sessionStorage.removeItem('shriLiveEdit');location.reload()};
 $('#live-undo').onclick=async()=>{const u=JSON.parse(sessionStorage.getItem('shriLiveUndo:'+PAGE)||'[]');if(!u.length)return toast('Nothing to undo on this page.');slice=JSON.parse(u.pop());sessionStorage.setItem('shriLiveUndo:'+PAGE,JSON.stringify(u));if(await saveSlice(true))location.reload()};
 $('#live-reset').onclick=async()=>{if(!confirm('Remove every layout change on this page?'))return;pushUndo();slice={items:{},order:{}};if(await saveSlice(true))location.reload()};
 const bar=$('#live-bar');
 bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!cur)return;const a=b.dataset.act,el=cur;
  if(a==='parent'){select(el.parentElement.closest(BLOCKS));return}if(a==='edit'){const owner=el.closest(CARDS+',.edition-hero,.sm-article');const r=recOf(el)||(owner&&recOf(owner))||(detail&&el.closest('main')&&recOf(el.closest('main')));if(r)openRecord(r).catch(x=>toast(x.message,true));else if(el.matches('img'))openAdjust(el);else rename(el)}
  else if(a==='rename')rename(el);else if(a==='adjust')openAdjust(el);
  else if(a==='hide'){pushUndo();setItem(el,i=>{if(i.hide)delete i.hide;else i.hide=true});select(null);cur=null;select(el)}});
 bar.addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-act=move]');if(b&&cur){e.preventDefault();startMove(cur,e)}});
 bar.addEventListener('keydown',e=>{if(e.target.dataset.act!=='move'||!cur)return;const k={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(k){e.preventDefault();nudge(cur,k)}});
 $('#live-grip').addEventListener('pointerdown',e=>{if(cur){e.preventDefault();startResize(cur,e)}});
 $('#live-grip').addEventListener('dblclick',()=>{if(!cur)return;pushUndo();const el=cur;setItem(el,i=>{delete i.w;delete i.h});el.style.width=el.style.minHeight='';place()});
 document.addEventListener('pointerdown',e=>{const p=$('#live-pop');if(!p.hidden&&!e.target.closest('#live-pop,#live-bar'))p.hidden=true},true);
 document.addEventListener('dblclick',e=>{if(!editing||inRoot(e.target))return;const t=e.target.closest('h1,h2,h3,h4,p,strong,[data-copy]');if(t&&!t.isContentEditable&&t.closest('main')){if(PAGEFILE==='event-detail.html'){eventEditor(qs.get('id'),t.closest('[data-event-block]')?.dataset.eventBlock);return}orig.set(t,t.textContent.trim());editText(t,x=>commitText(t,x))}});
 document.addEventListener('click',e=>{if(!editing||inRoot(e.target)||e.altKey)return;if(e.target.isContentEditable)return;const a=e.target.closest('a,button,[data-ev],[onclick],select,label');
  if(a){e.preventDefault();e.stopPropagation()}{const direct=e.target.closest(BLOCKS);if(direct){select(direct);return}const x=e.clientX,y=e.clientY;let best=null,area=1e12;for(const b of blocks()){const r=b.getBoundingClientRect();if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom&&r.width*r.height<area){area=r.width*r.height;best=b}}if(best)select(best)}},true);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy){$('#live-pop').hidden=true;$('#live-drawer').hidden=true}});
 setEditing(sessionStorage.getItem('shriLiveEdit')==='1'||qs.has('edit'))}
function loginDialog(){if($('#live-login'))return;const d=mk('div');d.id='live-login';d.innerHTML='<form><strong>Administrator sign-in</strong><label>Password<input type="password" autocomplete="current-password" required></label><p role="alert"></p><div><button type="submit" class="live-primary">Sign in</button><button type="button">Cancel</button></div></form>';
 document.body.append(d);const f=d.querySelector('form'),i=f.querySelector('input');i.focus();f.querySelector('button[type=button]').onclick=()=>d.remove();
 f.onsubmit=async e=>{e.preventDefault();try{await api('login',{password:i.value});sessionStorage.setItem('shriLiveEdit','1');location.reload()}catch(x){f.querySelector('p').textContent=x.message}}}

/* ---------- start ---------- */
async function start(){
 try{const r=await fetch('/layout.json?editor',{cache:'no-store'});if(r.ok){L=await r.json();slice=JSON.parse(JSON.stringify(L.pages?.[PAGE]||(detail?L.pages?.[PAGEFILE]:null)||{items:{},order:{}}));slice.items??={};slice.order??={}}}catch{}
 ready=true;refresh();
 // New servers include editor state in the uncached layout response.
 if(typeof L.signedIn==='boolean')admin=L.signedIn;
 else try{const r=await fetch('/api/session',{cache:'no-store'});admin=r.ok}catch{admin=false}
 if(admin)buildUI();
 else {if(qs.has('edit'))loginDialog();addEventListener('keydown',e=>{if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==='e'){e.preventDefault();if(location.protocol!=='file:')loginDialog()}})} }
if(document.readyState==='loading')addEventListener('DOMContentLoaded',start);else start();
})();
