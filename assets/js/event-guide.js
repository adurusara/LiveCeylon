(() => {
  const site = window.SHRI;
  const host = document.getElementById('app');
  const id = new URLSearchParams(location.search).get('id');
  const event = site.events.find(row => row.id === id);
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
  const hero = node('header');
  hero.className = 'profile-hero';
  const intro = node('div');
  const today = new Date().toLocaleDateString('sv-SE', {timeZone:'Asia/Colombo'});
  intro.append(node('small', [!event.date ? 'Upcoming event' : (event.endDate || event.date) < today ? 'Event archive' : 'Event listing', event.type].filter(Boolean).join(' · ')), node('h1', event.title));
  const categoryNav = node('nav');
  categoryNav.setAttribute('aria-label','Event categories');
  for (const c of categories) categoryNav.append(link(c.title, encodeURIComponent(c.id)+'.html?tab=events'));
  intro.append(categoryNav);
  hero.append(intro);
  const web = value => /^https?:\/\/[^\s]+$/i.test(value || '');
  const media=eventPosters(event);
  const dialog=node('dialog');
  dialog.className='lc-viewer';
  dialog.setAttribute('aria-label','Full event image');
  const close=node('button','Close ×'), large=node('img');
  dialog.append(close,large);
  document.body.append(dialog);
  close.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  large.onerror=()=>{large.onerror=null;large.src=site.art(event.category)};
  hero.append(posterStage(media,{label:'Event images',onOpen(item){
    large.alt=item.title;large.src=item.src;dialog.showModal();
  }}));
  const when=event.date?new Date(event.date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'Date to be announced';
  intro.append(node('p',[when,event.time,event.location].filter(Boolean).join(' · ')));
  const labels=eventAudienceLabels(event);
  if(labels.length)intro.append(node('p',labels.join(' · ')));
  const action=(!event.date||(event.endDate||event.date)>=today)&&web(event.registrationUrl)
    ?link('Register ↗',event.registrationUrl):link('Event details ↓','#overview');
  action.className='lc-cta';intro.append(action);
  const jump = node('nav');
  jump.className='profile-nav';
  jump.setAttribute('aria-label','On this page');
  host.append(hero, jump);
  function section(id, title) {
    const box = node('section');
    box.id = id;
    box.className = 'profile-section';
    box.append(node('h2', title));
    jump.append(link(title, '#'+id));
    host.append(box);
    return box;
  }
  const overview = section('overview', 'Overview');
  if (event.description) overview.append(node('p',event.description));
  const formatDate = value => !value ? 'To be announced' : new Date(value+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const facts = node('dl');
  for (const [label,value] of [['Date',event.endDate && event.endDate !== event.date ? formatDate(event.date)+' – '+formatDate(event.endDate) : formatDate(event.date)],['Time',event.time],['Venue',event.location],['Organizer',event.organizer],['Listing source',event.status],['Audience',eventAudienceLabels(event).join(' · ')],['Who can attend',event.eligibility],['Contact',event.contact]]) {
    if (!value) continue;
    const pair = node('div');
    pair.append(node('dt',label),node('dd',value));
    facts.append(pair);
  }
  overview.append(facts);
  if (web(event.link)) overview.append(link('Organizer’s event page ↗',event.link));
  if ((!event.date || (event.endDate || event.date) >= today) && web(event.registrationUrl)) overview.append(link('Register with the organizer ↗',event.registrationUrl));
  function lines(text) { return (text || '').split(/\r?\n/).map(s=>s.trim()).filter(Boolean) }
  for (const [field,title] of [['programme','Programme'],['lineup','Performers & speakers'],['admission','Tickets & admission'],['entryNotes','Before you go'],['directions','Getting there'],['documents','Documents'],['editions','Previous editions'],['results','Results'],['sponsorship','Sponsorship']]) {
    const entries = lines(event[field]);
    const hasMap = field==='directions' && web(event.mapUrl);
    if (!entries.length && !hasMap) continue;
    const heading = event.id === 'explore-26' ? ({programme:'Completed lectures',lineup:'Lecture panel'})[field] : null;
    const box = section(field,heading || title);
    for (const entry of entries) {
      const [label,...rest] = entry.split('|');
      const detail = rest.join('|').trim();
      const row = node('p');
      if (['documents','editions'].includes(field) && web(detail)) row.append(link(label.trim()+' ↗',detail));
      else if (detail) row.append(node('strong',label.trim()),document.createTextNode(' · '+detail));
      else row.textContent=entry;
      box.append(row);
    }
    if (hasMap) box.append(link('Open venue map ↗',event.mapUrl));
  }
  if (event.gallery?.length) {
    const box = section('gallery','Gallery');
    const grid = node('div');grid.className='profile-gallery';
    for (const item of event.gallery) {
      const figure = node('figure'), img = node('img');
      const url=typeof item==='string' ? item : item?.image || item?.url;
      if(!web(url) && !/^\/assets\/images\/[\w-]+\.(jpg|webp)$/.test(url) && !/^\/media\/[a-f0-9-]+\.jpg$/.test(url || '')) continue;
      img.src=url;img.loading='lazy';img.alt=item.caption || event.title+' photograph';
      const full = link('',url);full.append(img);figure.append(full);
      if(item.caption) figure.append(node('figcaption',item.caption));
      grid.append(figure);
    }
    box.append(grid);
  }
  jump.hidden = jump.childElementCount < 2;
})();
