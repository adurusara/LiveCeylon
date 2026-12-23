(() => {
  const site = window.SHRI;
  const host = document.getElementById('app');
  const id = new URLSearchParams(location.search).get('id');
  let viewer;
  function render(event) {
  const memory=host.querySelector('.event-memory-section');
  viewer?.remove();
  function node(tag, text) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    return element;
  }
  function link(text, href) {
    const a = node('a', text);
    a.href = href;
    return a;
  }
  const catalogue = link('← Event catalog', 'event-catalog.html');
  host.replaceChildren(catalogue);
  if (!event) {
    host.append(node('h1', 'Event unavailable'), node('p', 'This listing may have been withdrawn. Browse the event catalog for published events.'));
    return;
  }
  document.title = event.title + ' · LiveCeylon';
  document.querySelector('meta[name="description"]').content = event.description || event.title;
  const categories = site.eventCategories(event);
  document.body.classList.add('event-page');
  if (categories.length) {
    catalogue.textContent = '← Back to ' + categories[0].title;
    catalogue.href = encodeURIComponent(categories[0].id) + '.html?tab=events';
  }
  const hero = node('div');
  hero.className = 'profile-hero';
  const intro = node('div');
  const today = new Date().toLocaleDateString('sv-SE', {timeZone:'Asia/Colombo'});
  const archived = (event.endDate || event.date || today) < today;
  const categoryNav = node('nav');
  categoryNav.setAttribute('aria-label','Event categories');
  for (const c of categories) categoryNav.append(link(c.title, encodeURIComponent(c.id)+'.html?tab=events'));
  if (archived) categoryNav.append(node('small','Event archive'));
  intro.append(categoryNav, node('h1',event.title));
  if (event.type) intro.append(node('h2', event.type));
  if (event.organizer) intro.append(node('p','Organised by ' + event.organizer));
  const schema = globalThis.LCEventBlocks;
  const web = schema.isWeb;
  const media=event.hideHeroImages ? [] : eventPosters(event,{fallback:false});
  const dialog=node('dialog');
  viewer=dialog;
  dialog.className='lc-viewer';
  dialog.setAttribute('aria-label','Full event image');
  const close=node('button','Close ×'), large=node('img');
  dialog.append(close,large);
  document.body.append(dialog);
  close.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  large.onerror=()=>{large.onerror=null;large.src=site.art(event.category)};
  function enlarge(item) {
    large.alt=item.title;
    large.src=item.src;
    dialog.showModal();
  }
  if(media.length)hero.append(posterStage(media,{label:'Event images',onOpen:enlarge}));
  else hero.classList.add('no-event-media');
  hero.append(intro);
  const formatDate = value => !value ? 'Date to be announced' : new Date(value+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const range = event.dateNote || (event.endDate && event.endDate !== event.date
    ? formatDate(event.date)+' – '+formatDate(event.endDate) : event.date ? formatDate(event.date) : '');
  const facts = node('dl');
  function fact(label,value,detail) {
    if (!value && !detail) return;
    const pair = node('div'), description = node('dd',value);
    if (detail) description.append(typeof detail==='string' ? node('span',detail) : detail);
    pair.append(node('dt',label),description);
    facts.append(pair);
  }
  if(!event.hideEventDate)fact(event.dateLabel||'When',range,event.time);
  if(!event.hideEventVenue)fact(event.venueLabel||'Where',event.location,web(event.mapUrl) ? link('Get directions ↗',event.mapUrl) : null);
  if(!event.hideEventAudience)fact(event.audienceLabel||'Who',eventAudienceLabels(event).join(' · '),event.eligibility);
  if(facts.childElementCount)intro.append(facts);
  if (!event.hideRegistration && !archived && web(event.registrationUrl)) {
    const action=link(event.registrationLabel || 'Register now ↗',event.registrationUrl);
    action.className='lc-cta';intro.append(action);
  }
  const jump = node('nav');
  jump.className='profile-nav';
  jump.setAttribute('aria-label','On this page');
  host.append(hero, jump);
  const details = node('div');
  details.className = 'event-columns';
  host.append(details);
  function section(block, id) {
    const box = node('section');
    box.id = id;
    box.dataset.eventBlock = block.id;
    box.dataset.layoutKey = 'event-block-'+block.id;
    box.className = 'profile-section event-content-block block-'+block.type+(block.width==='full'?' block-full':'');
    if(block.title && block.type!=='divider'){
      box.append(node('h2',block.title));
      jump.append(link(block.title,'#'+id));
    }
    details.append(box);
    return box;
  }
  function lines(text) { return (text || '').split(/\r?\n/).map(s=>s.trim()).filter(Boolean) }
  // Plain text with optional **bold** and bullet lines, never arbitrary HTML.
  function rich(box,text) {
    if(!text)return;
    for(const line of text.split(/\r?\n/)){
      if(!line.trim())continue;
      const p=node('p');
      for(const [i,part] of line.split(/(\*\*[^*]+\*\*)/).entries()) {
        if(i%2)p.append(node('strong',part.slice(2,-2)));
        else p.append(document.createTextNode(part));
      }
      box.append(p);
    }
  }
  function gallery(box,photos) {
    if(!photos.length)return;
    box.classList.add('event-gallery-block');
    const caption=node('p');
    caption.className='photo-description';caption.setAttribute('aria-live','polite');
    const stage=posterStage(photos,{label:box.querySelector('h2')?.textContent||'Event gallery',onOpen:enlarge,
      onChange(item){caption.textContent=item.title===event.title?'':item.title;}});
    stage.classList.add('photo-loop');stage.dataset.size=Math.min(photos.length,5);
    box.append(stage,caption);
  }
  function itemPhoto(src,title){return {src,title:title||event.title,topic:'Gallery',category:event.category,meta:'View full image ↗'}}
  function legacyBlock(block) {
    const field=block.source;
    if(!schema.legacyHas(event,field))return;
    const id=schema.legacy.find(x=>x[2]===field)[0];
    const box=section(block,id);
    if(field==='description'){
      if(event.description)rich(box,event.description);
      if(event.status)box.append(node('small','Source: '+event.status));
      if(web(event.link))box.append(link('Organizer’s event page ↗',event.link));
    }else if(field==='gallery'){
      gallery(box,eventPosters(event,{galleryOnly:true}));
    }else if(field==='contact'){
      rich(box,event.contact);
    }else{
      for(const entry of lines(event[field])){
        const [label,...rest]=entry.split('|'),detail=rest.join('|').trim();
        const row=node('p');
        if(['documents','editions'].includes(field)&&web(detail))row.append(link(label.trim()+' ↗',detail));
        else if(detail)row.append(node('strong',label.trim()),document.createTextNode(' · '+detail));
        else row.textContent=entry;
        box.append(row);
      }
      if(field==='directions'&&web(event.mapUrl))box.append(link('Open venue map ↗',event.mapUrl));
    }
  }
  function customBlock(block){
    const {type,title,text,url}=block,items=block.items||[];
    if(type!=='divider'&&type!=='heading'&&!text&&!url&&!items.some(i=>i.label||i.value))return;
    if(type==='heading'&&!title)return;
    const box=section(block,'event-block-'+block.id);
    if(type==='divider'){box.append(node('hr'));return}
    if(type==='heading')return;
    rich(box,text);
    if(type==='image'&&schema.isImage(url)){
      const img=node('img');img.src=url;img.alt=title||event.title;img.loading='lazy';
      const button=node('button');button.type='button';button.className='event-image-button';
      button.setAttribute('aria-label','Enlarge '+img.alt);button.append(img);
      button.onclick=()=>enlarge(itemPhoto(url,img.alt));box.append(button);
    }else if(type==='gallery'){
      gallery(box,items.filter(i=>schema.isImage(i.value)).map(i=>itemPhoto(i.value,i.label)));
    }else if(type==='documents'){
      const list=node('ul');
      for(const i of items)if(web(i.value)){const li=node('li');li.append(link(i.label||'Open document',i.value));list.append(li)}
      box.append(list);
    }else if(type==='faq'){
      for(const i of items){if(!i.label&&!i.value)continue;const d=node('details');d.append(node('summary',i.label||'Question'),node('p',i.value));box.append(d)}
    }else if(type==='table'){
      const table=node('table');
      for(const i of items){const tr=node('tr'),th=node('th',i.label);th.scope='row';tr.append(th,node('td',i.value));table.append(tr)}box.append(table);
    }else if(schema.rows.includes(type)){
      const list=node('dl');
      for(const i of items){const pair=node('div');pair.append(node('dt',i.label),node('dd',i.value));list.append(pair)}box.append(list);
    }
    if(type!=='image'&&schema.urls.includes(type)&&web(url)){
      const a=link(type==='button'?(title||'Open link'):type==='video'?'Watch video ↗':'Open map ↗',url);
      if(type==='button')a.className='lc-cta';box.append(a);
    }
  }
  for(const block of schema.blocks(event)){
    if(block.hidden)continue;
    if(block.type==='field')legacyBlock(block);else customBlock(block);
  }
  jump.hidden=jump.childElementCount<2;
  if(!details.childElementCount)details.hidden=true;
  if(memory)host.append(memory);
  }
  window.LCRenderEvent=render;
  render(site.events.find(row => row.id === id));
})();
