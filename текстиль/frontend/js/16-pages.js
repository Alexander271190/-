async function renderPageView(slug){
  showStaticView();
  const box = $('#staticPageView');
  box.innerHTML = '<div class="container" style="padding:30px 0;">Загрузка…</div>';
  try {
    const p = await api.request('/pages/public/' + encodeURIComponent(slug));
    document.title = p.seo_title || p.title;
    box.innerHTML = `<div class="container"><article class="static-article">
      <h1>${esc(p.title)}</h1>
      <div class="static-content">${renderMarkdownLite(p.content || '')}</div>
    </article></div>`;
    window.scrollTo({ top: 0 });
  } catch { box.innerHTML = `<div class="container" style="padding:40px 0;text-align:center;"><h2>Страница не найдена</h2></div>`; }
}
function renderMarkdownLite(src){
  return esc(src)
    .replace(/^### (.*)$/gm, '<h3>$1</h3>')
    .replace(/^## (.*)$/gm, '<h2>$1</h2>')
    .replace(/^# (.*)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[(.+?)\]\(([^)\s]+)\)/g, '<a href="$2" data-link>$1</a>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^/, '<p>') + '</p>';
}
