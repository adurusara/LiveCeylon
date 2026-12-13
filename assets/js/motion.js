// Pointer feedback is delegated so filtered and paginated cards work as well.
(() => {
  const allowed = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const cards = '.sm-tile, .sm-news-card, .catalog-event-card, .competition-catalog-card';
  let active = null;
  let frame = 0;
  let x = 0;
  let y = 0;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!active) return;
    active.classList.remove('pointer-lit');
    for (const key of ['--tilt-x','--tilt-y','--spot-x','--spot-y']) active.style.removeProperty(key);
    active = null;
  }
  function paint() {
    frame = 0;
    const rect = active.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, (y - rect.top) / rect.height));
    active.style.setProperty('--spot-x', u * 100 + '%');
    active.style.setProperty('--spot-y', v * 100 + '%');
    active.style.setProperty('--tilt-x', (0.5 - v) * 3 + 'deg');
    active.style.setProperty('--tilt-y', (u - 0.5) * 4 + 'deg');
    active.classList.add('pointer-lit');
  }
  document.addEventListener('pointermove', event => {
    if (!allowed.matches || event.pointerType !== 'mouse') return;
    const card = event.target.closest(cards);
    if (card !== active) { clear(); active = card; }
    if (!active) return;
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = requestAnimationFrame(paint);
  }, {passive:true});
  document.addEventListener('pointerout', event => {
    if (active && !active.contains(event.relatedTarget)) clear();
  });
  window.addEventListener('blur', clear);
  allowed.addEventListener('change', clear);
})();
