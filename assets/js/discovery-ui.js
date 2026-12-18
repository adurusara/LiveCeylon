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
 const featured=[...ordered.filter(e=>e.featured),...ordered.filter(e=>!e.featured)].slice(0,5);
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
   const sections=site.categories.map(c=>link(c.title,pages+c.id+'.html'));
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
 const stage=el('section','lm-deck');stage.setAttribute('aria-label','Featured event posters');
 const poster=link('','#'),controls=el('div','lm-deck-controls'),label=el('span'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const buttons=(name,action)=>{const b=el('button','',name);b.type='button';b.onclick=action;controls.append(b);return b};
 let index=0,timer,paused=reduced.matches,hover=false;
 function render(){
   const e=featured[index],img=el('img'),copy=el('span','lm-deck-caption');
   img.fetchPriority='high';
   img.onerror=()=>{img.onerror=null;img.src=site.art(e.category)};
   img.src=photo(e);img.alt='';copy.append(el('small','',[date(e),e.location,...eventAudienceLabels(e)].filter(Boolean).join(' · ')),el('strong','',e.title));
   poster.href=eventURL(e);poster.replaceChildren(img,copy);label.textContent=(index+1)+' / '+featured.length;
 }
 function move(by){index=(index+by+featured.length)%featured.length;render();schedule()}
 function schedule(){clearTimeout(timer);if(featured.length>1&&!paused&&!hover&&!document.hidden&&!stage.contains(document.activeElement))timer=setTimeout(()=>move(1),6500)}
 poster.className='lm-deck-poster';stage.append(poster);
 if(featured.length>1){
   const prev=buttons('←',()=>move(-1));prev.setAttribute('aria-label','Previous event');controls.append(label);
   const next=buttons('→',()=>move(1));next.setAttribute('aria-label','Next event');
   const toggle=buttons(paused?'Play':'Pause',()=>{paused=!paused;toggle.textContent=paused?'Play':'Pause';schedule()});
   reduced.addEventListener('change',()=>{paused=reduced.matches;toggle.textContent=paused?'Play':'Pause';schedule()});
   stage.append(controls);stage.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=true;schedule()}};stage.onpointerleave=()=>{hover=false;schedule()};
   stage.onfocusin=()=>clearTimeout(timer);stage.onfocusout=()=>setTimeout(schedule,0);
   document.addEventListener('visibilitychange',schedule);
 }
 image.replaceWith(stage);render();schedule();
})();
