(() => {
 const site=window.SHRI;
 const fallback=document.getElementById('heroFallback');
 if(!site?.events?.length && fallback)fallback.replaceWith(fallback.content);
 if(!site)return;
 const inPages=location.pathname.includes('/pages/'), pages=inPages?'':'pages/', root=inPages?'../':'';
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
 const link=(name,href)=>{const a=el('a','',name);a.href=href;return a};
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Colombo'});
 const upcoming=site.events.filter(e=>(e.endDate||e.date)>=today).sort((a,b)=>a.date.localeCompare(b.date));
 const ordered=shriUpcomingFirst(site.events);
 const featured=[...ordered.filter(e=>e.featured),...ordered.filter(e=>!e.featured)];
 const date=e=>!e.date?'Date TBA':new Date(e.date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});
 const eventURL=e=>pages+'event-detail.html?id='+encodeURIComponent(e.id);
 const photo=e=>e.image||site.art(e.category);
 const selector=document.querySelector('#catalogRange'),range=new URLSearchParams(location.search).get('range');
 if(selector&&range&&[...selector.options].some(o=>o.value===range)){selector.value=range;applyCatalogFilters()}
 const header=document.querySelector('.site-header,.edition-header');
 const original=header?.querySelector('[data-page="events"],.edition-switch');
 if(original){
   const button=el('button','lm-menu-trigger',original.matches('a')?'Browse editions ▾':'Events ▾');
   button.type='button';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','lm-event-menu');
   original.replaceWith(button);
   const panel=el('nav','lm-menu');panel.id='lm-event-menu';panel.hidden=true;panel.setAttribute('aria-label','Explore events');
   function column(title,links){const box=el('div','lm-menu-column');box.append(el('strong','',title),...links);return box}
   const routes=[['All events','event-catalog.html'],['This week','event-catalog.html?range=week'],['This month','event-catalog.html?range=month'],['Event calendar','calendar.html']];
   const sections=site.categories.map(c=>link(c.title,pages+site.categoryPath(c.id)));
   sections.push(link('All categories',pages+'categories.html'));
   panel.append(column('Discover',routes.map(([n,u])=>link(n,pages+u))),column('Editions',sections));
   if(featured.length)panel.append(column('Event spotlight',featured.slice(0,3).map(e=>{
     const a=link('',eventURL(e)),img=el('img');img.loading='lazy';img.src=photo(e);img.alt='';const copy=el('span','',e.title);
     copy.append(el('small','',[date(e),e.location,...eventAudienceLabels(e)].filter(Boolean).join(' · ')));a.className='lm-menu-event';a.append(img,copy);return a;
   })));
   header.append(panel);
   const open=on=>{panel.hidden=!on;button.setAttribute('aria-expanded',String(on))};
   let pinned=false;
   const close=()=>{pinned=false;open(false)};
   button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')open(true)});
   button.onclick=()=>{if(pinned)close();else{pinned=true;open(true)}};
   header.addEventListener('pointerleave',()=>{if(!pinned&&!panel.contains(document.activeElement))close()});
   document.addEventListener('pointerdown',e=>{if(!panel.contains(e.target)&&!button.contains(e.target))close()});
   document.addEventListener('focusin',e=>{if(!panel.contains(e.target)&&e.target!==button)close()});
   button.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();open(true);panel.querySelector('a').focus()}};
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){close();button.focus()}});
   button.addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey&&!panel.hidden){e.preventDefault();panel.querySelector('a').focus()}});
 }
 const image=fallback||document.querySelector('.discover-hero-photo');
 if(!image||!featured.length)return;
 const posters=featured.map(e=>({
   src:photo(e), href:eventURL(e), title:e.title, category:e.category,
   topic:eventCategoryNames(e)||e.type||'Event',
   meta:[date(e),e.location,...eventAudienceLabels(e)].filter(Boolean).join(' · ')
 }));
 // When there is only one listing, let its gallery fill the side positions.
 if(featured.length===1){
   const [cover,...gallery]=eventPosters(featured[0]);
   posters[0].src=cover.src;
   for(const item of gallery)posters.push({...item,href:posters[0].href,meta:featured[0].title});
 }
 image.replaceWith(posterStage(posters,{label:'Event posters',autoplay:true}));
})();
