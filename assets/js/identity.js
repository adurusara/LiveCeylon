(() => {
 const site=window.SHRI,params=new URLSearchParams(location.search);
 if(!site)return;
 document.body.style.setProperty('--calendar-color',site.calendarSettings?.[0]?.color||'#237297');
 const file=location.pathname.split('/').pop(),id=params.get('id');
 const record=file==='news-item.html'?site.news.find(x=>x.id===id):['event.html','event-detail.html'].includes(file)?site.events.find(x=>x.id===id):null;
 const edition=site.categories.find(x=>x.id===(document.body.dataset.edition||record?.cat||record?.category||params.get('c')));
 document.body.dataset.theme=edition?.id||'network';
 if(edition)document.body.style.setProperty('--sm-accent',edition.color);
 const footer=document.querySelector('footer,.footer');
 // Discover starts with the network stylesheet. Preserve category deep links.
 if(edition && (!file || file==='index.html')){
   const sheet=document.querySelector('link[href$="/css/portal.css"]');
   if(sheet)sheet.href=sheet.href.replace('/portal.css','/styles.css');
 }
 if(!edition){
   const sheet=document.querySelector('link[href$="/css/styles.css"]');
   if(sheet)sheet.href=sheet.href.replace('/styles.css','/portal.css');
 }
 if(!footer)return;
 const inPages=location.pathname.includes('/pages/'),pages=inPages?'':'pages/',home=inPages?'../index.html':'index.html';
 const base=site.footers?.find(x=>x.id==='network')||{};
 const info=site.footers?.find(x=>x.id===edition?.id)||base;
 const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el};
 const link=(title,url,external=false)=>{const a=make('a',title);a.href=url;if(external){a.target='_blank';a.rel='noopener noreferrer'}return a};
 const group=(heading,links)=>{const nav=make('nav');nav.setAttribute('aria-label',heading+' footer links');nav.append(make('h2',heading),...links);return nav};
 const mark=make('div','','site-signature'),word=make('span',edition?.title||'LiveCeylon');mark.setAttribute('aria-hidden','true');mark.append(word);
 const grid=make('div','','footer-directory'),about=make('div','','footer-about');
 about.append(link('LiveCeylon · Sri Lanka',home),make('p',info.description||edition?.desc||''));
 const browse=edition?[['Overview',''],['Events','events'],['News and Articles','news'],['Calendar','calendar'],['Organizations','organizations']].map(([name,tab])=>link(name,pages+site.categoryPath(edition.id,tab))):site.categories.map(c=>link(c.title,pages+site.categoryPath(c.id)));
 grid.append(about,group(edition?edition.title:'Categories',browse),group('LiveCeylon',[link('About us',pages+'about.html'),link('Event calendar',pages+'calendar.html'),link('News and Articles',pages+'newswire.html')]));
 grid.append(group('Explore',[link('Event catalogue',pages+'event-catalog.html'),link('Opportunities',pages+'opportunities.html'),link('Creative showcase',pages+'aspire.html')]),
   group('For organisers',[link('Organization directory',pages+'organizations.html'),link('Sponsorship briefs',pages+'sponsors.html')]));
 const profiles=[];
 for(const [key,title] of [['facebook','Facebook'],['instagram','Instagram'],['youtube','YouTube'],['linkedin','LinkedIn']]){
   const url=info[key]||base[key];if(/^https?:\/\//i.test(url||''))profiles.push(link(title,url,true));
 }
 if(profiles.length)grid.append(group('Follow us',profiles));
 else if(/^https?:$/.test(location.protocol)&&!['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
   const url=encodeURIComponent(location.href.split('#')[0]);
   grid.append(group('Share this page',[link('Facebook','https://www.facebook.com/sharer/sharer.php?u='+url,true),link('LinkedIn','https://www.linkedin.com/sharing/share-offsite/?url='+url,true)]));
 }
 footer.classList.add('full-footer');if(edition){
   if(info.image){
     mark.style.backgroundImage='linear-gradient(90deg,rgba(8,15,24,.91),rgba(8,15,24,.79)),url('+JSON.stringify(info.image)+')';
     mark.style.backgroundPosition='center';mark.style.backgroundSize='cover';
   }
   mark.removeAttribute('aria-hidden');mark.classList.add('edition-footer-banner');mark.append(grid);footer.replaceChildren(mark);
 }else{
   const surface=make('div','','network-footer-surface');
   const logo=make('img','','network-watermark lc-logo');
   logo.src=(inPages?'../':'')+'assets/images/liveceylon-logo-dark-surface.webp';
   logo.alt='';logo.width=2048;logo.height=682;logo.loading='lazy';logo.setAttribute('aria-hidden','true');
   surface.append(grid,logo);
   footer.replaceChildren(surface);
 }
})();
