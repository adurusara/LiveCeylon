/* LiveCeylon — categories, newswire, category hubs, organization directory.
   Runs after app.js and data.js. Everything is read-only and works from file://. */
(function(){
'use strict';
const S=window.SHRI,esc=escapeHTML,qs=new URLSearchParams(location.search);
const inPages=/\/pages\//.test(location.pathname);
const P=f=>(inPages?'':'pages/')+f;
const $=s=>document.querySelector(s);
const catOf=id=>S.categories.find(c=>c.id===id);
const fmt=(d,o)=>!d?"Date TBA":new Date(d+'T12:00:00').toLocaleDateString('en-GB',o||{day:'numeric',month:'short',year:'numeric'});
const chip=c=>`<span class="sm-chip" style="--c:${c.color}">${c.glyph} ${esc(c.title)}</span>`;
const generic=/\/category\.html$/.test(location.pathname);
const edition=document.body.dataset.edition||(generic&&catOf(qs.get('c'))?qs.get('c'):'');
if(edition)document.body.dataset.edition=edition;
const editionURL=(id,tab)=>P(S.categoryPath(id,tab));
const categoryImage=(id,scene=false)=>catOf(id)?.image||(['science','technology','media','arts','community','entertainment'].includes(id)?(inPages?'../':'')+'assets/images/'+(scene?'scene-':'')+id+'.webp':S.art(id));
const RANGES=[['','All dates'],['today','Today'],['week','This week'],['nextweek','Next week'],['month','This month'],['nextmonth','Next month']];

/* ---------- shared building blocks ---------- */
function stripNav(){
  const h=document.querySelector('.site-header');if(!h||$('.sm-catstrip'))return;
  const cur=/category\.html/.test(location.pathname)?qs.get('c'):'';
  const n=document.createElement('nav');n.className='sm-catstrip';n.setAttribute('aria-label','Browse by category');
  n.innerHTML='<span class="sm-catstrip-label">Browse</span>'+S.categories.map(c=>`<a href="${editionURL(c.id)}" style="--c:${c.color}"${cur===c.id?' class="on" aria-current="page"':''}><i>${c.glyph}</i>${esc(c.title)}</a>`).join('');
  h.insertAdjacentElement('afterend',n);
}
function counts(id){return{ev:S.events.filter(e=>S.eventCategories(e).some(category=>category.id===id)).length,news:S.news.filter(n=>n.cat===id).length,org:S.orgs.filter(o=>o.cat===id).length}}
function tiles(){return S.categories.map(c=>{const n=counts(c.id);return `<a class="sm-tile" style="--c:${c.color}" href="${editionURL(c.id)}"><img class="edition-tile-photo" src="${categoryImage(c.id)}" alt="" loading="lazy"><span class="sm-tile-kicker">${esc(c.kicker)}</span><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p><span class="sm-tile-count">${n.ev} events · ${n.news} updates · ${n.org} organizations</span><span class="sm-tile-go">Open ${esc(c.title)} ↗</span></a>`}).join('')}
function evCard(e){
 const c=catOf(e.category);
 return `<article class="catalog-event-card" data-ev="${esc(e.id)}" style="--c:${c.color}">${eventPoster(e)}</article>`;
}
function newsCard(n){const c=catOf(n.cat);return `<a class="sm-news-card" style="--c:${c.color}" href="${P('news-item.html')}?id=${encodeURIComponent(n.id)}"><img class="home-news-photo" src="${esc(articlePhoto(n))}" alt="" loading="lazy"><span class="sm-news-top">${chip(c)}<time>${fmt(n.date)}</time></span><h3>${esc(n.title)}</h3><p>${esc(n.summary)}</p><span class="sm-news-more">Read update →</span></a>`}
function orgCard(o){const c=catOf(o.cat);return `<article class="org-card sm-org" style="--c:${c.color}">${chip(c)}${o.image?`<img class="article-photo" src="${esc(o.image)}" alt="">`:''}<div class="org-name">${esc(o.name)}</div>${o.verified?'<small class="org-verified">Verified organization</small>':''}<div class="org-type">${esc(o.type)}${o.sample?' · Sample listing':''}</div><p class="sm-org-desc">${esc(o.desc)}</p>${[o.location,o.phone].filter(Boolean).map(v=>`<p>${esc(v)}</p>`).join('')}${o.link?`<a href="${esc(o.link)}" target="_blank" rel="noopener">Organization website ↗</a>`:''}<div class="org-stats"><div><strong>${o.events}</strong><span>Events</span></div><div><strong>${o.partners}</strong><span>Partners</span></div></div></article>`}
function pager(key,total,page,go){window['smGo_'+key]=go;return shriPagerHTML(total,page,'smGo_'+key)}
const newsSorted=list=>list.slice().sort((a,b)=>b.date.localeCompare(a.date));
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-ev]');if(b){ev.preventDefault();openCalendarEvent(b.dataset.ev)}});

/* ---------- Discover ---------- */
function discover(){
  const t=$('#smCategoryTiles');if(t)t.innerHTML=tiles();
  const n=$('#smNewsPreview');if(n)n.innerHTML=newsSorted(S.news).slice(0,4).map(newsCard).join('') || '<p>No articles have been published.</p>';
  const st=$('.discover-stats');
  if(st){const up=S.events.filter(e=>!e.date||(e.endDate||e.date)>=shriToday()).length;st.innerHTML=`<div class="stat"><strong>${S.categories.length}</strong><span>Categories</span></div><div class="stat"><strong>${S.events.length}</strong><span>Listed events (${up} upcoming)</span></div><div class="stat"><strong>${S.news.length}</strong><span>News and Articles</span></div><div class="stat"><strong>${S.orgs.length}</strong><span>Organizations</span></div>`}
}

/* ---------- Categories index ---------- */
function categoriesPage(){const h=$('#smCategoriesGrid');if(h)h.innerHTML=tiles()}

/* ---------- Category hub ---------- */
function articlePhoto(n){
  if(n.image)return n.image;
  return categoryImage(n.cat,true);
}
function storyTile(n,feature=false){
  const url=P('news-item.html')+'?id='+encodeURIComponent(n.id);
  return `<a class="story-tile${feature?' feature-story':''}" href="${url}"><img src="${esc(articlePhoto(n))}" alt="" loading="lazy"><div><small>${fmt(n.date)}</small><strong>${esc(n.title)}</strong>${feature?`<p>${esc(n.summary)}</p>`:''}</div></a>`;
}
function storyShelf(title,items,link='',feature=false){
  if(!items.length)return '';
  const controls=items.length>1?'<button type="button" data-step="-1" aria-label="Previous item">←</button><button type="button" data-step="1" aria-label="Next item">→</button>':'';
  return `<section data-layout-key="${title.toLowerCase().replace(/[^a-z0-9]+/g,'-')}" class="story-shelf${feature?' feature-shelf':''}" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2>${link}<div class="shelf-controls">${controls}</div></header><div class="story-track">${items.join('')}</div></section>`;
}
function wireShelves(host){
  host.querySelectorAll('.story-shelf').forEach(shelf=>{
    const track=shelf.querySelector('.story-track'),buttons=shelf.querySelectorAll('[data-step]');
    if(!buttons.length)return;
    const maximum=()=>Math.max(0,track.scrollWidth-track.clientWidth);
    const sync=()=>{
      buttons[0].disabled=track.scrollLeft<2;
      buttons[1].disabled=track.scrollLeft>=maximum()-2;
    };
    let destination=0;
    const move=step=>{
      const start=track.firstElementChild.offsetLeft;
      const positions=[...new Set([...track.children].map(el=>Math.min(el.offsetLeft-start,maximum())))];
      const at=step>0?Math.max(track.scrollLeft,destination):Math.min(track.scrollLeft,destination);
      destination=(step>0?positions.find(x=>x>at+2):positions.reverse().find(x=>x<at-2))??(step>0?maximum():0);
      track.scrollTo({left:destination,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    };
    buttons.forEach(b=>b.onclick=()=>move(Number(b.dataset.step)));
    track.addEventListener('scroll',sync,{passive:true});
    track.addEventListener('scrollend',()=>{destination=track.scrollLeft;sync()});
    track.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      const next=e.key==='ArrowRight'?e.target.nextElementSibling:e.target.previousElementSibling;
      if(next&&next.parentElement===track){e.preventDefault();next.focus()}
    });
    if('ResizeObserver' in window)new ResizeObserver(sync).observe(track);
    requestAnimationFrame(sync);
  });
}
function categoryPage(){
  const host=$('#smCategoryPage');if(!host)return;
  const id=edition||qs.get('c'),c=catOf(id);
  if(c&&generic&&['science','technology','media','arts','community','entertainment'].includes(id)){const target=editionURL(id,qs.get('tab'));location.replace(target+(qs.get('edit')==='1'?(target.includes('?')?'&':'?')+'edit=1':''));return}
  if(!c){host.innerHTML='<div class="sm-empty"><h2>Choose a category</h2><div class="sm-tiles">'+tiles()+'</div></div>';return}
  const tabs=['overview','events','news','calendar','organizations'];
  const tab=tabs.includes(qs.get('tab'))?qs.get('tab'):'overview';
  document.title=c.title+' · LiveCeylon';
  const evs=shriUpcomingFirst(S.events.filter(e=>S.eventCategories(e).some(category=>category.id===id)),id),news=newsSorted(S.news.filter(n=>n.cat===id)),orgs=S.orgs.filter(o=>o.cat===id);
  host.style.setProperty('--c',c.color);
  const name=document.querySelector('.edition-name');if(name){name.textContent=c.title;name.href=editionURL(id)}
  const title={overview:c.title,events:'Events',news:'News and Articles',calendar:'Calendar',organizations:'Organizations'}[tab];
  document.title=(tab==='overview'?'':title+' · ')+c.title+' · LiveCeylon';
  const navigation=`<nav class="edition-nav" aria-label="${esc(c.title)} sections">${tabs.map(t=>`<a href="${editionURL(id,t==='overview'?'':t)}" ${t===tab?'aria-current="page"':''}>${t==='news'?'News and Articles':t[0].toUpperCase()+t.slice(1)}</a>`).join('')}<a href="${P('opportunities.html')}?c=${id}">Opportunities ↗</a></nav>`;
  const leadEvent=evs.find(e=>e.featured)||evs[0];
  const leadArticle=news.find(n=>n.featured)||news[0];
  const photographicLead=leadEvent?`<button class="edition-feature" type="button" data-ev="${esc(leadEvent.id)}"><small>${!leadEvent.date||(leadEvent.endDate||leadEvent.date)>=shriToday()?'Upcoming event':'Event archive'} · ${fmt(leadEvent.date)}</small><strong>${esc(leadEvent.title)}</strong><span>${esc(leadEvent.location)} ↗</span></button>`:'';
  const hero=`<div class="edition-hero"><div class="edition-art" aria-hidden="true"><img src="${esc(categoryImage(id,true))}" style="object-position:50% ${Number(c.position??50)}%" alt=""></div><div class="edition-intro"><small>${esc(c.kicker)}</small><h1>${esc(c.title)}</h1><p>${esc(c.desc)}</p><a href="${editionURL(id,'events')}">Explore events <span>→</span></a></div>${photographicLead}</div>`;
  host.innerHTML=navigation+(tab==='overview'?hero:`<div class="edition-section-title"><h1>${esc(title)}</h1></div>`)+'<div id="smTabBody"></div>';
  const body=$('#smTabBody');
  if(tab==='overview'){
    const stories=leadArticle?[leadArticle,...news.filter(n=>n!==leadArticle)]:[];
    const feature=storyShelf('Featured articles',stories.map(n=>storyTile(n,true)),'',true);
    const latest=storyShelf('Latest news',news.map(n=>storyTile(n)),`<a href="${editionURL(id,'news')}">All news →</a>`);
    const programme=storyShelf('Event programme',evs.map(e=>`<button class="story-tile" type="button" data-ev="${esc(e.id)}"><img src="${esc(e.image||categoryImage(id,true))}" loading="lazy" alt=""><div><small>${fmt(e.date)}</small><strong>${esc(e.title)}</strong></div></button>`),`<a href="${editionURL(id,'calendar')}">Calendar →</a>`);
    body.innerHTML=feature+latest+programme || '<p class="sm-empty">No events or articles have been published in this category.</p>';
    wireShelves(body);
  }else if(tab==='events'){
    let page=1,range='';
    const draw=()=>{const b=shriRangeBounds(range);const list=b?evs.filter(e=>(e.endDate||e.date)>=b[0]&&e.date<=b[1]):evs;const pages=Math.max(1,Math.ceil(list.length/SHRI_PAGE_SIZE));if(page>pages)page=pages;const slice=list.slice((page-1)*SHRI_PAGE_SIZE,page*SHRI_PAGE_SIZE);
      body.innerHTML=`<div class="sm-filter-row"><label>Date range<select id="smRange">${RANGES.map(r=>`<option value="${r[0]}"${r[0]===range?' selected':''}>${r[1]}</option>`).join('')}</select></label><span>${list.length} event${list.length===1?'':'s'}</span></div>${slice.length?`<div class="catalog-grid">${slice.map(evCard).join('')}</div>`:'<div class="sm-empty"><strong>No events in this range.</strong><span>Try another date range.</span></div>'}<nav class="sm-pager">${pager('cev',list.length,page,n=>{page=n;draw()})}</nav>`;
      $('#smRange').onchange=e=>{range=e.target.value;page=1;draw()}};
    draw();
  }else if(tab==='news'){
    let page=1;
    const draw=()=>{const slice=news.slice((page-1)*SHRI_PAGE_SIZE,page*SHRI_PAGE_SIZE);body.innerHTML=`${pressPage(slice)}<nav class="sm-pager">${pager('cnews',news.length,page,n=>{page=n;draw()})}</nav>`};draw();
  }else if(tab==='organizations'){
    let page=1;
    const draw=()=>{const slice=orgs.slice((page-1)*SHRI_PAGE_SIZE,page*SHRI_PAGE_SIZE);body.innerHTML=`<div class="org-grid">${slice.map(orgCard).join('') || '<p>No organizations listed.</p>'}</div><nav class="sm-pager">${pager('corg',orgs.length,page,n=>{page=n;draw()})}</nav>`};draw();
  }else{
    miniCalendar(body,c,evs.filter(e=>e.date));
  }
}

/* Category calendar: month grid + selected-date listing */
function miniCalendar(host,c,evs){
  const t=shriToday(),first=evs.find(e=>(e.endDate||e.date)>=t)||evs[0],base=first?new Date(first.date+'T12:00:00'):new Date();
  let y=base.getFullYear(),m=base.getMonth(),sel=first?first.date:t;
  const key=(yy,mm,d)=>yy+'-'+String(mm+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  const draw=()=>{
    const start=(new Date(y,m,1).getDay()-S.calendarWeek().offset+7)%7,days=new Date(y,m+1,0).getDate();
    let cells=S.calendarWeek().days.map(d=>`<div class="sm-cal-wd">${d}</div>`).join('');
    for(let i=0;i<start;i++)cells+='<div class="sm-cal-blank"></div>';
    for(let d=1;d<=days;d++){const k=key(y,m,d),daily=evs.filter(e=>window.SHRI.inDateRange(e,k)),n=daily.length;cells+=`<button type="button" class="sm-cal-day${n?' has':''}${k===sel?' sel':''}${k===t?' today':''}" data-k="${k}" aria-label="${k}${n?', '+n+' event'+(n>1?'s':''):''}"><span>${d}</span>${n?`<i>${n}</i>`:''}${daily.map(eventLine).join('')}</button>`}
    const day=evs.filter(e=>window.SHRI.inDateRange(e,sel)),monthList=evs.filter(e=>window.SHRI.inDateRange(e,key(y,m,1),key(y,m,days)));
    host.innerHTML=`<div class="sm-cal"><div class="sm-cal-panel"><div class="sm-cal-bar"><h2>${new Date(y,m,1).toLocaleDateString('en-US',{month:'long',year:'numeric'})}</h2><div><button type="button" id="smPrev" aria-label="Previous month">←</button><button type="button" id="smNow">Today</button><button type="button" id="smNext" aria-label="Next month">→</button></div></div><div class="sm-cal-grid">${cells}</div><p class="sm-note">Numbers show events in ${esc(c.title)} on that date. Select a date to open its listing.</p></div><aside class="sm-cal-panel sm-cal-day-panel"><h3>${fmt(sel,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</h3>${day.length?day.map(e=>`<article class="sm-agenda"><div class="agenda-type">${esc(e.type)}</div><h4>${esc(e.title)}</h4>${eventLine(e)}<p>${esc(e.time)} · ${esc(e.location)}</p><button type="button" class="catalog-view" data-ev="${esc(e.id)}">Open event ↗</button></article>`).join(''):'<div class="agenda-empty">No events on this date.</div>'}<h4 class="sm-month-h">This month in ${esc(c.title)}</h4>${monthList.length?'<ul class="sm-month-list">'+monthList.map(e=>`<li><button type="button" data-k="${e.date}">${fmt(e.date,{day:'numeric',month:'short'})}</button> ${esc(e.title)}</li>`).join('')+'</ul>':'<p class="sm-note">Nothing listed this month.</p>'}</aside></div>`;
    host.querySelectorAll('[data-k]').forEach(button=>button.onclick=()=>{
      sel=button.dataset.k;draw();
      const opener=host.querySelector('.sm-cal-day[data-k="'+sel+'"]');
      const entries=evs.filter(e=>window.SHRI.inDateRange(e,sel));
      const dialog=document.createElement('dialog');dialog.className='edition-day';dialog.setAttribute('aria-labelledby','edition-day-title');
      dialog.innerHTML=`<div class="edition-day-head"><div><small>${esc(c.title)} calendar</small><h2 id="edition-day-title">${fmt(sel,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</h2></div><button type="button" autofocus>Close</button></div>`+
        (entries.length?entries.map(e=>`<article><h3>${esc(e.title)}</h3>${eventLine(e)}<small>${esc(eventCategoryNames(e))}</small><p>${esc([e.time,e.location].filter(Boolean).join(' · '))}</p><p>${esc(e.description)}</p><a href="event-detail.html?id=${encodeURIComponent(e.id)}">View event details →</a></article>`).join(''):'<p>No events listed for this date.</p>');
      document.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();
      dialog.onclose=()=>{dialog.remove();opener?.focus({preventScroll:true})};dialog.showModal();
    });
    $('#smPrev').onclick=()=>{m--;if(m<0){m=11;y--}draw()};
    $('#smNext').onclick=()=>{m++;if(m>11){m=0;y++}draw()};
    $('#smNow').onclick=()=>{const n=new Date();y=n.getFullYear();m=n.getMonth();sel=t;draw()};
  };
  draw();
}

/* ---------- Newswire ---------- */
function headline(n){
  return `<a class="edition-story press-headline" href="${P('news-item.html')}?id=${encodeURIComponent(n.id)}"><img class="headline-thumb" src="${esc(articlePhoto(n))}" alt="" loading="lazy"><span><time>${fmt(n.date)}</time><strong>${esc(n.title)}</strong></span></a>`;
}
function pressPage(rows){
  if(!rows.length)return '<p class="sm-empty">No articles to display.</p>';
  const lead=rows.find(n=>n.featured)||rows[0],others=rows.filter(n=>n!==lead);
  const section=catOf(lead.cat),url=n=>P('news-item.html')+'?id='+encodeURIComponent(n.id);
  const photo=articlePhoto;
  const top=`<a class="edition-lead-story press-lead" href="${url(lead)}"><img src="${esc(photo(lead))}" alt=""><div><small>${esc(section.title)} · ${fmt(lead.date)}</small><h2>${esc(lead.title)}</h2><p>${esc(lead.summary)}</p></div></a>`;
  const rail=others.length?`<aside class="press-rail"><h2>Headlines</h2>${others.slice(0,3).map(headline).join('')}</aside>`:'';
  const more=others.slice(3);
  return `<div class="press-front${rail?'':' press-single'}">${top}${rail}</div>`+
    (more.length?`<section class="press-more"><h2>More stories</h2><div>${more.map(n=>`<a class="sm-news-card press-brief" href="${url(n)}"><img src="${esc(photo(n))}" alt="" loading="lazy"><small>${esc(catOf(n.cat).title)} · ${fmt(n.date)}</small><h3>${esc(n.title)}</h3></a>`).join('')}</div></section>`:'');
}
function newswirePage(){
  const host=$('#smNewswire');if(!host)return;
  let cat=S.categories.some(c=>c.id===qs.get('c'))?qs.get('c'):'all',q='',span='all',page=1;
  const draw=()=>{
    const cut=span==='all'?'':(()=>{const d=new Date();d.setDate(d.getDate()-Number(span));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})();
    const list=newsSorted(S.news).filter(n=>(cat==='all'||n.cat===cat)&&(!cut||n.date>=cut)&&(!q||(n.title+' '+n.summary+' '+n.details+' '+catOf(n.cat).title).toLowerCase().includes(q.trim().toLowerCase())));
    const pages=Math.max(1,Math.ceil(list.length/SHRI_PAGE_SIZE));if(page>pages)page=pages;
    const slice=list.slice((page-1)*SHRI_PAGE_SIZE,page*SHRI_PAGE_SIZE);
    host.innerHTML=`<div class="sm-chiprow"><button type="button" class="${cat==='all'?'on':''}" data-c="all">All categories</button>${S.categories.map(c=>`<button type="button" class="${cat===c.id?'on':''}" style="--c:${c.color}" data-c="${c.id}">${c.glyph} ${esc(c.title)}</button>`).join('')}</div><div class="sm-filter-row"><label class="sm-search"><span>⌕</span><input id="smNewsQ" type="search" placeholder="Search news and articles…" value="${esc(q)}"></label><label>Published<select id="smNewsSpan"><option value="all"${span==='all'?' selected':''}>Any time</option><option value="7"${span==='7'?' selected':''}>Last 7 days</option><option value="30"${span==='30'?' selected':''}>Last 30 days</option></select></label><span>${list.length} update${list.length===1?'':'s'}</span></div>${slice.length?pressPage(slice):'<div class="sm-empty"><strong>No updates match.</strong><span>Try another category or search.</span></div>'}<nav class="sm-pager">${pager('news',list.length,page,n=>{page=n;draw()})}</nav>`;
    host.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{cat=b.dataset.c;page=1;draw()});
    const qi=$('#smNewsQ');qi.oninput=e=>{q=e.target.value;page=1;const pos=e.target.selectionStart;draw();const n=$('#smNewsQ');n.focus();n.setSelectionRange(pos,pos)};
    $('#smNewsSpan').onchange=e=>{span=e.target.value;page=1;draw()};
  };
  draw();
}
function newsItemPage(){
  const host=$('#smNewsItem');if(!host)return;
  const n=S.news.find(x=>x.id===qs.get('id'));
  if(!n){host.innerHTML='<div class="sm-empty"><h2>Update not found</h2><a class="sm-back" href="newswire.html">← Back to News and Articles</a></div>';return}
  const c=catOf(n.cat),ev=n.event&&S.events.find(e=>e.id===n.event);
  document.title=n.title+' · LiveCeylon';
  const more=newsSorted(S.news.filter(x=>x.cat===n.cat&&x.id!==n.id)).slice(0,3);
  host.style.setProperty('--c',c.color);
  host.innerHTML=`<a class="sm-back" href="${editionURL(c.id,'news')}">← ${esc(c.title)} · News and Articles</a>
    <article class="sm-article press-article"><div class="article-cover"><img src="${esc(articlePhoto(n))}" alt=""><div class="press-title"><small>${esc(c.title)} · ${fmt(n.date)}</small><h1>${esc(n.title)}</h1><p class="sm-lead">${esc(n.summary)}</p></div></div>
    <div class="press-reading"><div><div class="press-prose">${n.details.split(/\n+/).filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join('')}</div>${n.sample?'<small>Sample article</small>':''}</div>
    <aside class="press-rail">${more.length?`<h2>More from ${esc(c.title)}</h2>${more.map(headline).join('')}`:''}${ev?`<h2>Related event</h2>${evCard(ev)}`:''}</aside></div></article>`;

}

/* ---------- Organization directory ---------- */
function orgDirectory(){
  const host=$('#smOrgDirectory');if(!host)return;
  let cat=S.categories.some(c=>c.id===qs.get('c'))?qs.get('c'):'all',page=1;
  const draw=()=>{const list=S.orgs.filter(o=>cat==='all'||o.cat===cat),slice=list.slice((page-1)*SHRI_PAGE_SIZE,page*SHRI_PAGE_SIZE);
    host.innerHTML=`<div class="sm-chiprow"><button type="button" class="${cat==='all'?'on':''}" data-c="all">All categories</button>${S.categories.map(c=>`<button type="button" class="${cat===c.id?'on':''}" style="--c:${c.color}" data-c="${c.id}">${c.glyph} ${esc(c.title)}</button>`).join('')}</div><div class="sm-filter-row"><span>${list.length} organization${list.length===1?'':'s'}</span></div><div class="org-grid">${slice.map(orgCard).join('') || '<p>No organizations listed.</p>'}</div><nav class="sm-pager">${pager('org',list.length,page,n=>{page=n;draw()})}</nav>`;
    host.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{cat=b.dataset.c;page=1;draw()})};
  draw();
}

/* ---------- Competitions filter ---------- */
function competitionFilter(){
  const bar=$('#smCompFilter');if(!bar)return;
  const grid=$('.competition-catalog-grid');
  grid.innerHTML=S.competitions.map(x=>`<article class="competition-catalog-card" data-cat="${esc(x.cat)}"><button class="competition-catalog-image" type="button" data-competition="${esc(x.id)}"><img src="${esc(x.image||categoryImage(x.cat))}" alt=""><span class="competition-image-overlay"></span><span class="competition-image-tag">${esc(x.category)}</span><span class="competition-image-copy"><strong>${esc(x.title)}</strong><small>${esc(x.shortIntro)}</small><b>View details ↗</b></span></button></article>`).join('');
  grid.onclick=ev=>{const b=ev.target.closest('[data-competition]');if(!b)return;const x=S.competitions.find(row=>row.id===b.dataset.competition);if(x)showCompetitionInfo(x.title,x.description,x)};
  let cat=S.categories.some(c=>c.id===qs.get('c'))?qs.get('c'):'all';
  const draw=()=>{bar.innerHTML=`<button type="button" class="${cat==='all'?'on':''}" data-c="all">All categories</button>`+S.categories.map(c=>`<button type="button" class="${cat===c.id?'on':''}" style="--c:${c.color}" data-c="${c.id}">${c.glyph} ${esc(c.title)}</button>`).join('');
    let n=0;document.querySelectorAll('.competition-catalog-card').forEach(card=>{const show=cat==='all'||card.dataset.cat===cat;card.hidden=!show;if(show)n++});
    const e=$('#smCompEmpty');if(e)e.hidden=n>0;
    bar.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{cat=b.dataset.c;draw()})};
  draw();
}

/* ---------- Calendar legend ---------- */
function calendarLegend(){const l=$('#smCalLegend');if(l)l.innerHTML=S.categories.map(c=>`<a href="${editionURL(c.id,'calendar')}" style="--c:${c.color}">${chip(c)}</a>`).join('')}

const pageId=(location.pathname.split('/').pop()||'index.html').split('.')[0];
const copy=S.pages.find(row=>row.id===pageId);
if(copy)document.querySelectorAll('[data-copy]').forEach(el=>{el.textContent=copy[el.dataset.copy]??el.textContent});
stripNav();discover();categoriesPage();categoryPage();newswirePage();newsItemPage();orgDirectory();competitionFilter();calendarLegend();

// Introduce each overview section once, when it first enters the viewport.
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('section-arrived');
      reveal.unobserve(entry.target);
    }
  }, {threshold: 0});
  document.querySelectorAll('.edition-feed,.edition-programme,#smCategoryTiles,#smCategoriesGrid,#smNewsPreview').forEach(section => reveal.observe(section));
}
})();
