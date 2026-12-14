/* LiveCeylon — motion layer ported from One Stop (no dependencies). */
(()=>{
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(hover: hover) and (pointer: fine)').matches;
const all=(s,r=document)=>[...r.querySelectorAll(s)];
const body=document.body;

/* scroll progress, hero parallax */
const prog=document.createElement('div');prog.className='fx-progress';body.appendChild(prog);
let busy=false;
function onScroll(){if(busy)return;busy=true;requestAnimationFrame(()=>{busy=false;
 const y=scrollY,max=document.documentElement.scrollHeight-innerHeight;
 prog.style.transform='scaleX('+(max>0?Math.min(1,y/max):0)+')';
 if(reduce)return;
 const hero=document.querySelector('.edition-hero');
 if(hero&&y<hero.offsetHeight+120){
  const img=hero.querySelector('.edition-art img'),intro=hero.querySelector('.edition-intro');
  if(img)img.style.transform='translate3d(0,'+Math.min(y*.18,hero.offsetHeight*.06)+'px,0)';
  if(intro){intro.style.transform='translate3d(0,'+(y*-.05)+'px,0)';intro.style.opacity=Math.max(.15,1-y/(hero.offsetHeight*1.1))}
 }
})}
addEventListener('scroll',onScroll,{passive:true});

/* cursor glow (mouse only) */
if(fine&&!reduce){
 const glow=document.createElement('div');glow.className='fx-glow';body.appendChild(glow);
 document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;glow.style.opacity=1;glow.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)'},{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>glow.style.opacity=0);
}

/* reveal on scroll */
const rio=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');rio.unobserve(en.target)}}),{threshold:.08,rootMargin:'0px 0px -4% 0px'});
const REVEAL='.sm-tile,.sm-news-card,.catalog-event-card,.competition-catalog-card,.org-card,.edition-story,.edition-event,.edition-feature,.stat,.sm-sec-head';

/* counters */
function count(el,to,suffix){if(reduce){el.textContent=to.toLocaleString('en')+suffix;return}
 const t0=performance.now(),d=1400;(function step(n){const p=Math.min(1,(n-t0)/d),v=1-Math.pow(1-p,4);el.textContent=Math.round(to*v).toLocaleString('en')+suffix;if(p<1)requestAnimationFrame(step)})(t0)}
const cio=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){const el=en.target;count(el,Number(el.dataset.fxCount),el.dataset.fxSuffix||'');cio.unobserve(el)}}),{threshold:.5});

/* headline words: wrap text nodes, keep <br>/<span> structure */
function wrapWords(el){let i=0;
 (function walk(n){[...n.childNodes].forEach(c=>{
  if(c.nodeType===3){const parts=c.textContent.split(/(\s+)/);if(!c.textContent.trim())return;
   const f=document.createDocumentFragment();
   parts.forEach(p=>{if(!p)return;if(/^\s+$/.test(p)){f.appendChild(document.createTextNode(' '));return}
    const w=document.createElement('span'),s=document.createElement('span');w.className='fx-w';s.style.setProperty('--i',i++);s.textContent=p;w.appendChild(s);f.appendChild(w)});
   c.replaceWith(f)}
  else if(c.nodeType===1&&c.tagName!=='BR')walk(c)})})(el)}

/* particles: one mode per category, tinted with the category colour */
const MODE={science:'net',technology:'speed',media:'ember',arts:'bokeh',community:'float',entertainment:'bokeh'};
function rgb(v,fb){v=(v||'').trim();if(!/^#/.test(v))v=fb;v=v.replace('#','');if(v.length===3)v=v.replace(/./g,m=>m+m);const n=parseInt(v,16);return[(n>>16)&255,(n>>8)&255,n&255]}
function particles(cv,mode,col,col2){
 const ctx=cv.getContext('2d'),hero=cv.parentElement,R=Math.random,rgba=(c,a)=>'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')';
 let W=0,H=0,P=[],m={x:-999,y:-999},vis=true;
 function mk(init){const o={x:R()*W,y:R()*H,r:1+R()*1.8,a:.3+R()*.5};
  if(mode==='net'){o.vx=(R()-.5)*.35;o.vy=(R()-.5)*.35}
  else if(mode==='speed'){o.vx=-(4+R()*9);o.vy=-o.vx*.42*-1;o.len=40+R()*120;o.a=.14+R()*.35;if(!init){o.x=W+R()*200;o.y=R()*H}}
  else if(mode==='ember'){o.vx=(R()-.5)*.4;o.vy=-(.3+R()*.9);o.ph=R()*6;if(!init)o.y=H+10}
  else if(mode==='bokeh'){o.r=18+R()*60;o.vx=(R()-.5)*.25;o.vy=(R()-.5)*.2;o.a=.06+R()*.12;o.c=R()<.5?col:col2}
  else{o.r=6+R()*26;o.vx=(R()-.5)*.2;o.vy=-(.15+R()*.5);o.a=.12+R()*.25;if(!init)o.y=H+40}
  return o}
 function size(){const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);
  const n=mode==='bokeh'?12:mode==='speed'?30:mode==='float'?22:mode==='ember'?55:Math.min(70,W*H/9000);P=Array.from({length:Math.round(n)},()=>mk(true))}
 new ResizeObserver(size).observe(cv);size();
 hero.addEventListener('pointermove',ev=>{const r=cv.getBoundingClientRect();m.x=ev.clientX-r.left;m.y=ev.clientY-r.top});
 hero.addEventListener('pointerleave',()=>{m.x=m.y=-999});
 new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(cv);
 function draw(t){
  if(!cv.isConnected)return;
  if(vis){ctx.clearRect(0,0,W,H);
   for(const p of P){
    if(!reduce){p.x+=p.vx;p.y+=p.vy;if(mode==='ember')p.x+=Math.sin(t/900+p.ph)*.35}
    if(mode==='speed'){if(p.x<-p.len){p.x=W+R()*200;p.y=R()*H}ctx.strokeStyle=rgba(col,p.a);ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+p.len*.92,p.y-p.len*.38);ctx.stroke();continue}
    if(p.x<-80)p.x=W+80;if(p.x>W+80)p.x=-80;if(p.y<-80)p.y=H+80;if(p.y>H+80)p.y=-80;
    if(mode==='net'){ctx.fillStyle=rgba(col,p.a);ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill()}
    else if(mode==='ember'){const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*5);g.addColorStop(0,rgba(col,p.a));g.addColorStop(1,rgba(col,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,p.r*5,0,7);ctx.fill()}
    else if(mode==='bokeh'){const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);g.addColorStop(0,rgba(p.c,p.a*1.4));g.addColorStop(1,rgba(p.c,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill()}
    else{ctx.strokeStyle=rgba(col,p.a*1.6);ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.stroke()}
   }
   if(mode==='net'){for(let i=0;i<P.length;i++){const a=P[i];for(let j=i+1;j<P.length;j++){const b=P[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<130){ctx.strokeStyle=rgba(col,.2*(1-d/130));ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}}
    const dm=Math.hypot(a.x-m.x,a.y-m.y);if(dm<170){ctx.strokeStyle=rgba(col2,.4*(1-dm/170));ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(m.x,m.y);ctx.stroke();if(!reduce){a.x+=(a.x-m.x)*.002;a.y+=(a.y-m.y)*.002}}}}
  }
  if(!reduce)requestAnimationFrame(draw)}
 requestAnimationFrame(draw)}


/* One Stop background effects: aurora light, film grain, and the moving banner */
function aurora(host,strong){
 const a=document.createElement('div');a.className='fx-aurora'+(strong?' strong':'');a.setAttribute('aria-hidden','true');host.appendChild(a);
 const g=document.createElement('div');g.className='fx-grain';g.setAttribute('aria-hidden','true');host.appendChild(g)}
const inPages=location.pathname.includes('/pages/');
const link=f=>(inPages?'':'pages/')+f;
function banner(after){
 const S=window.SHRI;if(!S||!S.categories||!after||after.nextElementSibling?.classList.contains('fx-marquee'))return;
 const items=[];
 const id=body.dataset.edition,cat=S.categories.find(c=>c.id===id);
 const channels={science:'Field notes',technology:'Technology briefing',media:'From the newsroom',arts:'Arts programme',community:'Community noticeboard',entertainment:'On stage'};
 if(!cat)S.categories.forEach(c=>items.push({t:c.title,g:c.glyph,c:c.color,h:link(c.id+'.html')}));
 const news=[...S.news].filter(n=>!cat||n.cat===id).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4).map(n=>({t:n.title,g:'•',h:link('news-item.html')+'?id='+encodeURIComponent(n.id)}));
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Colombo'});
 const events=S.events.filter(e=>(!cat||S.eventCategories(e).some(category=>category.id===id))&&(!e.date||(e.endDate||e.date)>=today)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4).map(e=>({t:e.title,g:!e.date?'Date TBA':new Date(e.date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}),h:(inPages?'':'pages/')+'event-detail.html?id='+encodeURIComponent(e.id)}));
 items.push(...(['arts','community','entertainment'].includes(id)?events.concat(news):news.concat(events)));
 if(!items.length)return;
 const mk=()=>{const f=document.createDocumentFragment();items.forEach((it,i)=>{const a=document.createElement('a');a.href=it.h;a.className=i%3===0?'solid':'';const g=document.createElement('i');g.textContent=it.g;g.style.color=it.c||'';const t=document.createElement('span');t.textContent=it.t;a.append(g,t);f.appendChild(a)});return f};
 const bar=document.createElement('div');bar.className='fx-marquee';bar.setAttribute('aria-label',channels[id]||'Across LiveCeylon');const label=document.createElement('b');label.className='ticker-label';label.textContent=channels[id]||'Across LiveCeylon';bar.append(label);
 const track=document.createElement('div');track.className='fx-track';
 for(let i=0;i<4;i++)track.appendChild(mk());
 [...track.children].forEach((el,i)=>{if(i>=items.length)el.setAttribute('aria-hidden','true');if(i>=items.length)el.tabIndex=-1});
 const lane=document.createElement('div');lane.className='ticker-lane';lane.append(track);bar.append(lane);after.insertAdjacentElement('afterend',bar)}

/* scan after each render (pages build their content in JS) */
let scanning=false;
function scan(){scanning=false;
 const hero=document.querySelector('.edition-hero:not([data-fx])');
 if(hero){hero.dataset.fx=1;
  const h1=hero.querySelector('h1');if(h1&&!reduce)wrapWords(h1);
  const customScene=["science","technology","media","arts","community","entertainment"].includes(body.dataset.edition);
  if(!customScene)aurora(hero,false);banner(hero);
  if(!customScene&&!reduce){const ed=body.dataset.edition,cs=getComputedStyle(body);
   const cv=document.createElement('canvas');cv.className='fx-particles';cv.setAttribute('aria-hidden','true');hero.appendChild(cv);
   particles(cv,MODE[ed]||'net',rgb(cs.getPropertyValue('--fx-a'),'#4a8cae'),rgb(cs.getPropertyValue('--fx-b'),'#688ba0'));
   const cue=document.createElement('span');cue.className='fx-cue';cue.setAttribute('aria-hidden','true');hero.appendChild(cue)}}
 const brand=document.querySelector('.discover-brand-copy h1:not([data-fx])');
 if(brand){brand.dataset.fx=1;const bh=brand.closest('.discover-brand-hero');if(bh){banner(bh)}}
 if(!reduce){let i=0;all(REVEAL).filter(el=>!el.dataset.fxr).forEach(el=>{el.dataset.fxr=1;el.classList.add('fx-reveal');el.style.setProperty('--d',(i++%4)*70+'ms');rio.observe(el)})}
 all('.stat strong:not([data-fx-count])').forEach(el=>{const m=el.textContent.trim().match(/^(\d[\d,]*)(\+?)$/);if(!m)return;el.dataset.fxCount=m[1].replace(/,/g,'');el.dataset.fxSuffix=m[2];if(!reduce){el.textContent='0'+m[2]}cio.observe(el)});
 onScroll()}
new MutationObserver(()=>{if(!scanning){scanning=true;requestAnimationFrame(scan)}}).observe(document.documentElement,{childList:true,subtree:true});
addEventListener('DOMContentLoaded',()=>requestAnimationFrame(scan));
})();
