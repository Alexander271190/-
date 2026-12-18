function initSliderEvents(){
  const ts = document.getElementById('topSlider'); if(!ts) return;
  ts.addEventListener('mouseenter', stopSlider);
  ts.addEventListener('mouseleave', startSlider);
  let startX = 0;
  ts.addEventListener('touchstart', e => { startX = e.touches[0].clientX; stopSlider(); }, { passive: true });
  ts.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX;
    if(Math.abs(dx) > 40){ dx < 0 ? goToSlide(sliderIndex+1, true) : goToSlide(sliderIndex-1, true); }
    else startSlider();
  }, { passive: true });
}

document.addEventListener('DOMContentLoaded', async () => {
  await initAuth();
  try { await loadBootstrap(state.user ? 'admin' : 'public'); } catch (e) { console.error('bootstrap', e); }
  renderSite();
  initSliderEvents();

  document.addEventListener('keydown', e => {
    if(e.ctrlKey && e.shiftKey && (e.key==='A'||e.key==='a'||e.key==='Ф'||e.key==='ф')){ e.preventDefault(); openAdmin(); }
  });

  // SPA-роутинг: назад/вперёд браузера и клики по внутренним ссылкам
  window.addEventListener('popstate', () => renderRoute());
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-link]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href && href.startsWith('/')) { e.preventDefault(); navigate(href); }
  });
  renderRoute();
});
