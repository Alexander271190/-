async function renderPageView(slug){
  showStaticView();
  const box = $('#staticPageView');
  box.innerHTML = '<div class="container" style="padding:30px 0;">Загрузка…</div>';
  try {
    const p = await api.request('/pages/public/' + encodeURIComponent(slug));
    document.title = p.seo_title || p.title;
    const md = document.querySelector('meta[name="description"]');
    if (md) md.content = p.seo_description || '';
    box.innerHTML = `<div class="container"><article class="static-article">
      <h1>${esc(p.title)}</h1>
      <div class="static-content">${p.content || ''}</div>
    </article></div>`;
    window.scrollTo({ top: 0 });
  } catch {
    document.title = 'Страница не найдена | ТехТекстиль';
    box.innerHTML = `<div class="container" style="padding:40px 0;text-align:center;"><h2>Страница не найдена</h2></div>`;
  }
}
