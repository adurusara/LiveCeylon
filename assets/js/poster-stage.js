function eventPosters(event, {galleryOnly=false,fallback=true}={}){
  const site=window.SHRI;
  const categories=site.eventCategories(event);
  const web = value => /^https?:\/\/[^\s]+$/i.test(value || '');
  const category=categories[0];
  const media=[];
  const seen=new Set();
  function addPoster(src,title,topic){
    if(!src||seen.has(src))return;
    seen.add(src);
    media.push({src,title,topic,category:event.category,meta:'View full image ↗'});
  }
  if(!galleryOnly&&event.image&&!event.image.startsWith('data:'))addPoster(event.image,event.title,category?.title||'Event');
  for(const item of event.gallery||[]){
    const url=typeof item==='string'?item:item?.image||item?.url;
    if(web(url)||/^\/assets\/images\/[\w-]+\.(jpg|webp)$/.test(url)||/^\/media\/[a-f0-9-]+\.jpg$/.test(url||''))
      addPoster(url,item.caption||event.title,'Gallery');
  }
  if(fallback&&!galleryOnly&&!media.length)addPoster(category?.image||site.art(event.category),event.title,category?.title||'Event');
  return media;
}

// Keep only the centre poster and its nearest neighbours in the DOM.
function posterStage(items, {label, autoplay=false, onChange, onOpen}) {
  const make=(tag,cls,text)=>{
    const el=document.createElement(tag);
    el.className=cls;
    if(text)el.textContent=text;
    return el;
  };
  const root=make('section','lc-stage'), track=make('div','lc-track');
  root.setAttribute('aria-label',label);
  root.setAttribute('aria-roledescription','carousel');
  root.append(track);
  const count=items.length, cards=new Map(), controls=make('div','lc-controls');
  const counter=make('span','lc-count');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let current=0, timer, paused=!autoplay||reduced.matches, hover=false, touch, suppress=false;
  const wrap=n=>(n+count)%count;
  function cardFor(i){
    const item=items[i], card=make(item.href?'a':'button','lc-card');
    if(item.href)card.href=item.href;
    else card.type='button';
    const img=make('img','lc-image');
    img.alt='';img.decoding='async';
    img.fetchPriority=i===current?'high':'low';
    img.onerror=()=>{img.onerror=null;img.src=window.SHRI.art(item.category)};
    img.src=item.src;
    const caption=make('span','lc-caption');
    caption.append(make('span','lc-topic',item.topic),make('strong','lc-title',item.title),make('span','lc-meta',item.meta));
    card.append(img,caption);
    card.onclick=e=>{
      if(suppress){e.preventDefault();return}
      if(i!==current){e.preventDefault();show(i);return}
      if(onOpen)onOpen(item);
    };
    track.append(card);
    cards.set(i,card);
    return card;
  }
  function schedule(){
    clearTimeout(timer);
    if(count>1&&!paused&&!hover&&!document.hidden&&!root.contains(document.activeElement))
      timer=setTimeout(()=>show(current+1),6500);
  }
  function show(index){
    current=wrap(index);
    const visible=new Set();
    for(const offset of [0,1,-1,2,-2]){
      const i=wrap(current+offset);
      if(visible.has(i))continue;
      visible.add(i);
      const card=cards.get(i)||cardFor(i);
      card.dataset.slot=offset;
      card.tabIndex=offset?-1:0;
      card.setAttribute('aria-label',(offset?'Show ':onOpen?'Enlarge ':'Open ')+items[i].title+' · '+items[i].meta);
    }
    for(const [i,card] of cards)if(!visible.has(i)){card.remove();cards.delete(i)}
    onChange?.(items[current]);
    counter.textContent=String(current+1).padStart(2,'0')+' / '+String(count).padStart(2,'0');
    schedule();
  }
  function button(text,name,action){
    const b=make('button','lc-action',text);
    b.type='button';b.setAttribute('aria-label',name);b.onclick=action;
    controls.append(b);return b;
  }
  if(count>1){
    button('←','Previous poster',()=>show(current-1));
    controls.append(counter);
    button('→','Next poster',()=>show(current+1));
    if(autoplay){
      const toggle=button('','Toggle slideshow',()=>{paused=!paused;sync()});
      function sync(){
        toggle.textContent=paused?'Play':'Pause';
        toggle.setAttribute('aria-label',toggle.textContent+' slideshow');
        schedule();
      }
      sync();
      reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
      document.addEventListener('visibilitychange',schedule);
      root.onpointerenter=e=>{hover=e.pointerType==='mouse';schedule()};
      root.onpointerleave=()=>{hover=false;schedule()};
      root.onfocusin=()=>clearTimeout(timer);
      root.onfocusout=()=>setTimeout(schedule,0);
    }
    root.append(controls);
    root.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1));
      if(track.contains(e.target))cards.get(current).focus({preventScroll:true});
    };
    track.onpointerdown=e=>{touch=[e.clientX,e.clientY];suppress=false;clearTimeout(timer)};
    track.onpointercancel=()=>{touch=null;schedule()};
    track.onpointerup=e=>{
      if(!touch)return;
      const dx=e.clientX-touch[0],dy=e.clientY-touch[1];touch=null;
      if(Math.abs(dx)>Math.max(35,Math.abs(dy))){
        suppress=true;setTimeout(()=>suppress=false,350);show(current+(dx<0?1:-1));
      }else schedule();
    };
    track.ondragstart=()=>false;
  }
  root.classList.toggle('lc-single',count===1);
  show(0);
  return root;
}
