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
  function enlarge(item) {
    large.alt=item.title;
    large.src=item.src;
    dialog.showModal();
  }
  hero.append(posterStage(media,{label:'Event images',onOpen:enlarge}),intro);
  const formatDate = value => !value ? 'Date to be announced' : new Date(value+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const range = event.endDate && event.endDate !== event.date
    ? formatDate(event.date)+' – '+formatDate(event.endDate) : formatDate(event.date);
  const facts = node('dl');
  function fact(label,value,detail) {
    if (!value && !detail) return;
    const pair = node('div'), description = node('dd',value);
    if (detail) description.append(typeof detail==='string' ? node('span',detail) : detail);
    pair.append(node('dt',label),description);
    facts.append(pair);
  }
  fact('When',range,event.time);
  fact('Where',event.location,web(event.mapUrl) ? link('Get directions ↗',event.mapUrl) : null);
  fact('Who',eventAudienceLabels(event).join(' · '),event.eligibility);
  intro.append(facts);
  const action = !archived && web(event.registrationUrl)
    ? link('Register now ↗',event.registrationUrl) : link('Event details ↓','#overview');
  action.className='lc-cta';
  intro.append(action);
  const jump = node('nav');
  jump.className='profile-nav';
  jump.setAttribute('aria-label','On this page');
  host.append(hero, jump);
  const details = node('div');
  details.className = 'event-columns';
  host.append(details);
  function section(id, title, parent=details) {
    const box = node('section');
    box.id = id;
    box.className = 'profile-section';
    box.append(node('h2', title));
    jump.append(link(title, '#'+id));
    parent.append(box);
    return box;
  }
  const overview = section('overview', 'Overview');
  overview.firstChild.textContent = 'About the event';
  if (event.description) overview.append(node('p',event.description));
  if (event.status) overview.append(node('small','Source: '+event.status));
  if (!event.description && !event.status && !web(event.link)) overview.append(node('p',event.type || event.title));
  if (web(event.link)) overview.append(link('Organizer’s event page ↗',event.link));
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
  // The cover may also be a captioned gallery item. Preserve it here.
  const photos = eventPosters(event,{galleryOnly:true});
  if (photos.length) {
    const box = section('gallery','Gallery',host);
    box.firstChild.textContent='Event gallery';
    const caption = node('p');
    caption.className = 'photo-description';
    caption.setAttribute('aria-live','polite');
    const stage = posterStage(photos,{label:'Event gallery',onOpen:enlarge,
      onChange(item) { caption.textContent = item.title === event.title ? '' : item.title; }
    });
    stage.classList.add('photo-loop');
    stage.dataset.size = Math.min(photos.length,5);
    box.append(stage,caption);
  }
  if (event.contact) {
    const contact = section('contact','Contact',host);
    contact.append(node('p',event.contact));
  }
  jump.hidden = jump.childElementCount < 2;
})();
