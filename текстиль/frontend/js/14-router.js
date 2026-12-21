window.navigate = function(path, {replace=false}={}) {
  if (replace) history.replaceState(null, '', path);
  else history.pushState(null, '', path);
  renderRoute();
  renderNotices();
};

window.renderRoute = async function(){
  try {
    await _renderRouteInner();
  } finally {
    updateActiveSubnav();
    renderNotices();
  }
};

async function _renderRouteInner(){
  const path = location.pathname;
  const q = parseQuery();

  // /tovar/:slug
  const mTovar = path.match(/^\/tovar\/([^\/]+)/);
  if (mTovar) { await renderProductPage(decodeURIComponent(mTovar[1])); return; }

  // /katalog/:slug
  const mKat = path.match(/^\/katalog\/([^\/]+)/);
  if (mKat) {
    const cat = state.categories.find(c => c.slug === mKat[1]);
    if (!cat) { navigate('/katalog', { replace: true }); return; }
    state.currentCategory = cat.id;
    if (q.q) $('#searchInput').value = q.q;
    showCatalogView(); renderCategories(); applyFilters();
    return;
  }
 // /katalog (список с query) — включая /katalog/ с trailing slash
  if (path === '/katalog' || path === '/katalog/') {
    if (q.cat) state.currentCategory = q.cat;
    if (q.q) $('#searchInput').value = q.q;
    showCatalogView(); renderCategories(); applyFilters();
    return;
  }

  // /p/:slug
  const mPage = path.match(/^\/p\/([^\/]+)/);
  if (mPage) { await renderPageView(decodeURIComponent(mPage[1])); return; }

  // главная
  showHomeView();
  if (q.cat) state.currentCategory = q.cat;
  if (q.q) $('#searchInput').value = q.q;
  renderSite();
}

function showHomeView(){ _setView('view-home'); }
function showCatalogView(){ _setView('view-catalog'); }
function showProductView(){ _setView('view-product'); }
function showStaticView(){ _setView('view-page'); }
function _setView(cls){
  document.body.classList.remove('view-home','view-catalog','view-product','view-page');
  document.body.classList.add(cls);
}

function updateActiveSubnav(){
  const links = document.querySelectorAll('.subnav a[data-subnav]');
  const cur = location.pathname;
  links.forEach(a => {
    const href = a.getAttribute('data-subnav');
    const isActive = href === cur || (href === '/katalog' && cur.startsWith('/katalog'));
    a.classList.toggle('active', isActive);
  });
}
