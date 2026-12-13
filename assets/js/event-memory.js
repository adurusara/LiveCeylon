'use strict';
(()=>{
 const id=new URLSearchParams(location.search).get('id');const host=document.getElementById('app');if(!id||!host||!window.SHRI.events.some(event=>event.id===id))return;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const shortDate=value=>{if(!value)return'';const d=new Date(value);return Number.isNaN(+d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
 fetch('/api/public/memory-batches?eventId='+encodeURIComponent(id),{cache:'no-store'}).then(r=>r.json()).then(({batches=[]})=>{
  if(!batches.length)return;
  const notes=batches.flatMap(b=>(b.comments||[]).map(c=>({...c,batchTitle:b.title,code:b.code})));
  const section=document.createElement('section');section.className='event-memory-section';
  section.innerHTML=`<div class="event-memory-heading"><div><span>LiveCeylon · MEMORY EDITION</span><h2>Keep a piece of this event.</h2><p>Have a printed memory from this event? Scan its QR code to save the digital image, or open a memory wall to leave a note.</p></div></div><div class="event-memory-batches">${batches.map(b=>`<article class="event-memory-card"><img src="${esc(b.image)}" alt="${esc(b.title)}"><div><strong>${esc(b.title)}</strong><a href="../memory.html?code=${encodeURIComponent(b.code)}">Open memory wall ↗</a></div></article>`).join('')}</div><div class="event-memory-wall-head"><div><span>NOTES LEFT BY GUESTS</span><h3>Little memories, left here.</h3><p>${notes.length?notes.length+' approved '+(notes.length===1?'note':'notes')+' from people who were part of this event.':'The memory wall is waiting for its first note.'}</p></div></div><div class="event-memory-note-grid">${notes.length?notes.map(n=>`<article class="event-memory-note${n.featured?' is-featured':''}"><span class="event-note-mark">${n.featured?'✦':'“'}</span><p>${esc(n.message)}</p><div><strong>${esc(n.name)}</strong><small>${esc(n.batchTitle)}${shortDate(n.createdAt)?' · '+esc(shortDate(n.createdAt)):''}</small></div></article>`).join(''):'<div class="event-memory-empty">Be the first to add a memory. Scan a print QR code to leave your note.</div>'}</div>`;
  const footer=host.querySelector('.footer');footer?host.insertBefore(section,footer):host.append(section);
 }).catch(()=>{});
})();
