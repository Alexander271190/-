window.navigate = function(path, {replace=false}={}) {
  if (replace) history.replaceState(null, '', path);
  else history.pushState(null, '', path);
  renderRoute();
};

window.renderRoute = async function(){
  const path = location.pathname;
  const q = parseQuery();

  // /tovar/:slug
  const mTovar = path.match(/^\/tovar\/([^\/]+)/);
  if (mTovar) { await renderProductPage(decodeURIComponent(mTovar[1])); return; }

  // /katalog/:slug
  const mKat = path.match(/^\/katalog\/([^\/]+)/);
  if (mKat) {
    state.currentCategory = (state.categories.find(c => c.slug === mKat[1]) || {}).id || 'all';
    showCatalogView();
    renderCategories(); applyFilters();
    return;
  }

  // /katalog (список с query)
  if (path === '/katalog') { showCatalogView(); renderCategories(); applyFilters(); return; }

  // /p/:slug
  const mPage = path.match(/^\/p\/([^\/]+)/);
  if (mPage) { await renderPageView(decodeURIComponent(mPage[1])); return; }

  // главная
  showHomeView();
  if (q.cat) state.currentCategory = q.cat;
  if (q.q) $('#searchInput').value = q.q;
  renderSite();
};

function showHomeView(){
  $('#homeView').style.display = '';
  $('#productPageView').style.display = 'none';
  $('#staticPageView').style.display = 'none';
}
function showCatalogView(){
  $('#homeView').style.display = 'none';
  $('#productPageView').style.display = 'none';
  $('#staticPageView').style.display = 'none';
}
function showProductView(){
  $('#homeView').style.display = 'none';
  $('#productPageView').style.display = '';
  $('#staticPageView').style.display = 'none';
}
function showStaticView(){
  $('#homeView').style.display = 'none';
  $('#productPageView').style.display = 'none';
  $('#staticPageView').style.display = '';
}
