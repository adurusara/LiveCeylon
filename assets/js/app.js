const navButtons=[...document.querySelectorAll('.mainnav button')];
const GPLUS_PAGE_PATHS={discover:'index.html',events:'pages/event-catalog.html',competitions:'pages/opportunities.html',calendar:'pages/calendar.html',aspire:'pages/aspire.html',about:'pages/about.html',services:'pages/about.html#services',sponsors:'pages/sponsors.html',eventDetail:'pages/event-detail.html',categories:'pages/categories.html',category:'pages/category.html',newswire:'pages/newswire.html',organizations:'pages/organizations.html'};
function go(id){
 if(id==='services'){location.href=(location.pathname.includes('/pages/')?'':'pages/')+'about.html#services';return;}
 const target=document.getElementById(id);
 if(!target){let dest=GPLUS_PAGE_PATHS[id];if(!dest)return;const inPages=/\/pages\//.test(location.pathname);if(inPages)dest=(id==='discover'?'../index.html':dest.replace(/^pages\//,''));location.href=dest;return;}
 document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p===target));navButtons.forEach(b=>b.classList.toggle('active',b.dataset.page===id));
 if(id==='calendar')renderCalendar();if(id==='events')applyCatalogFilters();if(id==='aspire')renderAspireGallery();window.scrollTo({top:0,behavior:'smooth'});
}

const gplusSectionBannerInfo={
 calendar:['The LiveCeylon Calendar','Your next opportunity starts here','Browse dates, discover events and keep track of competitions, workshops and activities.','◷'],
 events:['Event Catalog','Find the event that moves you','Explore events, open their full details, and follow galleries and official resources.','✧'],
 competitions:['Opportunities','Take your next challenge','Discover competitions, deadlines and opportunities to test your ideas and skills.','🏆'],
 about:['About LiveCeylon','A platform for opportunities and people','Learn about our purpose: making events, competitions and youth creativity easier to discover.','LC'],
  sponsors:['Partners & Sponsors','Help good opportunities reach further','Explore ways organisations can support events, creators and youth initiatives.','✦'],
};
function addGPlusSectionBanners(){Object.entries(gplusSectionBannerInfo).forEach(([id,item])=>{const panel=document.getElementById(id);if(!panel||panel.querySelector(':scope > .panel-banner'))return;const banner=document.createElement('div');banner.className='panel-banner';banner.innerHTML=`<div class="panel-banner-copy"><div class="panel-banner-kicker">LiveCeylon · ${item[0].replace(/&/g,'&amp;')}</div><h1>${item[1]}</h1><p>${item[2]}</p></div><div class="panel-banner-mark" aria-hidden="true">${item[3]}</div>`;panel.insertBefore(banner,panel.firstElementChild);});}
addGPlusSectionBanners();
function filterCards(){applyCatalogFilters()}
function syncCatalogSearch(value){const global=document.getElementById('globalSearch');if(global)global.value=value;applyCatalogFilters()}
function eventCategoryNames(e){
 return window.SHRI.eventCategories(e).map(c=>c.title).join(' / ');
}
function eventLine(e){
 const categories=window.SHRI.eventCategories(e);
 if(!categories.length)return '';
 const [first,second]=categories.map(c=>c.color);
 const fill=second?'linear-gradient(to right,'+first+' 50%,'+second+' 50%)':first;
 const label=escapeHTML(e.title+' · '+eventCategoryNames(e));
 return '<span class="event-underline" role="img" aria-label="'+label+'" title="'+label+'" style="background:'+fill+'"></span>';
}
function eventTags(e){const loc=(e.location+' '+e.description).toLowerCase(),locations=[];if(/colombo/.test(loc))locations.push('colombo','western');if(/western province/.test(loc))locations.push('western');if(/islandwide|national/.test(loc))locations.push('islandwide');if(/online|virtual/.test(loc))locations.push('online');if(!locations.length)locations.push('islandwide');return {categories:window.SHRI.eventCategories(e).map(c=>c.id),locations,search:(e.title+' '+e.type+' '+e.organizer+' '+e.location+' '+e.description+' '+eventCategoryNames(e)).toLowerCase()}}
function applyCatalogFilters(keepPage){if(keepPage!==true)shriCatalogPage=1;const global=document.getElementById('globalSearch'),local=document.getElementById('catalogSearch'),search=((local&&local.value)||(global&&global.value)||'').toLowerCase().trim(),category=document.getElementById('catalogCategory')?.value||'all',bounds=shriRangeBounds(document.getElementById('catalogRange')?.value||'');const matched=[];document.querySelectorAll('.catalog-event-card').forEach(card=>{const tags=JSON.parse(card.dataset.tags),date=card.dataset.date||'';const ok=(!search||tags.search.includes(search))&&(category==='all'||tags.categories.includes(category))&&(!bounds||((card.dataset.endDate||date)>=bounds[0]&&date<=bounds[1]));card.hidden=true;if(ok)matched.push(card)});const pages=Math.max(1,Math.ceil(matched.length/SHRI_PAGE_SIZE));if(shriCatalogPage>pages)shriCatalogPage=pages;matched.forEach((card,i)=>{card.hidden=!(i>=(shriCatalogPage-1)*SHRI_PAGE_SIZE&&i<shriCatalogPage*SHRI_PAGE_SIZE)});const count=document.getElementById('catalogResultCount');if(count)count.textContent=matched.length?`Showing ${Math.min(matched.length,(shriCatalogPage-1)*SHRI_PAGE_SIZE+1)}–${Math.min(matched.length,shriCatalogPage*SHRI_PAGE_SIZE)} of ${matched.length} matching events (${calendarEvents.length} listed)`:`No matching events (${calendarEvents.length} listed)`;const pager=document.getElementById('catalogPager');if(pager)pager.innerHTML=shriPagerHTML(matched.length,shriCatalogPage,'shriGoCatalog');document.querySelectorAll('#opportunityGrid .opp-card').forEach(card=>{const text=(card.dataset.search+' '+card.innerText).toLowerCase();card.style.display=!search||text.includes(search)?'flex':'none'});const empty=document.getElementById('catalogEmpty');if(empty)empty.hidden=matched.length>0}
function resetCatalogFilters(){const global=document.getElementById('globalSearch'),cat=document.getElementById('catalogCategory'),range=document.getElementById('catalogRange'),search=document.getElementById('catalogSearch');if(global)global.value='';if(search)search.value='';if(cat)cat.value='all';if(range)range.value='';applyCatalogFilters();showToast('Filters cleared')}
function showToast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.remove('show'),2200)}

function showCompetitionInfo(title,description,details={}){
  let modal=document.getElementById('competitionInfoModal');
  if(!modal){
    modal=document.createElement('div');modal.id='competitionInfoModal';modal.className='competition-info-backdrop';
    modal.innerHTML=`<section class="competition-info-dialog competition-detail-modal" role="dialog" aria-modal="true" aria-labelledby="competitionInfoTitle">
      <button type="button" class="competition-info-close" aria-label="Close details">×</button>
      <div class="competition-detail-banner"><img id="competitionBannerImage" alt="Competition banner"><div class="competition-detail-banner-shade"></div><div class="competition-detail-banner-copy"><span id="competitionCategory" class="competition-detail-category">LiveCeylon COMPETITION</span><h2 id="competitionInfoTitle"></h2><p id="competitionShortIntro"></p></div></div>
      <div class="competition-detail-body"><div class="competition-detail-intro"><div class="eyebrow">ABOUT THIS OPPORTUNITY</div><p id="competitionInfoText"></p><div class="competition-link-list" id="competitionLinkList"><a class="competition-resource-link" id="competitionOfficialLink" href="#" target="_blank" rel="noopener" hidden><span class="competition-resource-icon">↗</span><span><strong>Official website</strong><small>Visit the organiser's page for updates and registration</small></span><b>Open ↗</b></a><a class="competition-resource-link" id="competitionRulesLink" href="#" target="_blank" rel="noopener" hidden><span class="competition-resource-icon">▤</span><span><strong>Rules & regulations</strong><small>Read the full eligibility criteria and competition guidelines</small></span><b>View ↗</b></a><div id="competitionLinksPlaceholder" class="competition-links-placeholder"><span>↗</span><div><strong>Official links and guidelines</strong><p>Organiser website and rules documents will appear here when added to this listing.</p></div></div></div></div>
      <aside class="competition-detail-side"><div class="competition-side-heading"><span>QUICK INFORMATION</span><i>LC</i></div><div class="competition-facts"><div><small>WHO CAN ENTER</small><strong id="competitionWho">Check organiser eligibility</strong></div><div><small>AGE / GRADE</small><strong id="competitionAge">See official rules</strong></div><div><small>DEADLINE</small><strong id="competitionDeadline">Confirm with organiser</strong></div></div><p class="competition-modal-note" id="competitionModalNote"></p><button type="button" class="competition-browse-link" id="competitionBrowseAll">Explore all opportunities <span>↗</span></button></aside></div>
    </section>`;
    document.body.appendChild(modal);
    modal.querySelector('.competition-info-close').addEventListener('click',()=>closeCompetitionInfo());
    modal.addEventListener('click',e=>{if(e.target===modal)closeCompetitionInfo()});
    modal.querySelector('#competitionBrowseAll').addEventListener('click',()=>{closeCompetitionInfo();go('competitions')});
    document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCompetitionInfo()});
  }
  modal.querySelector('#competitionInfoTitle').textContent=title;
  modal.querySelector('#competitionShortIntro').textContent=details.shortIntro||description;
  modal.querySelector('#competitionInfoText').textContent=details.intro||description;
  modal.querySelector('#competitionCategory').textContent=details.category||'LiveCeylon · COMPETITION';
  const banner=modal.querySelector('#competitionBannerImage');banner.src=details.image||'';banner.alt=title+' banner';banner.style.display=details.image?'block':'none';
  const setFact=(id,val,fallback)=>{modal.querySelector('#'+id).textContent=val||fallback};
  setFact('competitionWho',details.who,'Check organiser eligibility');setFact('competitionAge',details.age,'See official rules');setFact('competitionDeadline',details.deadline,'Confirm with organiser');
  const rules=modal.querySelector('#competitionRulesLink'),official=modal.querySelector('#competitionOfficialLink'),placeholder=modal.querySelector('#competitionLinksPlaceholder');
  rules.hidden=!details.rulesUrl;rules.href=details.rulesUrl||'#';official.hidden=!details.officialUrl;official.href=details.officialUrl||'#';
  placeholder.hidden=!!(details.rulesUrl||details.officialUrl);
  modal.querySelector('#competitionModalNote').textContent=details.note||'Confirm current dates and requirements with the official organiser.';
  modal.classList.add('show');document.body.style.overflow='hidden';
}
function closeCompetitionInfo(){const modal=document.getElementById('competitionInfoModal');if(modal)modal.classList.remove('show');document.body.style.overflow='';}

const calendarEvents = window.SHRI.events;
const SHRI_PAGE_SIZE = 12;
let shriCatalogPage = 1;
function shriCat(id){return window.SHRI.categories.find(c=>c.id===id)||null}
function shriCatTitle(id){const c=shriCat(id);return c?c.title:''}
function shriCatChip(id){const c=shriCat(id);return c?`<span class="sm-chip" style="--c:${c.color}">${c.glyph} ${escapeHTML(c.title)}</span>`:''}
function shriToday(){const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0')}
function shriRangeBounds(r){const n=new Date(),d0=new Date(n.getFullYear(),n.getMonth(),n.getDate()),iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),add=(d,k)=>{const x=new Date(d);x.setDate(x.getDate()+k);return x},mon=add(d0,-((d0.getDay()+6)%7));if(r==='today')return[iso(d0),iso(d0)];if(r==='week')return[iso(d0),iso(add(mon,6))];if(r==='nextweek')return[iso(add(mon,7)),iso(add(mon,13))];if(r==='month')return[iso(d0),iso(new Date(d0.getFullYear(),d0.getMonth()+1,0))];if(r==='nextmonth')return[iso(new Date(d0.getFullYear(),d0.getMonth()+1,1)),iso(new Date(d0.getFullYear(),d0.getMonth()+2,0))];return null}
function shriUpcomingFirst(list,category="all"){const t=shriToday();const up=list.filter(e=>(e.endDate||e.date)>=t).sort((a,b)=>a.date.localeCompare(b.date)),past=list.filter(e=>e.date&&(e.endDate||e.date)<t).sort((a,b)=>b.date.localeCompare(a.date));const ordered=up.concat(list.filter(e=>!e.date),past);const rank=category==='__date_only__'?[]:(window.SHRI_EVENT_ORDER?.[category]||window.SHRI_EVENT_ORDER?.all||[]);const positions=new Map(rank.map((id,i)=>[id,i]));return ordered.sort((a,b)=>(positions.get(a.id)??Infinity)-(positions.get(b.id)??Infinity)||0)}
function shriFeatured(n){const pool=shriUpcomingFirst(calendarEvents),out=[],seen=new Set();pool.forEach(e=>{if(out.length<n&&!seen.has(e.category)){seen.add(e.category);out.push(e)}});pool.forEach(e=>{if(out.length<n&&!out.includes(e))out.push(e)});return out}
function shriPagerHTML(total,page,fn){const pages=Math.ceil(total/SHRI_PAGE_SIZE);if(pages<=1)return '';let h='<button type="button" class="sm-page" '+(page<=1?'disabled':'')+' onclick="'+fn+'('+(page-1)+')" aria-label="Previous page">‹</button>';for(let i=1;i<=pages;i++)h+='<button type="button" class="sm-page'+(i===page?' on':'')+'" onclick="'+fn+'('+i+')" aria-label="Page '+i+'"'+(i===page?' aria-current="page"':'')+'>'+i+'</button>';h+='<button type="button" class="sm-page" '+(page>=pages?'disabled':'')+' onclick="'+fn+'('+(page+1)+')" aria-label="Next page">›</button>';return h}
function shriGoCatalog(n){shriCatalogPage=n;applyCatalogFilters(true);document.getElementById('eventCatalogGrid')?.scrollIntoView({behavior:'smooth',block:'start'})}

function extraLabels(e){
  return (e.eventLabels||'').split(',').map(v=>v.trim()).filter(Boolean);
}
function eventAudienceLabels(e){
  const age=e.ageRange;
  return [e.targetGroup, age==='All ages'?age:age && 'Ages '+age.replace('-','–'), e.genderFocus,...extraLabels(e)].filter(Boolean);
}
function matchesAge(range,age){
  if(!age || range==='All ages')return true;
  if(!range)return false;
  const [low,high]=range.replace('+','').split('-').map(Number);
  return +age>=low && (high===undefined || +age<=high);
}
function discoverSelection(host){
  let bar=document.getElementById('eventAudience');
  if(!bar){
    bar=document.createElement('div');
    bar.id='eventAudience';
    bar.setAttribute('role','search');
    bar.setAttribute('aria-label','Filter events');
    for(const [key,title,read] of [
      ['group','Audience',e=>[e.targetGroup]],['age','Age',null],
      ['gender','Gender',e=>[e.genderFocus]],['tag','Label',extraLabels]
    ]){
      const choices=read?[...new Set(calendarEvents.flatMap(read).filter(Boolean))].sort():[];
      if(read?!choices.length:!calendarEvents.some(e=>e.ageRange))continue;
      const label=document.createElement('label');
      label.textContent=title;
      const input=document.createElement(read?'select':'input');
      input.id='aud-'+key;
      if(read){
        input.add(new Option('Any',''));
        choices.forEach(v=>input.add(new Option(v,v)));
      }else{
        input.type='number';input.min=0;input.max=120;input.placeholder='Any';
      }
      label.append(input);bar.append(label);
    }
    if(!bar.children.length)return null;
    bar.insertAdjacentHTML('beforeend','<button type="button">Reset</button><output aria-live="polite"></output>');
    host.before(bar);
    const refresh=()=>{bar.dataset.page=0;renderDiscoverBillboards()};
    bar.addEventListener('input',refresh);
    bar.querySelector('button').onclick=()=>{
      bar.querySelectorAll('select,input').forEach(el=>el.value='');refresh();
    };
    const next=document.createElement('button');
    next.type='button';next.id='aud-next';
    host.after(next);
  }
  const value=k=>bar.querySelector('#aud-'+k)?.value||'';
  const group=value('group'),gender=value('gender'),tag=value('tag'),age=value('age');
  const invalid=bar.querySelector('input:invalid');
  const active=group||gender||tag||age||invalid;
  const hits=invalid?[]:calendarEvents.filter(e=>
    (!group || e.targetGroup===group || e.targetGroup==='Everyone') &&
    (!gender || e.genderFocus===gender || e.genderFocus==='All genders') &&
    (!tag || extraLabels(e).includes(tag)) && matchesAge(e.ageRange,age));
  const page=Number(bar.dataset.page||0);
  const next=document.getElementById('aud-next');
  next.hidden=!active || hits.length<=4;
  const last=(page+1)*4>=hits.length;
  next.textContent=last?'Back to first events':'Next events →';
  next.onclick=()=>{
    bar.dataset.page=last?0:page+1;
    renderDiscoverBillboards();
    const first=host.querySelector('.billboard-tile');
    first?.focus({preventScroll:true});
    host.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  bar.querySelector('output').textContent=invalid?'Enter a whole age from 0 to 120':active?
    (hits.length>4?(page*4+1)+'–'+Math.min((page+1)*4,hits.length)+' of ':'')+hits.length+(hits.length===1?' event':' events'):'';
  return active?shriUpcomingFirst(hits).slice(page*4,page*4+4):null;
}
function renderDiscoverBillboards(){
  const host=document.getElementById('discoverEventBillboard');if(!host)return;
  const selection=discoverSelection(host);
  const featured=selection??shriFeatured(4);host.style.setProperty('--radar-rows',Math.max(1,featured.length-1));if(!featured.length){host.innerHTML=selection?'<div class="billboard-loading">No matching events. Try another filter or reset.</div>':'<div class="billboard-loading">New events are coming soon.</div>';return;}
  host.innerHTML=featured.map((e,i)=>{
    const date=e.date?new Date(e.date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'Date TBA';
    const image=e.image||window.SHRI.art(e.category);
    const labels=eventAudienceLabels(e);
    if(!labels.length)labels.push('Audience unspecified');
    const chips=labels.map(v=>`<span>${escapeHTML(v)}</span>`).join('');
    return `<button type="button" class="billboard-tile ${i===0?'billboard-feature':'billboard-mini'}" data-event-id="${escapeHTML(e.id)}" aria-label="Open full event page for ${escapeHTML(e.title)} · ${escapeHTML(labels.join(', '))}"><img src="${escapeHTML(image)}" alt="" ${i===0?'fetchpriority="high"':'loading="lazy"'}><span class="billboard-badge">${escapeHTML(eventCategoryNames(e)||e.type||'Featured event')} · ${escapeHTML(date)}</span><span class="billboard-copy"><span class="billboard-type">${i===0?'FEATURED EVENT':'ON THE LiveCeylon RADAR'}</span><h2>${escapeHTML(e.title)}</h2><span class="aud-tags">${chips}</span><span class="billboard-summary">${escapeHTML(e.description||'Open the full event profile for information, gallery and official links.')}</span><span class="billboard-link">View event page <span>↗</span></span></span></button>`;
  }).join('');
  host.querySelectorAll('.billboard-tile').forEach(tile=>tile.addEventListener('click',()=>openDiscoverEventDirect(tile.dataset.eventId)));
}
function openDiscoverEventDirect(id){
 const base=location.pathname.includes('/pages/')?'':'pages/';
 location.assign(base+'event-detail.html?id='+encodeURIComponent(id));
}

const localToday = new Date();
let calendarYear=localToday.getFullYear(), calendarMonth=localToday.getMonth(), selectedCalendarDate=`${localToday.getFullYear()}-${String(localToday.getMonth()+1).padStart(2,'0')}-${String(localToday.getDate()).padStart(2,'0')}`;
function loadEvents(){renderCalendar();renderDynamicEventDirectory();renderDiscoverBillboards();}
function escapeHTML(value){return String(value??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));}
function eventPoster(event){
 const date=new Date(event.date+'T12:00:00');
 const day=!event.date?'Date':date.toLocaleDateString('en-GB',{day:'numeric'});
 const month=!event.date?'TBA':date.toLocaleDateString('en-GB',{month:'short'});
 const label=[event.title,day+' '+month,event.location].filter(Boolean).join(' · ');
 return `<button class="catalog-image-button" type="button" aria-label="${escapeHTML(label)}">
  <img class="catalog-event-image" src="${escapeHTML(event.image||window.SHRI.art(event.category))}" loading="lazy" alt="">
  <span class="catalog-date-badge" aria-hidden="true"><strong>${day}</strong><span>${month}</span></span>
  <span class="poster-caption" aria-hidden="true"><strong>${escapeHTML(event.title)}</strong><small class="lm-poster-extra">${escapeHTML([event.time,event.location].filter(Boolean).join(' · '))}</small></span>
 </button>`;
}
function renderDynamicEventDirectory(){const grid=document.getElementById('eventCatalogGrid');if(!grid)return;
 const categorySelect=document.getElementById('catalogCategory');
 if(categorySelect){const current=categorySelect.value;categorySelect.replaceChildren(new Option('All categories','all'),...window.SHRI.categories.map(c=>new Option(c.title,c.id)));if([...categorySelect.options].some(o=>o.value===current))categorySelect.value=current;}
 grid.innerHTML='';const sort=document.getElementById('catalogSort')?.value||'date';const sorted=sort==='title'?calendarEvents.slice().sort((a,b)=>a.title.localeCompare(b.title)):shriUpcomingFirst(calendarEvents,sort==='chronological'?'__date_only__':'all');sorted.forEach(e=>{const card=document.createElement('article');
  card.className='catalog-event-card';
  card.dataset.tags=JSON.stringify(eventTags(e));
  card.dataset.date=e.date;card.dataset.endDate=e.endDate||e.date;
  card.dataset.eventId=e.id;
  const category=shriCat(e.category);
  if(category)card.style.setProperty('--c',category.color);
  card.innerHTML=eventPoster(e);
  card.querySelector('button').addEventListener('click',()=>openCalendarEvent(e.id));
  grid.appendChild(card)});const empty=document.createElement('div');empty.id='catalogEmpty';empty.className='catalog-empty';empty.hidden=true;empty.innerHTML='<strong>No matching events yet.</strong><span>Try another keyword, category or date range.</span>';grid.appendChild(empty);if(!document.getElementById('catalogPager')){const pg=document.createElement('nav');pg.id='catalogPager';pg.className='sm-pager';pg.setAttribute('aria-label','Event pages');grid.insertAdjacentElement('afterend',pg)}applyCatalogFilters(true);}

function dateKey(y,m,d){return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
function populateCalendarFilters(){const type=document.getElementById('eventTypeFilter'),loc=document.getElementById('eventLocationFilter');if(!type||!loc)return;const currentType=type.value,currentLoc=loc.value;type.innerHTML='<option value="all">All categories</option>';window.SHRI.categories.forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.title;type.appendChild(o)});loc.innerHTML='<option value="all">All locations</option>';[...new Set(calendarEvents.map(e=>e.location))].sort().forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;loc.appendChild(o)});if([...type.options].some(o=>o.value===currentType))type.value=currentType;if([...loc.options].some(o=>o.value===currentLoc))loc.value=currentLoc}
function datePassesFilter(key){const day=Number(key.slice(-2)),[y,m,d]=key.split('-').map(Number),date=new Date(y,m-1,d),pattern=document.getElementById('dayPatternFilter')?.value||'all';if(pattern==='odd'&&day%2===0)return false;if(pattern==='even'&&day%2!==0)return false;if(pattern==='weekdays'&&(date.getDay()===0||date.getDay()===6))return false;if(pattern==='weekends'&&date.getDay()!==0&&date.getDay()!==6)return false;if(pattern==='events'&&!calendarEvents.some(e=>window.SHRI.inDateRange(e,key)&&eventPassesFilter(e)))return false;return true}
function eventPassesFilter(e){const type=document.getElementById('eventTypeFilter')?.value||'all',loc=document.getElementById('eventLocationFilter')?.value||'all';return(type==='all'||window.SHRI.eventCategories(e).some(c=>c.id===type))&&(loc==='all'||e.location===loc)}
function filteredEventsForDate(key){return calendarEvents.filter(e=>window.SHRI.inDateRange(e,key)&&eventPassesFilter(e))}
function applyCalendarFilters(){populateCalendarFilters();renderCalendar()}
function resetCalendarFilters(){const p=document.getElementById('dayPatternFilter'),t=document.getElementById('eventTypeFilter'),l=document.getElementById('eventLocationFilter');if(p)p.value='all';if(t)t.value='all';if(l)l.value='all';renderCalendar()}
function renderCalendar(){const grid=document.getElementById('calendarGrid');if(!grid)return;populateCalendarFilters();const first=new Date(calendarYear,calendarMonth,1);document.getElementById('calendarMonthLabel').textContent=first.toLocaleDateString('en-US',{month:'long',year:'numeric'});grid.innerHTML='';window.SHRI.calendarWeek().days.forEach(day=>{const h=document.createElement('div');h.className='calendar-weekday';h.textContent=day;grid.appendChild(h)});const start=(first.getDay()-window.SHRI.calendarWeek().offset+7)%7,days=new Date(calendarYear,calendarMonth+1,0).getDate(),prevDays=new Date(calendarYear,calendarMonth,0).getDate();let shownDates=0,shownEvents=0;for(let i=0;i<42;i++){let y=calendarYear,m=calendarMonth,d,muted=false;if(i<start){d=prevDays-start+i+1;m=calendarMonth-1;muted=true;if(m<0){m=11;y--}}else if(i>=start+days){d=i-start-days+1;m=calendarMonth+1;muted=true;if(m>11){m=0;y++}}else{d=i-start+1;m=calendarMonth}const key=dateKey(y,m,d),matches=filteredEventsForDate(key),dateAllowed=datePassesFilter(key);if(!muted&&dateAllowed)shownDates++;if(!muted&&dateAllowed)shownEvents+=matches.length;const b=document.createElement('button');b.type='button';b.className='calendar-day'+(muted?' muted':'')+(key===selectedCalendarDate?' selected':'')+(matches.length?' has-visible-event':'')+(!dateAllowed?' filtered-out':'');b.setAttribute('aria-label',`${key}${matches.length?' '+matches.length+' matching events':''}${!dateAllowed?' (filtered out)':''}`);const num=document.createElement('span');num.className='day-number';num.textContent=d;b.appendChild(num);if(matches.length&&dateAllowed){b.insertAdjacentHTML('beforeend',matches.map(eventLine).join(''));const count=document.createElement('span');count.className='event-count';count.textContent=matches.length===1?'1 event':`${matches.length} events`;b.appendChild(count)}b.onclick=()=>{selectedCalendarDate=key;renderCalendar();renderDayAgenda(key);openDayPopup(key)};grid.appendChild(b)}const pattern=document.getElementById('dayPatternFilter')?.selectedOptions[0]?.textContent||'All days';const summary=document.getElementById('calendarFilterSummary');if(summary)summary.textContent=`${pattern} · ${shownDates} dates visible · ${shownEvents} matching events`;renderDayAgenda(selectedCalendarDate)}
function renderDayAgenda(key){const box=document.getElementById('dayAgenda');if(!box)return;const [y,m,d]=key.split('-').map(Number);const dt=new Date(y,m-1,d),dateAllowed=datePassesFilter(key);box.innerHTML=`<h3>Day agenda</h3><div class="agenda-date">${dt.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</div>`;if(!dateAllowed){box.innerHTML+='<div class="agenda-empty">This date is hidden by your current day-pattern filter. Choose a matching date or reset the filters.</div>';return}const events=filteredEventsForDate(key);if(!events.length){box.innerHTML+='<div class="agenda-empty">No events match the current filters for this date. Try another date, category or location.</div>';return}events.forEach(e=>{const item=document.createElement('article');item.className='agenda-event';item.innerHTML=`<div class="agenda-type">${window.SHRI.eventCategories(e).map(c=>shriCatChip(c.id)).join(' ')} ${escapeHTML(e.type)}</div><h4>${escapeHTML(e.title)}</h4>${eventLine(e)}<p>${escapeHTML(e.time)}<br>${escapeHTML(e.location)}<br>${escapeHTML(e.organizer)}</p><p>${escapeHTML(e.description)}</p><a class="agenda-link" href="#eventDetail" onclick="openCalendarEvent('${escapeHTML(e.id)}');return false;">Open dedicated event page ↗</a>`;box.appendChild(item)})}
function closeDayPopup(){const back=document.getElementById('dayPopupBackdrop');if(back)back.classList.remove('show');document.body.style.overflow='';}
function openDayPopup(key){const back=document.getElementById('dayPopupBackdrop'),title=document.getElementById('dayPopupTitle'),sub=document.getElementById('dayPopupSub'),content=document.getElementById('dayPopupContent');const [y,m,d]=key.split('-').map(Number);const dt=new Date(y,m-1,d);title.textContent=dt.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});sub.textContent=dt.toLocaleDateString('en-US',{year:'numeric'})+' · Click an event card to open its dedicated LiveCeylon page';const events=datePassesFilter(key)?filteredEventsForDate(key):[];content.innerHTML='';if(!events.length){content.innerHTML='<div class="day-popup-empty"><strong>No matching events for this date</strong>Try changing the day pattern, category or location filters.</div>';}else{const grid=document.createElement('div');grid.className='day-event-grid';events.forEach((e,i)=>{const card=document.createElement('button');card.type='button';card.className='day-event-card';card.style.animationDelay=(i*65)+'ms';card.setAttribute('aria-label','Open event page: '+e.title);card.innerHTML=`<span class="day-event-type">${window.SHRI.eventCategories(e).map(c=>shriCatChip(c.id)).join(' ')} ${escapeHTML(e.type)}</span><h3>${escapeHTML(e.title)}</h3>${eventLine(e)}<div class="day-event-meta"><span>◷ ${escapeHTML(e.time)}</span><span>⌖ ${escapeHTML(e.location)}</span><span>◎ ${escapeHTML(e.organizer)}</span></div><p class="day-event-desc">${escapeHTML(e.description)}</p><div class="day-event-open"><span>View event details</span><span>↗</span></div>`;card.addEventListener('click',()=>{closeDayPopup();openCalendarEvent(e.id)});grid.appendChild(card)});content.appendChild(grid)}back.classList.add('show');document.body.style.overflow='hidden';const close=back.querySelector('.day-popup-close');if(close)close.focus()}
function shiftCalendar(delta){calendarMonth+=delta;if(calendarMonth<0){calendarMonth=11;calendarYear--}if(calendarMonth>11){calendarMonth=0;calendarYear++}selectedCalendarDate=dateKey(calendarYear,calendarMonth,1);renderCalendar()}
function goToToday(){const now=new Date();calendarYear=now.getFullYear();calendarMonth=now.getMonth();selectedCalendarDate=dateKey(calendarYear,calendarMonth,now.getDate());renderCalendar()}
function openCalendarEvent(id){openDiscoverEventDirect(id)}
// Published sponsorship opportunities for the Connect page. Figures are illustrative, not verified event data.
const sponsorEvents=window.SHRI.sponsors;
function renderSponsorEvents(){const host=document.getElementById('sponsorEventShowcase');if(!host)return;const count=document.getElementById('sponsorEventCount');if(count)count.textContent=sponsorEvents.length+' sponsorship briefs';if(!sponsorEvents.length){host.textContent='No sponsorship briefs have been published.';return}host.innerHTML=sponsorEvents.map(e=>`<article class="proposal-card sponsor-event-card"><button class="sponsor-card-hit" type="button" onclick="openSponsorBrief('${e.id}')" aria-label="Open sponsorship brief for ${escapeHTML(e.title)}"><span class="sponsor-card-image" style="background-image:url('${e.image}')"><span class="sponsor-card-label">SPONSORSHIP BRIEF</span></span><span class="sponsor-card-content"><span class="proposal-pill">${escapeHTML(e.category)}</span><h3>${escapeHTML(e.title)}</h3><span class="proposal-org">${escapeHTML(e.organizer)}</span><span class="sponsor-card-summary">${escapeHTML(e.summary)}</span><span class="sponsor-card-stats"><span><b>${escapeHTML(e.participants)}</b><small>Participants</small></span><span><b>${escapeHTML(e.funding)}</b><small>Funding target</small></span></span><span class="sponsor-card-footer">Open sponsorship brief <b>↗</b></span></span></button></article>`).join('');}
function openSponsorBrief(id){const e=sponsorEvents.find(x=>x.id===id);if(!e)return;const host=document.getElementById('sponsorBriefContent');if(!host)return;host.innerHTML=`<div class="eyebrow">${escapeHTML(e.category)} · Sponsorship opportunity</div><h2 id="sponsorBriefTitle">${escapeHTML(e.title)}</h2><p class="proposal-detail-sub">Organized by ${escapeHTML(e.organizer)} · ${escapeHTML(e.date)} · ${escapeHTML(e.location)}</p>${e.sample?'<p class="sponsor-demo-note">DEMO BRIEF · All numbers, packages, event details and availability shown here are illustrative examples and must be confirmed by the organizer.</p>':''}<div class="sponsor-hero-stats"><div><strong>${escapeHTML(e.participants)}</strong><span>Participant target</span></div><div><strong>${escapeHTML(e.schools)}</strong><span>Institution reach</span></div><div><strong>${escapeHTML(e.reach)}</strong><span>Digital reach target</span></div><div><strong>${escapeHTML(e.slots)}</strong><span>Illustrative availability</span></div></div><div class="proposal-detail-section"><h3>Event overview</h3><p>${escapeHTML(e.summary)}</p></div><div class="proposal-detail-section"><h3>Who will you reach?</h3><p>${escapeHTML(e.audience)}</p></div><div class="sponsor-funding-strip"><div><span>Funding target</span><strong>${escapeHTML(e.funding)}</strong></div><div><span>Illustrative amount secured</span><strong>${escapeHTML(e.secured)}</strong></div></div><div class="proposal-detail-section"><h3>Sponsorship packages</h3><div class="sponsor-package-list">${e.packages.map(p=>`<article class="sponsor-package"><div><h4>${escapeHTML(p[0])}</h4><strong>${escapeHTML(p[1])}</strong></div><p>${escapeHTML(p[2])}</p></article>`).join('')}</div></div><div class="proposal-detail-section"><h3>Potential partner benefits</h3><ul class="sponsor-benefits">${e.benefits.map(b=>`<li>${escapeHTML(b)}</li>`).join('')}</ul></div><div class="proposal-detail-section"><h3>Organizer contact</h3><p>${escapeHTML(e.contact)}</p></div><div class="sponsor-action-row"><button type="button" class="btn" onclick="copySponsorBrief('${e.id}')">Copy brief summary</button></div><p class="local-notice">Read-only example listing. This website does not accept sponsorship enquiries or submissions.</p>`;const overlay=document.getElementById('sponsorBriefOverlay');overlay?.classList.add('show');document.body.style.overflow='hidden';overlay?.querySelector('.proposal-detail-close')?.focus();}
function closeSponsorBrief(){const overlay=document.getElementById('sponsorBriefOverlay');if(overlay)overlay.classList.remove('show');document.body.style.overflow='';}
function copySponsorBrief(id){const e=sponsorEvents.find(x=>x.id===id);if(!e)return;const summary=`${e.title}
Organizer: ${e.organizer}
Date: ${e.date}
Participants: ${e.participants}
Audience: ${e.audience}
Funding target: ${e.funding}
Packages: ${e.packages.map(p=>p[0]+' — '+p[1]).join('; ')}`;if(navigator.clipboard?.writeText){navigator.clipboard.writeText(summary).then(()=>showToast('Brief summary copied')).catch(()=>showToast('Copy unavailable in this browser'));}else showToast('Copy is not supported by this browser');}

renderSponsorEvents();
loadEvents();

navButtons.forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));
window.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDayPopup();closeSponsorBrief()}});
// The unused left-side filter drawer has been removed. Main navigation stays available.
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeCreatorDetail();});


// Aspire: browser-only creative showcase prototype
const talentSeedCards=window.SHRI.talent;
let talentActiveFilter='All';
function talentEscape(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderTalentGallery(){const host=document.getElementById('talentGallery');if(!host)return;const all=[...talentSeedCards];const shown=talentActiveFilter==='All'?all:all.filter(x=>x.category===talentActiveFilter);const count=document.getElementById('talentCount');if(count)count.textContent=shown.length+' creator profiles';if(!shown.length){host.innerHTML='<div class="talent-empty">No profiles in this category yet.</div>';return;}host.innerHTML=shown.map((p,i)=>{const link=safeCreatorUrl(p.link),img=safeCreatorUrl(p.image);const initial=talentEscape((p.name||'?').trim().slice(0,1).toUpperCase());return `<article class="talent-card talent-card-clickable" role="button" tabindex="0" aria-label="View ${talentEscape(p.name)} profile" onclick="openTalentDetail('${talentEscape(p.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTalentDetail('${talentEscape(p.id)}')}"><div class="talent-card-top">${img?`<div class="talent-card-photo"><img src="${talentEscape(img)}" alt="${talentEscape(p.name)}'s profile or work sample" loading="lazy"></div>`:`<div class="talent-avatar">${initial}</div>`}<span class="talent-card-category">${talentEscape(p.category)}</span><h3>${talentEscape(p.name)}</h3><div class="talent-card-skill">${talentEscape(p.skill)}</div></div><div class="talent-card-body"><p>${talentEscape(p.bio)}</p><div class="talent-card-meta"><span>${talentEscape(p.location||'Location not specified')}</span><span class="talent-chip">${talentEscape(p.availability)}</span></div><div class="talent-card-meta"><span>${talentEscape(p.price||'Ask for details')}</span><span class="talent-card-link">View profile ↗</span></div></div></article>`}).join('')}
renderTalentGallery();


function safeCreatorUrl(v){return /^(https?:\/\/|\/media\/[a-f0-9-]+\.jpg$)/i.test(String(v||''))?String(v):''}
function creatorContactMarkup(p){const phone=String(p.phone||'').trim(),inst=safeCreatorUrl(p.instagram),fb=safeCreatorUrl(p.facebook),link=safeCreatorUrl(p.link);let out='';if(phone){const tel=phone.replace(/[^+\d]/g,'');out+=`<a class="creator-contact-link" href="tel:${talentEscape(tel)}"><span>☎</span><span><b>Phone</b><small>${talentEscape(phone)}</small></span></a>`}if(inst)out+=`<a class="creator-contact-link" href="${talentEscape(inst)}" target="_blank" rel="noopener noreferrer"><span>◎</span><span><b>Instagram</b><small>Open profile ↗</small></span></a>`;if(fb)out+=`<a class="creator-contact-link" href="${talentEscape(fb)}" target="_blank" rel="noopener noreferrer"><span>f</span><span><b>Facebook</b><small>Open profile ↗</small></span></a>`;if(link)out+=`<a class="creator-contact-link" href="${talentEscape(link)}" target="_blank" rel="noopener noreferrer"><span>↗</span><span><b>Portfolio / website</b><small>Open link ↗</small></span></a>`;return out||'<p class="creator-contact-empty">No public contact links provided.</p>'}
function openCreatorDetail(kind,id){const modal=document.getElementById('creatorDetailBackdrop');if(!modal)return;let p;if(kind==='talent'){p=[...talentSeedCards].find(x=>String(x.id)===String(id));if(!p)return;const img=safeCreatorUrl(p.image);document.getElementById('creatorDetailEyebrow').textContent='ASPIRE · TALENT & SKILLS';document.getElementById('creatorDetailTitle').textContent=p.name||'Creator';document.getElementById('creatorDetailSubtitle').textContent=[p.skill,p.category,p.location].filter(Boolean).join(' · ');document.getElementById('creatorDetailMedia').innerHTML=img?`<img src="${talentEscape(img)}" alt="${talentEscape(p.name)}'s work">`:`<div class="creator-detail-placeholder"><span>${talentEscape((p.name||'?').slice(0,1).toUpperCase())}</span><b>${talentEscape(p.category||'Creator profile')}</b></div>`;document.getElementById('creatorDetailBio').textContent=p.bio||'Creator profile';document.getElementById('creatorDetailWork').innerHTML=`<p><b>Availability:</b> ${talentEscape(p.availability||'Ask for details')}</p><p><b>Pricing:</b> ${talentEscape(p.price||'Contact the creator to discuss')}</p>`;document.getElementById('creatorDetailContact').innerHTML=creatorContactMarkup(p);document.getElementById('creatorDetailActions').innerHTML=`<a class="creator-hire-button" href="${safeCreatorUrl(p.link)||'#'}" ${safeCreatorUrl(p.link)?'target="_blank" rel="noopener noreferrer"':'onclick="event.preventDefault();showToast(\'Use the contact links to reach this creator.\')"'}>Contact / hire this creator ↗</a>`;}else{p=[...aspireSeedPosts].find(x=>String(x.id)===String(id));if(!p)return;const img=safeCreatorUrl(p.image);document.getElementById('creatorDetailEyebrow').textContent='ASPIRE · CREATIVE GALLERY';document.getElementById('creatorDetailTitle').textContent=p.title||'Creative work';document.getElementById('creatorDetailSubtitle').textContent=`${p.category||'Creation'} · By ${p.creator||'Creator'}`;document.getElementById('creatorDetailMedia').innerHTML=img?`<img src="${talentEscape(img)}" alt="${talentEscape(p.title)}">`:`<div class="creator-detail-placeholder"><span>✦</span><b>${talentEscape(p.category||'Original work')}</b></div>`;document.getElementById('creatorDetailBio').textContent=p.description||'Original work shared with Aspire.';document.getElementById('creatorDetailWork').innerHTML=`<p><b>Creator:</b> ${talentEscape(p.creator||'Creator')}</p><p><b>Category:</b> ${talentEscape(p.category||'Creative work')}</p>`;document.getElementById('creatorDetailContact').innerHTML=creatorContactMarkup(p);document.getElementById('creatorDetailActions').innerHTML=safeCreatorUrl(p.link)?`<a class="creator-hire-button" href="${talentEscape(p.link)}" target="_blank" rel="noopener noreferrer">View creator's portfolio ↗</a>`:`<span class="creator-hire-note">Use the creator's public contact or social links to connect.</span>`;}modal.classList.add('open');document.body.classList.add('creator-detail-open');modal.querySelector('.creator-detail-close')?.focus()}
function openTalentDetail(id){openCreatorDetail('talent',id)}
function openAspireDetail(id){openCreatorDetail('aspire',id)}
function closeCreatorDetail(){const modal=document.getElementById('creatorDetailBackdrop');if(modal)modal.classList.remove('open');document.body.classList.remove('creator-detail-open')}

const aspireSeedPosts=window.SHRI.aspire;
let aspireActiveFilter='All';
function escapeAspireText(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderAspireGallery(){const host=document.getElementById('aspireGallery');if(!host)return;const all=[...aspireSeedPosts];const shown=aspireActiveFilter==='All'?all:all.filter(p=>p.category===aspireActiveFilter);const count=document.getElementById('aspireCount');if(count)count.textContent=shown.length+' creations';if(!shown.length){host.innerHTML='<div class="aspire-empty"><strong>No creations in this category yet.</strong></div>';return;}host.innerHTML=shown.map(p=>{const img=safeCreatorUrl(p.image);const safeLink=safeCreatorUrl(p.link);return `<article class="aspire-card aspire-card-clickable" role="button" tabindex="0" aria-label="View ${escapeAspireText(p.title)} by ${escapeAspireText(p.creator)}" onclick="openAspireDetail('${escapeAspireText(p.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openAspireDetail('${escapeAspireText(p.id)}')}"><div class="aspire-card-image">${img?`<img src="${escapeAspireText(img)}" alt="${escapeAspireText(p.title)}" loading="lazy" onerror="this.style.display='none';this.parentElement.classList.add('aspire-image-missing')">`:''}<span class="aspire-card-category">${escapeAspireText(p.category)}</span></div><div class="aspire-card-body"><h3>${escapeAspireText(p.title)}</h3><p>${escapeAspireText(p.description)}</p><div class="aspire-card-byline"><span>By <b>${escapeAspireText(p.creator)}</b></span><span class="aspire-card-link">View work & creator ↗</span></div></div></article>`}).join('')}
function filterAspire(category,button){aspireActiveFilter=category;document.querySelectorAll('.aspire-filter').forEach(b=>b.classList.toggle('active',b===button));renderAspireGallery()}
renderAspireGallery();
